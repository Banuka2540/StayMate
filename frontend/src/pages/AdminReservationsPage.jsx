import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getAdminReservations, updateAdminReservationStatus } from '../api/adminApi'
import { getReportExportUrl } from '../api/notificationApi'
import { AdminNav } from '../components/AdminNav'
import { Icon } from '../components/Icon'
import { useNotifications } from '../context/useNotifications'

const wrap = 'mx-auto w-[calc(100%-36px)] max-w-[1450px] sm:w-[calc(100%-88px)]'
const card = 'rounded-[18px] border border-[#d8e0db] bg-white p-5 shadow-[0_8px_24px_#00000008] sm:p-6'

const money = (value) => `LKR ${Number(value || 0).toLocaleString()}`
const shortDate = (value) =>
  value ? new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'

const statusBadge = {
  Pending: 'bg-[#fbf0d9] text-[#8a6116]',
  Confirmed: 'bg-[#e3f1ea] text-[#1f6a4f]',
  Cancelled: 'bg-[#f8e3e3] text-[#a33d3d]',
  Completed: 'bg-[#e6f0f8] text-[#28557d]',
}

export function AdminReservationsPage() {
  const notifCtx = useNotifications()
  const [reservations, setReservations] = useState([])
  const [countsByStatus, setCountsByStatus] = useState({ Pending: 0, Confirmed: 0, Cancelled: 0, Completed: 0 })
  const [statusFilter, setStatusFilter] = useState('All')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [banner, setBanner] = useState('')

  const [editing, setEditing] = useState(null)
  const [nextStatus, setNextStatus] = useState('Confirmed')
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)

  const reload = async () => {
    setLoading(true)
    try {
      const data = await getAdminReservations({
        status: statusFilter,
        search: search.trim(),
        page,
        limit: 15,
      })
      setReservations(data.reservations || [])
      setCountsByStatus(data.countsByStatus || { Pending: 0, Confirmed: 0, Cancelled: 0, Completed: 0 })
      setTotal(data.total || 0)
      setPages(data.pages || 1)
      setError('')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let cancelled = false
    getAdminReservations({
      status: statusFilter,
      search: search.trim(),
      page,
      limit: 15,
    })
      .then((data) => {
        if (cancelled) return
        setReservations(data.reservations || [])
        setCountsByStatus(data.countsByStatus || { Pending: 0, Confirmed: 0, Cancelled: 0, Completed: 0 })
        setTotal(data.total || 0)
        setPages(data.pages || 1)
        setError('')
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
  }, [page, search, statusFilter])

  const openModal = (item) => {
    setEditing(item)
    setNextStatus(item.status)
    setNote(item.note || '')
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!editing) return
    setSaving(true)
    setError('')
    try {
      const res = await updateAdminReservationStatus(editing._id, { status: nextStatus, note })
      setBanner(`${res.message}. Student and provider notifications updated.`)
      setEditing(null)
      await reload()
      notifCtx?.refreshUnread?.()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className={`${wrap} pb-16 pt-7 sm:pt-10`}>
      <div className="flex gap-2 text-[10px] text-[#8f9d96] sm:text-xs">
        <Link to="/">Home</Link>
        <span>/</span>
        <Link to="/admin">Admin</Link>
        <span>/</span>
        <span>Reservation Monitoring</span>
      </div>

      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[29px] font-extrabold tracking-[-1.2px] text-[#17483e] sm:text-4xl">
            Reservation Monitoring
          </h1>
          <p className="mt-1.5 text-xs text-[#718079] sm:text-sm">
            Monitor student room bookings, move-in dates, rent amounts, and booking statuses across all hostels.
          </p>
        </div>

        <a
          href={getReportExportUrl('reservations', 'all')}
          className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#17443b] px-4 text-xs font-bold text-white transition hover:bg-[#246257]"
        >
          <Icon name="download" size={15} />
          Export reservations CSV
        </a>
      </div>

      <AdminNav />

      {banner && (
        <div role="status" className="mt-5 flex items-center justify-between rounded-xl border border-[#b8dccb] bg-[#e5f4ec] px-4 py-3 text-xs font-semibold text-[#1f6a4f]">
          <span>{banner}</span>
          <button type="button" onClick={() => setBanner('')} className="font-bold underline">Dismiss</button>
        </div>
      )}

      {error && (
        <div className="mt-5 rounded-xl border border-[#f2bac1] bg-[#fff2f2] px-4 py-3 text-xs text-[#a33d3d]">
          {error}
        </div>
      )}

      <section className={`${card} mt-6`}>
        <div className="flex flex-col gap-3 border-b border-[#edf1ef] pb-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            {['All', 'Pending', 'Confirmed', 'Cancelled', 'Completed'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setStatusFilter(st)
                  setPage(1)
                }}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  statusFilter === st ? 'bg-[#17443b] text-white' : 'bg-[#f4f7f5] text-[#45625a]'
                }`}
              >
                {st}
                {st !== 'All' && <span className="ml-1 opacity-80">({countsByStatus[st] || 0})</span>}
              </button>
            ))}
          </div>

          <div className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#718079]">
              <Icon name="search" size={15} />
            </span>
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder="Search student, hostel, room..."
              className="h-10 rounded-xl border border-[#d8e0db] bg-[#fbfaf7] pl-9 pr-3 text-xs outline-none focus:border-[#17443b]"
            />
          </div>
        </div>

        {loading ? (
          <p className="py-12 text-center text-sm text-[#718079]">Loading reservations...</p>
        ) : reservations.length === 0 ? (
          <p className="py-12 text-center text-sm text-[#718079]">No reservations found for this filter.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#e7ece9] text-[11px] uppercase tracking-[.6px] text-[#8f9d96]">
                  <th className="py-3 pr-3 font-bold">Student</th>
                  <th className="py-3 pr-3 font-bold">Hostel &amp; Room</th>
                  <th className="py-3 pr-3 font-bold">Move-in</th>
                  <th className="py-3 pr-3 font-bold">Monthly rent</th>
                  <th className="py-3 pr-3 font-bold">Advance</th>
                  <th className="py-3 pr-3 font-bold">Status</th>
                  <th className="py-3 text-right font-bold">Action</th>
                </tr>
              </thead>
              <tbody>
                {reservations.map((r) => (
                  <tr key={r._id} className="border-b border-[#eef1ef] text-[#33504a] last:border-0">
                    <td className="py-3.5 pr-3">
                      <strong className="block text-[#17483e]">{r.studentName}</strong>
                      <span className="text-[11px] text-[#718079]">{r.studentIdNumber || r.studentEmail || 'Student'}</span>
                    </td>
                    <td className="py-3.5 pr-3">
                      <strong className="block text-[#1b463e]">{r.hostelName}</strong>
                      <span className="text-[11px] text-[#718079]">{r.roomType} · {r.durationMonths} mo</span>
                    </td>
                    <td className="py-3.5 pr-3 whitespace-nowrap">{shortDate(r.moveInDate)}</td>
                    <td className="py-3.5 pr-3 font-bold whitespace-nowrap text-[#17483e]">{money(r.monthlyRent)}</td>
                    <td className="py-3.5 pr-3 whitespace-nowrap">{money(r.advanceAmount)}</td>
                    <td className="py-3.5 pr-3">
                      <span className={`inline-block rounded-full px-2.5 py-1 text-[10px] font-bold ${statusBadge[r.status] || ''}`}>
                        {r.status}
                      </span>
                    </td>
                    <td className="py-3.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openModal(r)}
                        className="rounded-lg border border-[#dce6e0] bg-white px-3 py-1.5 text-[11px] font-bold text-[#17443b] hover:bg-[#eaf4ef]"
                      >
                        Update status
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-5 flex items-center justify-between border-t border-[#edf1ef] pt-4 text-xs text-[#78827f]">
          <span>{total} reservation(s)</span>
          <div className="flex items-center gap-2">
            <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-lg border border-[#d8e0db] bg-white px-3 py-1.5 font-bold disabled:opacity-40">Previous</button>
            <span>Page {page} of {pages}</span>
            <button type="button" disabled={page >= pages} onClick={() => setPage((p) => p + 1)} className="rounded-lg border border-[#d8e0db] bg-white px-3 py-1.5 font-bold disabled:opacity-40">Next</button>
          </div>
        </div>
      </section>

      {editing && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-[#0f2a25]/50 p-4" onClick={() => setEditing(null)}>
          <div role="dialog" aria-modal="true" className="w-full max-w-[440px] rounded-[18px] bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-extrabold text-[#17483e]">Update reservation status</h2>
            <p className="mt-1 text-xs text-[#718079]">
              {editing.studentName} · {editing.hostelName} ({editing.roomType})
            </p>
            <form onSubmit={handleSave} className="mt-4 space-y-3">
              <label className="block text-[11px] font-bold text-[#52635f]">
                Reservation status
                <select
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-xl border border-[#d8e0db] px-3 text-xs outline-none focus:border-[#17443b]"
                >
                  <option value="Pending">Pending</option>
                  <option value="Confirmed">Confirmed</option>
                  <option value="Cancelled">Cancelled</option>
                  <option value="Completed">Completed</option>
                </select>
              </label>
              <label className="block text-[11px] font-bold text-[#52635f]">
                Admin / host note
                <textarea
                  rows={3}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="mt-1.5 w-full resize-none rounded-xl border border-[#d8e0db] p-3 text-xs outline-none focus:border-[#17443b]"
                />
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setEditing(null)} className="min-h-10 rounded-xl border border-[#d8e0db] bg-white px-4 text-xs font-bold text-[#33504a]">Cancel</button>
                <button type="submit" disabled={saving} className="min-h-10 rounded-xl border-0 bg-[#17443b] px-5 text-xs font-bold text-white">
                  {saving ? 'Saving...' : 'Save status'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  )
}
