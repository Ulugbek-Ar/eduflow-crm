import { useEffect, useState } from 'react'
import { BACKUP_FILE_PREFIX } from '../../constants/app'
import type { CloudBackupInfo } from '../../data/supabase'
import { useDashboard } from '../../context/useDashboard'
import { useAuth } from '../../hooks/useAuth'
import { useToast } from '../../hooks/useToast'
import { tr } from '../../i18n'
import { downloadJson } from '../../services/export.service'
import { createBackup } from '../../services/storage.service'
import { formatKilobytes } from '../../utils/format'
import { Button } from '../ui/Button'

// Bulut: server har kecha olgan zaxiralar (oxirgi 7 kun). Yuklab olingan fayl — odatiy JSON zaxira
// ("Zaxiradan tiklash" bilan qaytariladi)
export function CloudBackups() {
  const { cloud } = useAuth()
  const toast = useToast()
  const { formatDate } = useDashboard()
  const [items, setItems] = useState<CloudBackupInfo[] | null>(null)
  const [hidden, setHidden] = useState(false)
  const [busy, setBusy] = useState<number | null>(null)
  const list = cloud?.listBackups

  useEffect(() => {
    if (!list) return
    let alive = true
    list()
      .then((rows) => alive && setItems(rows))
      // Ruxsat yo'q (faqat administrator) yoki server yangilanmagan — bo'lim ko'rinmaydi
      .catch(() => alive && setHidden(true))
    return () => {
      alive = false
    }
  }, [list])

  if (!cloud || hidden) return null

  const download = async (item: CloudBackupInfo) => {
    setBusy(item.id)
    try {
      const data = await cloud.fetchBackup(item.id)
      downloadJson(`${BACKUP_FILE_PREFIX}-server-${item.createdAt.slice(0, 10)}.json`, createBackup(data))
    } catch {
      toast.error(tr('Zaxirani yuklab bo\'lmadi. Internetni tekshirib, qayta urinib ko\'ring.'))
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="setting-row" aria-labelledby="cloud-backups-title">
      <div>
        <strong id="cloud-backups-title">{tr('Avtomatik zaxiralar (serverda)')}</strong>
        <p className="muted">{tr('Har kecha olinadi, oxirgi 7 kun saqlanadi. Yuklab olingan faylni "Zaxiradan tiklash" bilan qaytarish mumkin.')}</p>
        {items === null ? (
          <p className="muted">{tr('Yuklanmoqda...')}</p>
        ) : items.length === 0 ? (
          <p className="muted">{tr('Hali zaxira yo\'q — birinchisi bugun kechasi olinadi.')}</p>
        ) : (
          <ul className="backup-list">
            {items.map((item) => (
              <li key={item.id}>
                <span>
                  {formatDate(item.createdAt)} {new Date(item.createdAt).toTimeString().slice(0, 5)} · {tr('{0} ta yozuv', { 0: item.rows })} · {formatKilobytes(item.sizeBytes)}
                </span>
                <Button size="sm" variant="ghost" icon="download" disabled={busy !== null} onClick={() => download(item)}>
                  {busy === item.id ? tr('Yuklanmoqda...') : tr('Yuklab olish')}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
