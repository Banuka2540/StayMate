import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getAdminOverview, seedAdminDemoData } from '../api/adminApi'
import { AdminNav } from '../components/AdminNav'
import { Icon } from '../components/Icon'
import { useNotifications } from '../context/useNotifications'

const wrap = 'mx-auto w-[calc(100%-36px)] max-w-[1450px] sm:w-[calc(100%-88px)]'
const card = 'rounded-[18px] border border-[#d8e0db] bg-white p-5 shadow-[0_8px_24px_#00000008] sm:p-6'

const money = (value) => `LKR ${Number(value || 0).toLocaleString()}`

const statusBadge = {
  Pending: 'bg-[#fbf0d9] text-[#8a6116]',
  Approved: 'bg-[#e3f1ea] text-[#1f6a4f]',
  Confirmed: 'bg-[#e3f1ea] text-[#1f6a4f]',
  Rejected: 'bg-[#f8e3e3] text-[#a33d3d]',
  Cancelled: 'bg-[#f8e3e3] text-[#a33d3d]',
}

export function AdminDashboardPage() {
  const notifCtx = useNotifications()
  const [overview, setOverview] = useState(null)
  const [loading, setLoading] = useState(true)
  const [seeding, setSeeding] = useState(false)
  const [error, setError] = useState('')
  const [banner, setBanner] = useState('')

  const refreshOverview = async () => {
    setLoading(true)
    try {
      const data = await getAdminOverview()
      setOverview(data)
      setError('')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let cancelled = false
    getAdminOverview()
      .then((data) => {
        if (!cancelled) {
          setOverview(data)
          setError('')
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const handleSeedDemo = async () => {
    setSeeding(true)
    setError('')
    try {
      const res = await seedAdminDemoData()
      setBanner(
        `${res.message} — Added ${res.usersCreated} user(s), ${res.hostelsCreated} hostel(s), ${res.reservationsCreated} reservation(s), ${res.paymentsCreated} payment(s), ${res.notificationsCreated} notification(s).`,
      )
      await refreshOverview()
      notifCtx?.refreshUnread?.()
    } catch (err) {
      setError(err.message)
    } finally {
      setSeeding(false)
    }
  }

  const stats = overview?.stats || {}
  const providers = stats.providers || {}
  const hostels = stats.hostels || {}
  const reservations = stats.reservations || {}
  const payments = stats.payments || {}

  return (
    <main className={`${wrap} pb-16 pt-7 sm:pt-10`}>
      <div className="flex gap-2 text-[10px] text-[#8f9d96] sm:text-xs">
        <Link to="/">Home</Link>
        <span>/</span>
        <span>Admin Dashboard</span>
      </div>

      <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <span className="inline-flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[1.25px] text-[#578879]">
            <span className="h-2 w-2 rounded-full bg-[#d4aa64]" />
            Administrator Control Centre
          </span>
          <h1 className="mt-2 text-[29px] font-extrabold tracking-[-1.2px] text-[#17483e] sm:text-4xl">
            StayMate Admin Dashboard
          </h1>
          <p className="mt-1.5 text-xs text-[#718079] sm:text-sm">
            Approve hostel providers and listings, manage users, and monitor reservations, payments, and alerts.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            disabled={seeding}
            onClick={handleSeedDemo}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[#d8e0db] bg-white px-4 text-xs font-bold text-[#17443b] transition hover:bg-[#eaf4ef] disabled:opacity-60"
          >
            <Icon name="check" size={15} />
            {seeding ? 'Seeding...' : 'Seed demo dataset'}
          </button>

          <Link
            to="/admin/approvals"
            className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#17443b] px-4 text-xs font-bold text-white transition hover:bg-[#246257]"
          >
            Review pending approvals ({(providers.Pending || 0) + (hostels.Pending || 0)})
          </Link>
        </div>
      </div>

      <AdminNav />

      {banner && (
        <div
          role="status"
          className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-[#b8dccb] bg-[#e5f4ec] px-4 py-3 text-xs font-semibold text-[#1f6a4f]"
        >
          <span>{banner}</span>
          <button type="button" onClick={() => setBanner('')} className="text-xs font-bold underline">
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div className="mt-5 rounded-xl border border-[#f2bac1] bg-[#fff2f2] px-4 py-3 text-xs text-[#a33d3d]">
          {error}
        </div>
      )}

      {/* Primary KPI Cards (Day 1 & Day 2: Students, Providers, Hostels, Reservations) */}
      <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link to="/admin/users" className={`${card} transition hover:-translate-y-0.5 hover:border-[#17443b]`}>
          <span className="text-xs font-bold text-[#52635f]">Registered students</span>
          <strong className="mt-2 block text-3xl text-[#17483e]">
            {loading ? '—' : stats.students ?? 0}
          </strong>
          <span className="mt-1.5 block text-xs text-[#718079]">Manage accounts &amp; access →</span>
        </Link>

        <Link to="/admin/approvals" className={`${card} transition hover:-translate-y-0.5 hover:border-[#17443b]`}>
          <span className="text-xs font-bold text-[#52635f]">Hostel providers</span>
          <strong className="mt-2 block text-3xl text-[#17483e]">
            {loading ? '—' : providers.total ?? 0}
          </strong>
          <span className="mt-1.5 block text-xs text-[#8a6116]">
            {providers.Pending ?? 0} pending · {providers.Approved ?? 0} approved
          </span>
        </Link>

        <Link to="/admin/approvals" className={`${card} transition hover:-translate-y-0.5 hover:border-[#17443b]`}>
          <span className="text-xs font-bold text-[#52635f]">Hostel listings</span>
          <strong className="mt-2 block text-3xl text-[#17483e]">
            {loading ? '—' : hostels.total ?? 0}
          </strong>
          <span className="mt-1.5 block text-xs text-[#8a6116]">
            {hostels.Pending ?? 0} pending · {hostels.Approved ?? 0} live
          </span>
        </Link>

        <Link to="/admin/reservations" className={`${card} transition hover:-translate-y-0.5 hover:border-[#17443b]`}>
          <span className="text-xs font-bold text-[#52635f]">Reservations</span>
          <strong className="mt-2 block text-3xl text-[#17483e]">
            {loading ? '—' : reservations.total ?? 0}
          </strong>
          <span className="mt-1.5 block text-xs text-[#718079]">
            {reservations.Confirmed ?? 0} confirmed · {reservations.Pending ?? 0} pending
          </span>
        </Link>
      </section>

      {/* Secondary Monitoring Cards */}
      <section className="mt-4 grid gap-4 sm:grid-cols-3">
        <Link to="/admin/payments" className={`${card} transition hover:border-[#17443b]`}>
          <span className="text-xs font-bold text-[#52635f]">Collected payments</span>
          <strong className="mt-2 block text-2xl text-[#17483e]">
            {loading ? '—' : money(payments.totalCollected)}
          </strong>
          <span className="mt-1 block text-xs text-[#8f9d96]">
            {payments.paidCount ?? 0} paid · {payments.failedCount ?? 0} failed
          </span>
        </Link>

        <Link to="/reports" className={`${card} transition hover:border-[#17443b]`}>
          <span className="text-xs font-bold text-[#52635f]">Open content reports</span>
          <strong className="mt-2 block text-2xl text-[#9b5b1c]">
            {loading ? '—' : stats.openReports ?? 0}
          </strong>
          <span className="mt-1 block text-xs text-[#8f9d96]">Review flagged listings &amp; reports →</span>
        </Link>

        <Link to="/notifications" className={`${card} transition hover:border-[#17443b]`}>
          <span className="text-xs font-bold text-[#52635f]">Unread admin alerts</span>
          <strong className="mt-2 block text-2xl text-[#17483e]">
            {loading ? '—' : stats.unreadNotifications ?? 0}
          </strong>
          <span className="mt-1 block text-xs text-[#8f9d96]">Open Notification Center →</span>
        </Link>
      </section>

      {/* Recent Activity */}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className={card}>
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#17483e]">Recent hostel submissions</h2>
              <p className="text-xs text-[#718079]">Only Approved listings appear in student search</p>
            </div>
            <Link to="/admin/approvals" className="text-xs font-bold text-[#17443b] hover:underline">
              Manage all →
            </Link>
          </div>

          <div className="mt-4 divide-y divide-[#eef2ef]">
            {(overview?.recentHostels || []).length === 0 ? (
              <p className="py-8 text-center text-xs text-[#8f9d96]">
                No hostel submissions yet. Click “Seed demo dataset” to populate sample data.
              </p>
            ) : (
              overview.recentHostels.map((h) => (
                <div key={h._id} className="flex items-center justify-between gap-3 py-3 text-xs">
                  <div>
                    <strong className="block text-sm text-[#17483e]">{h.name}</strong>
                    <span className="text-[#718079]">
                      {h.city} · Host: {h.providerName} · {money(h.startingPrice)}/mo
                    </span>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                      statusBadge[h.status] || 'bg-[#edf2ef] text-[#45625a]'
                    }`}
                  >
                    {h.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>

        <section className={card}>
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#17483e]">Recent student reservations</h2>
              <p className="text-xs text-[#718079]">Latest booking requests across hostels</p>
            </div>
            <Link to="/admin/reservations" className="text-xs font-bold text-[#17443b] hover:underline">
              Monitor all →
            </Link>
          </div>

          <div className="mt-4 divide-y divide-[#eef2ef]">
            {(overview?.recentReservations || []).length === 0 ? (
              <p className="py-8 text-center text-xs text-[#8f9d96]">
                No reservations recorded yet.
              </p>
            ) : (
              overview.recentReservations.map((r) => (
                <div key={r._id} className="flex items-center justify-between gap-3 py-3 text-xs">
                  <div>
                    <strong className="block text-sm text-[#17483e]">{r.studentName}</strong>
                    <span className="text-[#718079]">
                      {r.hostelName} · {r.roomType} · {money(r.monthlyRent)}/mo
                    </span>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                      statusBadge[r.status] || 'bg-[#edf2ef] text-[#45625a]'
                    }`}
                  >
                    {r.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </main>
  )
}
