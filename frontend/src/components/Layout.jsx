import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { Icon } from './Icon'

const linkStyles =
  'text-[13px] font-semibold text-[#6f7e77] transition hover:text-[#163e37]'

export function SiteHeader() {
  const { pathname } = useLocation()
  const { user, signOut } = useAuth()
  const [signOutError, setSignOutError] = useState('')

  const handleSignOut = async () => {
    setSignOutError('')
    try {
      await signOut()
    } catch (error) {
      setSignOutError(error.message)
    }
  }
  const initials = user?.name
    ? user.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
    : 'SM'
  const profilePath = user?.role === 'Provider'
    ? '/provider/settings'
    : user?.role === 'Admin'
      ? '/admin'
      : '/student/profile'

  return (
    <header className="sticky top-0 z-30 border-b border-[#e8eee9] bg-white/95 text-[#52635f] backdrop-blur">
      <div className="mx-auto flex h-[68px] w-[calc(100%-32px)] max-w-[1450px] items-center justify-between gap-3 sm:h-[78px] sm:w-[calc(100%-88px)]">
        <Link
          to="/"
          aria-label="StayMate home"
          className="flex shrink-0 items-center gap-2 text-lg font-extrabold tracking-[-.7px] text-[#163e37] sm:gap-2.5 sm:text-[22px]"
        >
          <span className="grid h-[34px] w-[34px] place-items-center rounded-xl bg-[#153f38] text-[#e8f1ed]">
            <Icon name="home" size={18} />
          </span>
          StayMate
        </Link>

        <nav
          className="flex h-full items-center gap-3 sm:gap-8"
          aria-label="Main navigation"
        >
          <Link
            to="/"
            aria-current={pathname === '/' ? 'page' : undefined}
            className={`${linkStyles} ${pathname === '/' ? 'text-[#173f38]' : ''}`}
          >
            Home
          </Link>
          <Link
            to="/search"
            aria-current={pathname === '/search' ? 'page' : undefined}
            className={`${linkStyles} ${pathname === '/search' ? 'text-[#173f38]' : ''}`}
          >
            Explore
          </Link>
          {user?.role === 'User' && (
            <>
              <Link to="/student/bookings" className={`${linkStyles} hidden md:block`}>My bookings</Link>
              <Link to="/student/payments" className={`${linkStyles} hidden lg:block`}>Payments</Link>
            </>
          )}
        </nav>

        <div className="flex shrink-0 items-center gap-2 sm:gap-4">
          {!user && (
            <Link to="/student/signin" className={`${linkStyles} hidden sm:block`}>
              Sign in
            </Link>
          )}
          <Link to="/provider/signup" className={`${linkStyles} hidden xl:block`}>
            List your hostel
          </Link>
          <button
            type="button"
            aria-label="Notifications"
            className="grid h-9 w-9 place-items-center rounded-full border border-[#e7eee9] bg-white text-[#436760] transition hover:bg-[#f3f7f3]"
          >
            <Icon name="bell" />
          </button>
          <Link
            to={profilePath}
            aria-label="Profile"
            className="grid h-9 w-9 place-items-center rounded-full border border-[#d6e5dc] bg-[#e6f0e9] text-[11px] font-extrabold text-[#214e46]"
          >
            {initials}
          </Link>
          {user && (
            <button type="button" onClick={handleSignOut} className={`${linkStyles} hidden sm:block`}>
              Sign out
            </button>
          )}
        </div>
      </div>
      {signOutError && <p className="bg-red-50 px-4 py-1 text-center text-xs text-red-700" role="alert">{signOutError}</p>}
    </header>
  )
}

export function SiteFooter() {
  return (
    <footer className="bg-[#143f38] px-5 py-9 text-[#d8e6df] sm:px-11">

      {/* Footer Main Section */}
      <div className="mx-auto flex max-w-[1450px] flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        

        {/* <span className="text-sm text-[#a8c0b5]">
          A place to belong. A better way to live.
        </span> */}

        <nav className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
          <a href="/search">About us</a>
          <a href="/search">Help centre</a>
          <Link to="/provider/signup">For providers</Link>
          <Link to="/admin/login">Admin sign in</Link>
        </nav>
      </div>

      {/* Footer Bottom Section */}
      <div className="mx-auto mt-6 flex max-w-[1450px] flex-col gap-3 border-t border-[#37655b] pt-4 text-xs text-[#a8c0b5] sm:flex-row sm:justify-between">
        <span>
          © 2026 StayMate · Made for student life in Sri Lanka
        </span>

        <div className="flex gap-4">
          <a href="/search"></a>
          <a href="/search"></a>
        </div>
      </div>
    </footer>
  )
}