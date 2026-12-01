import { useEffect, useState } from 'react'
import { deletePushSubscription, savePushSubscription } from '../../data/supabase'
import { useAuth } from '../../hooks/useAuth'
import { useToast } from '../../hooks/useToast'
import { tr } from '../../i18n'
import { Button } from '../ui/Button'

const VAPID = (import.meta.env.VITE_VAPID_PUBLIC_KEY ?? '').trim()

function keyBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const base = base64url.replace(/-/g, '+').replace(/_/g, '/')
  const binary = atob(base + '='.repeat((4 - (base.length % 4)) % 4))
  const out = new Uint8Array(new ArrayBuffer(binary.length))
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i)
  return out
}

const supported = () => typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

// Bulut: shu qurilmaga push-bildirishnomalar (onlayn to'lov tushdi va h.k.). Ilova yopiq bo'lsa ham keladi.
// iPhone'da — faqat bosh ekranga qo'shilgan ilovada (iOS 16.4+)
export function PushSettings() {
  const { cloud } = useAuth()
  const toast = useToast()
  const [enabled, setEnabled] = useState<boolean | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!cloud || !VAPID || !supported()) return
    let alive = true
    navigator.serviceWorker.ready
      .then((reg) => reg.pushManager.getSubscription())
      .then((sub) => alive && setEnabled(Boolean(sub)))
      .catch(() => alive && setEnabled(false))
    return () => {
      alive = false
    }
  }, [cloud])

  if (!cloud || !VAPID || !supported()) return null

  const enable = async () => {
    setBusy(true)
    try {
      if ((await Notification.requestPermission()) !== 'granted') {
        toast.error(tr('Bildirishnomalarga ruxsat berilmadi (brauzer sozlamalaridan yoqing)'))
        return
      }
      const reg = await navigator.serviceWorker.ready
      const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(VAPID) }))
      const json = sub.toJSON()
      await savePushSubscription(sub.endpoint, json.keys?.p256dh ?? '', json.keys?.auth ?? '')
      setEnabled(true)
      toast.success(tr('Bildirishnomalar yoqildi'))
    } catch {
      toast.error(tr('Bildirishnomalarni yoqib bo\'lmadi. Internetni tekshiring.'))
    } finally {
      setBusy(false)
    }
  }

  const disable = async () => {
    setBusy(true)
    try {
      const reg = await navigator.serviceWorker.ready
      const sub = await reg.pushManager.getSubscription()
      if (sub) {
        await deletePushSubscription(sub.endpoint).catch(() => undefined)
        await sub.unsubscribe()
      }
      setEnabled(false)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="setting-row">
      <div>
        <strong>{tr('Shu qurilmaga bildirishnomalar')}</strong>
        <p className="muted">{tr('Onlayn to\'lov tushganda telefon yoki kompyuterga xabar keladi (ilova yopiq bo\'lsa ham). iPhone\'da — bosh ekranga qo\'shilgan ilovada.')}</p>
      </div>
      {enabled ? (
        <Button variant="ghost" icon="bell" disabled={busy} onClick={() => void disable()}>
          {tr('O\'chirish')}
        </Button>
      ) : (
        <Button variant="ghost" icon="bell" disabled={busy || enabled === null} onClick={() => void enable()}>
          {tr('Yoqish')}
        </Button>
      )}
    </div>
  )
}
