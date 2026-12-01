// Web Push (RFC 8030) — kutubxonasiz, faqat WebCrypto (Deno va brauzer/Node'da bir xil):
//   shifrlash — RFC 8291 (aes128gcm), server identifikatsiyasi — VAPID (RFC 8292, ES256 JWT).
// Kalitlar: VAPID_PUBLIC_KEY (65 bayt, base64url) va VAPID_PRIVATE_KEY (32 bayt, base64url) — `node scripts/vapid-keys.mjs`.

export interface PushSubscriptionKeys {
  endpoint: string
  p256dh: string
  auth: string
}

export interface VapidKeys {
  publicKey: string
  privateKey: string
  // mailto: yoki https: — push xizmati muammo bo'lsa bog'lanish uchun
  subject: string
}

// Baytlar (ArrayBuffer asosida — WebCrypto BufferSource talabi)
type Bytes = Uint8Array<ArrayBuffer>

const encoder = new TextEncoder()

export function b64url(bytes: Bytes): string {
  let binary = ''
  for (const b of bytes) binary += String.fromCharCode(b)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function fromB64url(text: string): Bytes {
  const base = text.replace(/-/g, '+').replace(/_/g, '/')
  const binary = atob(base + '='.repeat((4 - (base.length % 4)) % 4))
  return Uint8Array.from(binary, (c) => c.charCodeAt(0))
}

const concat = (...parts: Uint8Array[]) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0))
  let offset = 0
  for (const p of parts) {
    out.set(p, offset)
    offset += p.length
  }
  return out
}

async function hkdf(salt: Bytes, ikm: Bytes, info: Bytes, length: number): Promise<Bytes> {
  const key = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits'])
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, length * 8))
}

// Xom P-256 kalitlari (65 baytli ochiq nuqta, 32 baytli maxfiy son) -> WebCrypto
function jwkFrom(publicRaw: Bytes, privateRaw?: Bytes): JsonWebKey {
  return {
    kty: 'EC',
    crv: 'P-256',
    x: b64url(publicRaw.slice(1, 33)),
    y: b64url(publicRaw.slice(33, 65)),
    ...(privateRaw ? { d: b64url(privateRaw) } : {}),
    ext: true,
  }
}

export interface EncryptOptions {
  // Testlar uchun: tayinlangan vaqtinchalik kalit va tuz (odatda — tasodifiy)
  serverKeys?: CryptoKeyPair
  salt?: Bytes
}

// RFC 8291: bitta yozuvli aes128gcm tana (sarlavha: tuz 16 | rs 4 | idlen 1 | server ochiq kaliti 65 | shifrlangan matn)
export async function encryptPayload(sub: PushSubscriptionKeys, payload: string, options: EncryptOptions = {}): Promise<Bytes> {
  const uaPublic = fromB64url(sub.p256dh)
  const authSecret = fromB64url(sub.auth)
  const serverKeys = options.serverKeys ?? (await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']))
  const asPublic = new Uint8Array(await crypto.subtle.exportKey('raw', serverKeys.publicKey))
  const uaKey = await crypto.subtle.importKey('raw', uaPublic, { name: 'ECDH', namedCurve: 'P-256' }, false, [])
  const ecdhSecret = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, serverKeys.privateKey, 256))
  const ikm = await hkdf(authSecret, ecdhSecret, concat(encoder.encode('WebPush: info\0'), uaPublic, asPublic), 32)
  const salt = options.salt ?? crypto.getRandomValues(new Uint8Array(16))
  const cek = await hkdf(salt, ikm, encoder.encode('Content-Encoding: aes128gcm\0'), 16)
  const nonce = await hkdf(salt, ikm, encoder.encode('Content-Encoding: nonce\0'), 12)
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt'])
  // Oxirgi yozuv chegarasi — 0x02
  const plaintext = concat(encoder.encode(payload), new Uint8Array([2]))
  const ciphertext = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, plaintext))
  const header = new Uint8Array(21)
  header.set(salt, 0)
  new DataView(header.buffer).setUint32(16, 4096)
  header[20] = asPublic.length
  return concat(header, asPublic, ciphertext)
}

// VAPID: "Authorization: vapid t=<JWT>, k=<ochiq kalit>"
export async function vapidAuthorization(endpoint: string, vapid: VapidKeys, now = Date.now()): Promise<string> {
  const publicRaw = fromB64url(vapid.publicKey)
  const key = await crypto.subtle.importKey('jwk', jwkFrom(publicRaw, fromB64url(vapid.privateKey)), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign'])
  const header = b64url(encoder.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })))
  const claims = b64url(encoder.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: vapid.subject })))
  const signature = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, encoder.encode(`${header}.${claims}`)))
  return `vapid t=${header}.${claims}.${b64url(signature)}, k=${vapid.publicKey}`
}

export type PushResult = 'sent' | 'gone' | 'failed'

// gone — obuna eskirgan (404/410): bazadan o'chirish kerak
export async function sendWebPush(sub: PushSubscriptionKeys, payload: unknown, vapid: VapidKeys, fetchImpl: typeof fetch = fetch): Promise<PushResult> {
  try {
    const body = await encryptPayload(sub, JSON.stringify(payload))
    const res = await fetchImpl(sub.endpoint, {
      method: 'POST',
      headers: {
        Authorization: await vapidAuthorization(sub.endpoint, vapid),
        'Content-Encoding': 'aes128gcm',
        'Content-Type': 'application/octet-stream',
        TTL: '86400',
        Urgency: 'normal',
      },
      body,
    })
    if (res.status === 404 || res.status === 410) return 'gone'
    return res.ok ? 'sent' : 'failed'
  } catch {
    return 'failed'
  }
}
