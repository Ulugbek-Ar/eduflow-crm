#!/usr/bin/env node
// Push-bildirishnomalar uchun VAPID kalitlari (bir marta yaratiladi):
//   node scripts/vapid-keys.mjs
// VAPID_PUBLIC_KEY — ilovaga (Vercel: VITE_VAPID_PUBLIC_KEY) va serverga; VAPID_PRIVATE_KEY — faqat serverga
// (supabase secrets set VAPID_PRIVATE_KEY=... VAPID_PUBLIC_KEY=... VAPID_SUBJECT=mailto:...). Maxfiy kalitni hech qayerga yozmang.
const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])
const raw = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey))
const jwk = await crypto.subtle.exportKey('jwk', pair.privateKey)
const b64url = (bytes) => Buffer.from(bytes).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
console.log(`VAPID_PUBLIC_KEY=${b64url(raw)}`)
console.log(`VAPID_PRIVATE_KEY=${jwk.d}`)
