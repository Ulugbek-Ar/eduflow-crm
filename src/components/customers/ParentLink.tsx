import { useState } from 'react'
import { createParentLink, revokeParentLink } from '../../data/supabase'
import { useConfirm } from '../../hooks/useConfirm'
import { useToast } from '../../hooks/useToast'
import { tr } from '../../i18n'
import { routeHref } from '../../router'
import { Button } from '../ui/Button'
import { CopyField } from '../ui/CopyField'

// Bulut: ota-onalar veb-kabineti havolasi (Telegram'siz ham): qarz, davomat, baholar va jadval — faqat ko'rish.
// Yangi havola yaratilsa eskisi ishlamaydi; "Bekor qilish" — havola butunlay o'chadi
export function ParentLink({ customerId, name }: { customerId: string; name: string }) {
  const toast = useToast()
  const confirm = useConfirm()
  const [link, setLink] = useState('')
  const [busy, setBusy] = useState(false)

  const make = async () => {
    setBusy(true)
    try {
      const token = await createParentLink(customerId)
      setLink(`${window.location.origin}${routeHref('parent')}?t=${token}`)
    } catch {
      toast.error(tr('Havola yaratilmadi. Internetni tekshiring yoki serverda "parent" funksiyasi joylanganini tekshiring (DEPLOY.md).'))
    } finally {
      setBusy(false)
    }
  }

  const revoke = async () => {
    const ok = await confirm({
      title: tr('Havolani bekor qilish'),
      message: tr('{0} uchun ota-ona kabineti havolasi ishlamay qoladi.', { 0: name }),
      confirmLabel: tr('Havolani bekor qilish'),
    })
    if (!ok) return
    setBusy(true)
    try {
      await revokeParentLink(customerId)
      setLink('')
      toast.success(tr('Havola bekor qilindi'))
    } catch {
      toast.error(tr('Tarmoq xatosi. Qayta urinib ko\'ring.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="parent-bot" aria-labelledby={`parent-link-${customerId}`}>
      <h3 id={`parent-link-${customerId}`} className="detail-subtitle">
        {tr('Ota-ona kabineti')}
      </h3>
      <p className="small-note muted">{tr('Maxfiy havola: ota-ona brauzerda farzandining qarzi, davomati, baholari va jadvalini ko\'radi (kirishsiz, faqat ko\'rish).')}</p>
      {link && <CopyField label={tr('Kabinet havolasi (ota-onaga yuboring)')} value={link} />}
      <div className="toolbar">
        <Button variant="ghost" icon="key" disabled={busy} onClick={() => void make()}>
          {link ? tr('Yangi havola') : tr('Kabinet havolasi')}
        </Button>
        <Button variant="ghost" icon="ban" disabled={busy} onClick={() => void revoke()}>
          {tr('Havolani bekor qilish')}
        </Button>
      </div>
    </section>
  )
}
