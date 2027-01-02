
import { useLayoutEffect, useRef, useState } from 'react'
import {
  BrowserRouter,
  Routes,
  Route,
  Outlet,
  Navigate,
  useLocation,
  useNavigate,
} from 'react-router-dom'
import { gsap, ScrollTrigger } from './gsap'
import { useAuth } from './auth/useAuth'

import { SiteHeader, SiteFooter } from './components/Layout'
import { HomePage } from './pages/HomePage'
import { SearchPage } from './pages/SearchPage'
import { StudentAuthPage } from './pages/StudentAuthPage'
import {
  BookingConfirmationPage,
  CheckoutPage,
  HostelDetailsPage,
  ReservationPage,
  StudentBookingsPage,
  StudentPaymentsPage,
  StudentProfilePage,
} from './pages/StudentPages'
import {
  ProviderAuthPage,
  ProviderWorkspace,
} from './pages/ProviderPages'
import {
  AdminLoginPage,
  AdminWorkspace,
} from './pages/AdminPages'

function PublicLayout() {
  return (
    <>
      <SiteHeader />
      <Outlet />
      <SiteFooter />
    </>
  )
}

function RequireAuth({ roles, children }) {
  const { user, loading, loadError } = useAuth()
  const location = useLocation()

  if (loading) {
    return <p className="p-8 text-center text-sm text-[#718079]">Checking your session…</p>
  }
  if (loadError) {
    return <p className="p-8 text-center text-sm text-red-700" role="alert">{loadError}</p>
  }
  if (!user) {
    const loginPath = roles.includes('Admin')
      ? '/admin/login'
      : roles.includes('Provider')
        ? '/provider/signin'
        : '/student/signin'
    return <Navigate to={loginPath} replace state={{ from: location }} />
  }
  if (!roles.includes(user.role)) return <Navigate to="/" replace />
  return children
}

function scrollToTarget(target) {
  const reducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches
  const headerOffset = target
    ? (document.querySelector('header')?.offsetHeight ?? 0) + 12
    : 0

  if (reducedMotion) {
    const top = target
      ? window.scrollY + target.getBoundingClientRect().top - headerOffset
      : 0
    window.scrollTo({ top: Math.max(top, 0), behavior: 'auto' })
    return
  }

  gsap.to(window, {
    duration: 0.7,
    ease: 'power2.out',
    overwrite: 'auto',
    scrollTo: target
      ? { y: target, offsetY: headerOffset, autoKill: true }
      : { y: 0, autoKill: true },
  })
}

function RouteTransition({ children }) {
  const location = useLocation()
  const navigate = useNavigate()
  const pageRef = useRef(null)

  useLayoutEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const context = gsap.context(() => {
      gsap.fromTo(
        pageRef.current,
        { autoAlpha: 0, y: 16 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.48,
          ease: 'power3.out',
          clearProps: 'opacity,visibility,transform',
          onComplete: () => ScrollTrigger.refresh(),
        }
      )

      gsap.utils.toArray('[data-scroll-reveal]', pageRef.current).forEach((element) => {
        gsap.fromTo(
          element,
          { autoAlpha: 0, y: 22 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.6,
            ease: 'power2.out',
            clearProps: 'opacity,visibility,transform',
            scrollTrigger: {
              trigger: element,
              start: 'top 88%',
              once: true,
            },
          }
        )
      })
    }, pageRef)

    return () => context.revert()
  }, [location.pathname])

  useLayoutEffect(() => {
    const target = location.hash
      ? document.getElementById(location.hash.slice(1))
      : null
    scrollToTarget(target)
  }, [location.pathname, location.hash])

  const handleAnchorClick = (event) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return
    }

    const anchor = event.target.closest('a[href^="#"]')
    if (!anchor) return

    const target = document.getElementById(anchor.hash.slice(1))
    if (!target) return

    event.preventDefault()
    if (location.hash === anchor.hash) {
      scrollToTarget(target)
      return
    }

    navigate({
      pathname: location.pathname,
      search: location.search,
      hash: anchor.hash,
    })
  }

  return (
    <div ref={pageRef} onClick={handleAnchorClick}>
      {children}
    </div>
  )
}

