import { describe, expect, it } from 'vitest'
import { b64url, encryptPayload, fromB64url, sendWebPush, vapidAuthorization } from '../../supabase/functions/_shared/webpush'

// Baytlar (ArrayBuffer asosida — WebCrypto BufferSource talabi)
type Bytes = Uint8Array<ArrayBuffer>

const encoder = new TextEncoder()

async function hkdf(salt: Bytes, ikm: Bytes, info: Bytes, length: number) {
  const key = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits'])
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, length * 8))
}

const concat = (...parts: Uint8Array[]) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0))
  let o = 0
  for (const p of parts) {
    out.set(p, o)
    o += p.length
  }
  return out
}

// Qabul qiluvchi (brauzer) tomoni — RFC 8291 bo'yicha alohida yozilgan deshifrlash
async function decrypt(body: Bytes, uaKeys: CryptoKeyPair, authSecret: Bytes): Promise<string> {
  const salt = body.slice(0, 16)
  const rs = new DataView(body.buffer, body.byteOffset).getUint32(16)
  expect(rs).toBe(4096)
  const idlen = body[20]
  const asPublic = body.slice(21, 21 + idlen)
  const ciphertext = body.slice(21 + idlen)
  const uaPublic = new Uint8Array(await crypto.subtle.exportKey('raw', uaKeys.publicKey))
  const asKey = await crypto.subtle.importKey('raw', asPublic, { name: 'ECDH', namedCurve: 'P-256' }, false, [])
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: asKey }, uaKeys.privateKey, 256))
  const ikm = await hkdf(authSecret, ecdh, concat(encoder.encode('WebPush: info\0'), uaPublic, asPublic), 32)
  const cek = await hkdf(salt, ikm, encoder.encode('Content-Encoding: aes128gcm\0'), 16)
  const nonce = await hkdf(salt, ikm, encoder.encode('Content-Encoding: nonce\0'), 12)
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['decrypt'])
  const plain = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: nonce }, key, ciphertext))
  // Oxirgi yozuv chegarasi
  expect(plain[plain.length - 1]).toBe(2)
  return new TextDecoder().decode(plain.slice(0, -1))
}

async function browserSubscription() {
  const uaKeys = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])
  const authSecret = crypto.getRandomValues(new Uint8Array(16))
  const p256dh = b64url(new Uint8Array(await crypto.subtle.exportKey('raw', uaKeys.publicKey)))
  return { uaKeys, authSecret, sub: { endpoint: 'https://fcm.googleapis.com/fcm/send/abc', p256dh, auth: b64url(authSecret) } }
}

async function vapidPair() {
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])
  const publicKey = b64url(new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey)))
  const jwk = await crypto.subtle.exportKey('jwk', pair.privateKey)
  return { pair, vapid: { publicKey, privateKey: jwk.d ?? '', subject: 'mailto:support@example.uz' } }
}

describe('Web Push (RFC 8291 + VAPID), kutubxonasiz', () => {
  it('shifrlangan xabarni brauzer o\'z kaliti bilan ochadi (aes128gcm)', async () => {
    const { uaKeys, authSecret, sub } = await browserSubscription()
    const payload = JSON.stringify({ title: 'To\'lov qabul qilindi', body: 'Aziza — 650 000 so\'m (Payme)', url: '/app#finance' })
    const body = await encryptPayload(sub, payload)
    expect(await decrypt(body, uaKeys, authSecret)).toBe(payload)
  })

  it('VAPID: JWT imzosi ochiq kalit bilan tasdiqlanadi; aud — push xizmati manzili', async () => {
    const { pair, vapid } = await vapidPair()
    const header = await vapidAuthorization('https://fcm.googleapis.com/fcm/send/abc', vapid, Date.parse('2026-12-01T10:00:00Z'))
    const match = /^vapid t=([^.]+)\.([^.]+)\.([^,]+), k=(.+)$/.exec(header)
    expect(match).not.toBeNull()
    const [, h, c, s, k] = match!
    expect(k).toBe(vapid.publicKey)
    expect(JSON.parse(new TextDecoder().decode(fromB64url(c)))).toMatchObject({ aud: 'https://fcm.googleapis.com', sub: 'mailto:support@example.uz' })
    const ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pair.publicKey, fromB64url(s), encoder.encode(`${h}.${c}`))
    expect(ok).toBe(true)
  })

  it('yuborish: sarlavhalar; 410 — obuna eskirgan ("gone")', async () => {
    const { sub } = await browserSubscription()
    const { vapid } = await vapidPair()
    const calls: Array<{ url: string; headers: Record<string, string> }> = []
    const fake = (status: number) =>
      (async (url: string, init: RequestInit) => {
        calls.push({ url, headers: init.headers as Record<string, string> })
        return new Response(null, { status })
      }) as unknown as typeof fetch
    expect(await sendWebPush(sub, { title: 'x' }, vapid, fake(201))).toBe('sent')
    expect(calls[0].headers).toMatchObject({ 'Content-Encoding': 'aes128gcm', TTL: '86400' })
    expect(calls[0].headers.Authorization).toMatch(/^vapid t=/)
    expect(await sendWebPush(sub, { title: 'x' }, vapid, fake(410))).toBe('gone')
    expect(await sendWebPush(sub, { title: 'x' }, vapid, fake(500))).toBe('failed')
  })
})
