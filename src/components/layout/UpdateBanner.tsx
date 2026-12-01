import { useSyncExternalStore } from 'react'
import { tr } from '../../i18n'
import { applyUpdate, subscribePwa, updateReady } from '../../pwa'

// Yangi versiya yuklab olingan (service worker kutmoqda) — bir bosishda yangilash
export function UpdateBanner() {
  const ready = useSyncExternalStore(subscribePwa, updateReady, () => false)
  if (!ready) return null
  return (
    <div className="plan-bar is-info" role="status">
      <strong>{tr('Yangi versiya tayyor.')}</strong> {tr('Saqlanmagan formalar bo\'lsa, avval saqlang.')}{' '}
      <button type="button" className="link-btn" onClick={applyUpdate}>
        {tr('Yangilash')}
      </button>
    </div>
  )
}