function App() {
  const [university, setUniversity] = useState('')
  const [moveIn, setMoveIn] = useState('')
  const [duration, setDuration] = useState('3 months')
  const [budget, setBudget] = useState('')
  const [favorites, setFavorites] = useState([])

  const toggleFavorite = (name) => {
    setFavorites((current) =>
      current.includes(name)
        ? current.filter((favorite) => favorite !== name)
        : [...current, name]
    )
  }

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-[#f7f8f4] font-sans text-[#203f38]">
        <RouteTransition>
          <Routes>
            <Route element={<PublicLayout />}>
              <Route
                path="/"
                element={
                  <HomePage
                    university={university}
                    setUniversity={setUniversity}
                    moveIn={moveIn}
                    setMoveIn={setMoveIn}
                    budget={budget}
                    setBudget={setBudget}
                    favorites={favorites}
                    toggleFavorite={toggleFavorite}
                  />
                }
              />
              <Route
                path="/search"
                element={
                  <SearchPage
                    university={university}
                    setUniversity={setUniversity}
                    moveIn={moveIn}
                    setMoveIn={setMoveIn}
                    duration={duration}
                    setDuration={setDuration}
                    favorites={favorites}
                    toggleFavorite={toggleFavorite}
                  />
                }
              />
              <Route path="/hostels/:slug" element={<HostelDetailsPage />} />
              <Route
                path="/reservation/:slug?"
                element={
                  <RequireAuth roles={['User']}>
                    <ReservationPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/checkout/:reservationId"
                element={<RequireAuth roles={['User']}><CheckoutPage /></RequireAuth>}
              />
              <Route
                path="/booking-confirmed/:reservationId"
                element={<RequireAuth roles={['User']}><BookingConfirmationPage /></RequireAuth>}
              />
              <Route path="/student/signup" element={<StudentAuthPage mode="signup" />} />
              <Route path="/student/signin" element={<StudentAuthPage mode="signin" />} />
              <Route path="/student/bookings" element={<RequireAuth roles={['User']}><StudentBookingsPage /></RequireAuth>} />
              <Route path="/student/payments" element={<RequireAuth roles={['User']}><StudentPaymentsPage /></RequireAuth>} />
              <Route path="/student/profile" element={<RequireAuth roles={['User']}><StudentProfilePage /></RequireAuth>} />
            </Route>
            <Route path="/provider/signup" element={<ProviderAuthPage mode="signup" />} />
            <Route path="/provider/signin" element={<ProviderAuthPage mode="signin" />} />
            <Route path="/provider/dashboard" element={<RequireAuth roles={['Provider']}><ProviderWorkspace section="overview" /></RequireAuth>} />
            <Route path="/provider/listings" element={<RequireAuth roles={['Provider']}><ProviderWorkspace section="listings" /></RequireAuth>} />
            <Route path="/provider/listings/edit" element={<RequireAuth roles={['Provider']}><ProviderWorkspace section="edit" /></RequireAuth>} />
            <Route path="/provider/rooms" element={<RequireAuth roles={['Provider']}><ProviderWorkspace section="rooms" /></RequireAuth>} />
            <Route path="/provider/reservations" element={<RequireAuth roles={['Provider']}><ProviderWorkspace section="reservations" /></RequireAuth>} />
            <Route path="/provider/payments" element={<RequireAuth roles={['Provider']}><ProviderWorkspace section="payments" /></RequireAuth>} />
            <Route path="/provider/settings" element={<RequireAuth roles={['Provider']}><ProviderWorkspace section="settings" /></RequireAuth>} />
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route path="/admin" element={<RequireAuth roles={['Admin']}><AdminWorkspace section="overview" /></RequireAuth>} />
            <Route path="/admin/users" element={<RequireAuth roles={['Admin']}><AdminWorkspace section="users" /></RequireAuth>} />
            <Route path="/admin/listings" element={<RequireAuth roles={['Admin']}><AdminWorkspace section="listings" /></RequireAuth>} />
            <Route path="/admin/reservations" element={<RequireAuth roles={['Admin']}><AdminWorkspace section="reservations" /></RequireAuth>} />
            <Route path="/admin/reports" element={<RequireAuth roles={['Admin']}><AdminWorkspace section="reports" /></RequireAuth>} />
          </Routes>
        </RouteTransition>
      </div>
    </BrowserRouter>
  )
}

export default App
