import { NavLink } from 'react-router-dom'

const tabs = [
  { to: '/admin', label: 'Overview', end: true },
  { to: '/admin/users', label: 'Users' },
  { to: '/admin/approvals', label: 'Approvals' },
  { to: '/admin/reservations', label: 'Reservations' },
  { to: '/admin/payments', label: 'Payments' },
  { to: '/reports', label: 'Reports & Moderation' },
  { to: '/notifications', label: 'Notifications' },
]

export function AdminNav() {
  return (
    <nav
      aria-label="Admin sections"
      className="mt-5 flex flex-wrap gap-2 rounded-2xl border border-[#dce4df] bg-white p-2 shadow-[0_4px_14px_#00000006]"
    >
      {tabs.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          end={tab.end}
          className={({ isActive }) =>
            `rounded-xl px-4 py-2 text-xs font-bold transition ${
              isActive
                ? 'bg-[#17443b] text-white'
                : 'text-[#52635f] hover:bg-[#edf5f0] hover:text-[#17443b]'
            }`
          }
        >
          {tab.label}
        </NavLink>
      ))}
    </nav>
  )
}
