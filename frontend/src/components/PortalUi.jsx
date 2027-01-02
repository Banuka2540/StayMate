import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { Icon } from './Icon'
import { useScrollReveal } from '../hooks/useScrollReveal'

const buttonStyles =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#17443b] px-4 py-2 text-sm font-bold text-white shadow-[0_5px_14px_rgba(23,68,59,0.12)] transition hover:bg-[#246257] disabled:cursor-not-allowed disabled:opacity-50'

export function PrimaryButton({ children, className = '', ...props }) {
  return (
    <button className={`${buttonStyles} ${className}`} {...props}>
      {children}
    </button>
  )
}

export function PrimaryLink({ to, children, className = '', ...props }) {
  return (
    <Link className={`${buttonStyles} ${className}`} to={to} {...props}>
      {children}
    </Link>
  )
}

export function Panel({ children, className = '' }) {
  const revealRef = useScrollReveal()

  return (
    <section
      ref={revealRef}
      className={`rounded-2xl border border-[#e2eae4] bg-white p-5 shadow-[0_8px_24px_rgba(28,66,55,0.045)] sm:p-6 ${className}`}
    >
      {children}
    </section>
  )
}

export function PageHeading({ eyebrow, title, description, actions }) {
  return (
    <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        {eyebrow && (
          <p className="mb-2 text-[11px] font-extrabold uppercase tracking-[1.4px] text-[#588575]">
            {eyebrow}
          </p>
        )}
        <h1 className="text-[27px] font-extrabold tracking-[-1.2px] text-[#17483e] sm:text-[34px]">
          {title}
        </h1>
        {description && (
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#718079]">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

export function Badge({ children, tone = 'green' }) {
  const tones = {
    green: 'bg-[#e6f2eb] text-[#28634f]',
    gold: 'bg-[#fbf2df] text-[#916c2d]',
    blue: 'bg-[#eaf1f8] text-[#42658a]',
    red: 'bg-[#faeaea] text-[#9b4545]',
    gray: 'bg-[#eff2ef] text-[#65746c]',
  }

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold ${tones[tone] || tones.gray}`}
    >
      {children}
    </span>
  )
}

export function StatCard({ label, value, note, icon = 'home' }) {
  return (
    <Panel className="p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-[#78877f]">{label}</p>
          <p className="mt-2 text-[26px] font-extrabold tracking-[-1px] text-[#19473d]">
            {value}
          </p>
          {note && <p className="mt-1 text-[11px] text-[#819087]">{note}</p>}
        </div>
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#eaf3ed] text-[#326957]">
          <Icon name={icon} size={19} />
        </span>
      </div>
    </Panel>
  )
}

export function Field({
  label,
  className = '',
  inputClassName = '',
  as = 'input',
  children,
  ...props
}) {
  const Control = as

  return (
    <label className={`grid gap-2 text-xs font-bold text-[#42584f] ${className}`}>
      {label}
      {as === 'select' ? (
        <select
          className={`min-h-11 w-full rounded-xl border border-[#dce6df] bg-white px-3 text-sm font-medium text-[#2e4940] outline-none transition focus:border-[#6b9b86] ${inputClassName}`}
          {...props}
        >
          {children}
        </select>
      ) : (
        <Control
          className={`min-h-11 w-full rounded-xl border border-[#dce6df] bg-white px-3 text-sm font-medium text-[#2e4940] outline-none transition placeholder:font-normal placeholder:text-[#9aa69f] focus:border-[#6b9b86] ${inputClassName}`}
          {...props}
        />
      )}
    </label>
  )
}

export function DataTable({ columns, rows, emptyMessage = 'Nothing to show yet.' }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[620px] border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-[#e8eee9] text-[10px] font-extrabold uppercase tracking-[1px] text-[#829087]">
            {columns.map((column) => (
              <th className="px-3 py-3" key={column.key}>
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length ? (
            rows.map((row) => (
              <tr
                className="border-b border-[#edf1ee] last:border-0"
                key={row.id}
              >
                {columns.map((column) => (
                  <td className="px-3 py-4 text-[#4c5f56]" key={column.key}>
                    {column.render
                      ? column.render(row)
                      : row[column.key]}
                  </td>
                ))}
              </tr>
            ))
          ) : (
            <tr>
              <td
                className="px-3 py-8 text-center text-sm text-[#849188]"
                colSpan={columns.length}
              >
                {emptyMessage}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

export function PortalLayout({ role, title, navItems, children }) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { user, signOut } = useAuth()
  const roleTitle = role === 'provider' ? 'Provider workspace' : 'Admin console'
  const initials = user?.name?.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'SM'

  const handleSignOut = async () => {
    try {
      await signOut()
      navigate(role === 'provider' ? '/provider/signin' : '/admin/login', { replace: true })
    } catch (error) {
      console.error('Sign-out failed:', error)
    }
  }

  return (
    <div className="min-h-screen bg-[#f5f7f4] text-[#29443a] lg:grid lg:grid-cols-[250px_minmax(0,1fr)]">
      <aside className="hidden border-r border-[#e2e9e3] bg-white lg:fixed lg:inset-y-0 lg:flex lg:w-[250px] lg:flex-col">
        <Link
          to={role === 'provider' ? '/provider/dashboard' : '/admin'}
          className="flex h-[78px] items-center gap-3 border-b border-[#edf1ee] px-6 text-lg font-extrabold tracking-[-.6px] text-[#173f38]"
        >
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#153f38] text-white">
            <Icon name="home" size={18} />
          </span>
          StayMate
        </Link>
        <div className="px-6 pb-3 pt-6">
          <p className="text-[10px] font-extrabold uppercase tracking-[1.3px] text-[#96a198]">
            {roleTitle}
          </p>
        </div>
        <nav className="flex-1 space-y-1 px-3" aria-label={`${roleTitle} navigation`}>
          {navItems.map((item) => {
            const active =
              pathname === item.to ||
              (item.to !== '/provider/dashboard' &&
                item.to !== '/admin' &&
                pathname.startsWith(`${item.to}/`))

            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-[13px] font-semibold transition ${
                  active
                    ? 'bg-[#e9f2ec] text-[#19483e]'
                    : 'text-[#6f7e75] hover:bg-[#f5f8f5] hover:text-[#19483e]'
                }`}
              >
                <Icon name={item.icon || 'home'} size={17} />
                {item.label}
              </Link>
            )
          })}
        </nav>
        <div className="border-t border-[#edf1ee] p-4">
          <Link
            to="/"
            className="flex items-center gap-3 rounded-xl p-2 hover:bg-[#f5f8f5]"
          >
            <span className="grid h-9 w-9 place-items-center rounded-full bg-[#e6f0e9] text-xs font-extrabold text-[#214e46]">
              {initials}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-xs font-bold text-[#29443a]">
                {user?.name || 'StayMate account'}
              </span>
              <span className="block text-[10px] text-[#89958e]">
                {user?.email || roleTitle}
              </span>
            </span>
          </Link>
          <button type="button" className="mt-2 w-full rounded-lg px-2 py-2 text-left text-xs font-bold text-[#718079] hover:bg-[#f5f8f5]" onClick={handleSignOut}>
            Sign out
          </button>
        </div>
      </aside>

      <div className="min-w-0 lg:col-start-2 lg:pl-0">
        <header className="sticky top-0 z-20 flex h-[68px] items-center justify-between border-b border-[#e5ebe6] bg-white/95 px-5 backdrop-blur sm:px-8">
          <div className="min-w-0">
            <p className="hidden text-[10px] font-bold uppercase tracking-[1px] text-[#8b978f] sm:block">
              {roleTitle}
            </p>
            <h1 className="truncate text-base font-extrabold text-[#1b463e]">
              {title}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="hidden text-xs font-bold text-[#63766c] hover:text-[#17443b] sm:block"
            >
              View site
            </Link>
            <button type="button" onClick={handleSignOut} className="rounded-full focus:outline-none focus:ring-2 focus:ring-[#6b9b86]" aria-label="Sign out">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-[#e6f0e9] text-xs font-extrabold text-[#214e46]">{initials}</span>
            </button>
          </div>
        </header>
        <div className="border-b border-[#e6ece7] bg-white px-4 py-2 lg:hidden">
          <nav className="flex gap-2 overflow-x-auto" aria-label={`${roleTitle} navigation`}>
            {navItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={`shrink-0 rounded-full px-3 py-2 text-[11px] font-bold ${
                  pathname === item.to
                    ? 'bg-[#e9f2ec] text-[#19483e]'
                    : 'text-[#758179]'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
        <main className="mx-auto w-full max-w-[1500px] px-4 py-7 sm:px-8 sm:py-9">
          {children}
        </main>
      </div>
    </div>
  )
}
