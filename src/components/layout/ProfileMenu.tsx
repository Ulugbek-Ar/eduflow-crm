import { tr } from '../../i18n'
import { ROLE_LABELS } from '../../auth/permissions'
import { Icon } from '../../constants/navigation'
import { useDashboard } from '../../context/useDashboard'
import { useAuth } from '../../hooks/useAuth'
import { useConfirm } from '../../hooks/useConfirm'
import { useTheme } from '../../hooks/useTheme'
import { useToast } from '../../hooks/useToast'
import { displayName } from '../../services/users.service'
import { getInitials } from '../../utils/customers'
import { scrollToId } from '../../utils/scroll'
import { Dropdown } from '../ui/Dropdown'
import { useSyncExternalStore } from 'react'
import { canInstall, needsIosInstallHint, promptInstall, subscribePwa } from '../../pwa'

export function ProfileMenu() {
  const { setActiveSection, unsyncedChanges, discardUnsynced } = useDashboard()
  const confirm = useConfirm()
  // Brauzer ilovani o'rnatishni taklif qila oladi (Android Chrome, kompyuterda Chrome/Edge)
  const installable = useSyncExternalStore(subscribePwa, canInstall, () => false)
  const { user, logout, mode } = useAuth()
  const toast = useToast()
  const { resolved, setPreference } = useTheme()
  if (!user) return null
  const name = displayName(user)
  const role = ROLE_LABELS[user.role]

  return (
    <Dropdown
      label={tr('Profil menyusi')}
      className="header-profile"
      header={
        <div className="profile-menu-head">
          <strong>{name}</strong>
          <small>
            {user.title ? `${user.title} · ` : ''}
            {role}
          </small>
          <small className="muted">{tr('Login:')} {user.login}</small>
        </div>
      }
      trigger={(props) => (
        <button type="button" className="profile-btn" aria-label={tr('{0} — profil menyusi', { 0: `${name} ${role}` })} {...props}>
          <span className="avatar avatar-sm" aria-hidden="true">
            {getInitials(name)}
          </span>
          <span className="profile-btn-text hide-mobile">
            <strong>{name}</strong>
            <small>{role}</small>
          </span>
          <Icon name="chevronDown" size={14} />
        </button>
      )}
      sections={[
        {
          label: tr('Hisob'),
          items: [
            {
              id: 'profile',
              label: tr('Profil va parol'),
              description: tr('Ism, lavozim, login va parol'),
              icon: 'user',
              onSelect: () => {
                setActiveSection('settings')
                scrollToId('profile')
              },
            },
            {
              id: 'theme',
              label: resolved === 'dark' ? tr('Yorug\' mavzu') : tr('Qorong\'i mavzu'),
              icon: resolved === 'dark' ? 'sun' : 'moon',
              onSelect: () => setPreference(resolved === 'dark' ? 'light' : 'dark'),
            },
            ...(!installable && needsIosInstallHint()
              ? [
                  {
                    id: 'install-ios',
                    label: tr('Ilovani o\'rnatish'),
                    description: tr('iPhone: Ulashish → Bosh ekranga qo\'shish'),
                    icon: 'download' as const,
                    onSelect: () => {
                      void confirm({
                        title: tr('iPhone\'ga o\'rnatish'),
                        message: tr('1. Sahifani Safari\'da oching. 2. Pastdagi "Ulashish" tugmasini bosing (kvadrat va yuqoriga strelka). 3. "Bosh ekranga qo\'shish"ni tanlang va "Qo\'shish"ni bosing. Ilova bosh ekranda paydo bo\'ladi va internetsiz ham ochiladi.'),
                        confirmLabel: tr('Tushunarli'),
                        cancelLabel: tr('Yopish'),
                        tone: 'primary',
                      })
                    },
                  },
                ]
              : []),
            ...(installable
              ? [
                  {
                    id: 'install',
                    label: tr('Ilovani o\'rnatish'),
                    description: tr('Telefon yoki kompyuterda alohida ilova sifatida'),
                    icon: 'download' as const,
                    onSelect: () => {
                      promptInstall().then((ok) => ok && toast.success(tr('Ilova o\'rnatildi')))
                    },
                  },
                ]
              : []),
            {
              id: 'logout',
              label: mode === 'demo' ? tr('Demo\'dan chiqish') : tr('Chiqish'),
              icon: 'logout',
              onSelect: async () => {
                // Bulut: internet yo'qligida kiritilgan, hali serverga yetmagan o'zgarishlar
                const pending = unsyncedChanges()
                if (pending > 0) {
                  const ok = await confirm({
                    title: tr('Saqlanmagan o\'zgarishlar bor'),
                    message: tr('{0} ta o\'zgarish hali serverga yuborilmagan (internet yo\'q). Chiqsangiz, ular o\'chiriladi. Internetni tekshirib, bir oz kuting.', { 0: pending }),
                    confirmLabel: tr('Baribir chiqish'),
                    cancelLabel: tr('Qolish'),
                    tone: 'danger',
                  })
                  if (!ok) return
                }
                // Umumiy kompyuterda xodim ma'lumoti brauzerda qolmasin
                discardUnsynced()
                logout()
                toast.info(mode === 'demo' ? tr('Demo yopildi — namunaviy ma\'lumot o\'chirildi') : tr('Tizimdan chiqdingiz'))
              },
            },
          ],
        },
      ]}
    />
  )
}
