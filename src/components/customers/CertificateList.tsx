import { useState } from 'react'
import { listCertificates, revokeCertificate } from '../../data/supabase'
import type { IssuedCertificate } from '../../data/supabase'
import { useConfirm } from '../../hooks/useConfirm'
import { useToast } from '../../hooks/useToast'
import { tr } from '../../i18n'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'

// Bulut: o'quvchiga berilgan sertifikatlar. Xato berilgan bo'lsa — bekor qilinadi (tekshiruv sahifasida "bekor qilingan")
export function CertificateList({ customerId, formatDate }: { customerId: string; formatDate: (iso: string) => string }) {
  const toast = useToast()
  const confirm = useConfirm()
  const [items, setItems] = useState<IssuedCertificate[] | null>(null)
  const [busy, setBusy] = useState(false)

  const load = async () => {
    setBusy(true)
    try {
      setItems(await listCertificates(customerId))
    } catch {
      toast.error(tr('Tarmoq xatosi. Qayta urinib ko\'ring.'))
    } finally {
      setBusy(false)
    }
  }

  const revoke = async (code: string) => {
    const ok = await confirm({
      title: tr('Sertifikatni bekor qilish'),
      message: tr('{0} raqamli sertifikat tekshiruvda "bekor qilingan" deb ko\'rinadi.', { 0: code }),
      confirmLabel: tr('Sertifikatni bekor qilish'),
    })
    if (!ok) return
    setBusy(true)
    try {
      await revokeCertificate(code)
      setItems((list) => list?.map((c) => (c.code === code ? { ...c, revoked: true } : c)) ?? null)
      toast.success(tr('Sertifikat bekor qilindi'))
    } catch {
      toast.error(tr('Tarmoq xatosi. Qayta urinib ko\'ring.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section aria-labelledby={`certs-${customerId}`}>
      <h3 id={`certs-${customerId}`} className="detail-subtitle">
        {tr('Berilgan sertifikatlar')}
      </h3>
      {items === null ? (
        <Button variant="ghost" icon="fileText" disabled={busy} onClick={() => void load()}>
          {tr('Ro\'yxatni ko\'rish')}
        </Button>
      ) : items.length === 0 ? (
        <p className="small-note muted">{tr('Hali sertifikat berilmagan')}</p>
      ) : (
        <ul className="student-groups">
          {items.map((c) => (
            <li key={c.code}>
              <span>
                <strong>{c.code}</strong> · {c.courseName || c.groupName} · {formatDate(c.issuedAt)}
              </span>
              {c.revoked ? (
                <Badge tone="expense">{tr('Bekor qilingan')}</Badge>
              ) : (
                <Button variant="ghost" icon="ban" disabled={busy} onClick={() => void revoke(c.code)}>
                  {tr('Sertifikatni bekor qilish')}
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
