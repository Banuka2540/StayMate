import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { deleteAdminUser, getAdminUsers, updateAdminUserStatus } from '../api/adminApi'
import { AdminNav } from '../components/AdminNav'
import { Icon } from '../components/Icon'

const wrap = 'mx-auto w-[calc(100%-36px)] max-w-[1450px] sm:w-[calc(100%-88px)]'
const card = 'rounded-[18px] border border-[#d8e0db] bg-white p-5 shadow-[0_8px_24px_#00000008] sm:p-6'

const statusBadge = {
  Approved: 'bg-[#e3f1ea] text-[#1f6a4f]',
  Pending: 'bg-[#fbf0d9] text-[#8a6116]',
  Rejected: 'bg-[#f8e3e3] text-[#a33d3d]',
  Suspended: 'bg-[#f8e3e3] text-[#a33d3d]',
}

export function AdminUsersPage() {
  const [users, setUsers] = useState([])
  const [countsByRole, setCountsByRole] = useState({})
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [roleFilter, setRoleFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [banner, setBanner] = useState('')
  const [deleting, setDeleting] = useState(null)

  const reload = async () => {
    setLoading(true)
    try {
      const data = await getAdminUsers({
        role: roleFilter,
        status: statusFilter,
        search: search.trim(),
        page,
        limit: 15,
      })
      setUsers(data.users || [])
      setCountsByRole(data.countsByRole || {})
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
    getAdminUsers({
      role: roleFilter,
      status: statusFilter,
      search: search.trim(),
      page,
      limit: 15,
    })
      .then((data) => {
        if (cancelled) return
        setUsers(data.users || [])
        setCountsByRole(data.countsByRole || {})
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
  }, [page, roleFilter, search, statusFilter])

  const handleStatusChange = async (user, nextStatus) => {
    try {
      await updateAdminUserStatus(user._id, { status: nextStatus })
      setBanner(`${user.name} marked as ${nextStatus}.`)
      await reload()
    } catch (err) {
      setError(err.message)
    }
  }

  const handleDelete = async () => {
    if (!deleting) return
    try {
      const res = await deleteAdminUser(deleting._id)
      setBanner(res.message)
      setDeleting(null)
      await reload()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <main className={`${wrap} pb-16 pt-7 sm:pt-10`}>
      <div className="flex gap-2 text-[10px] text-[#8f9d96] sm:text-xs">
        <Link to="/">Home</Link>
        <span>/</span>
        <Link to="/admin">Admin</Link>
        <span>/</span>
        <span>Registered Users</span>
      </div>

      <div className="mt-4">
        <h1 className="text-[29px] font-extrabold tracking-[-1.2px] text-[#17483e] sm:text-4xl">
          User Management
        </h1>
        <p className="mt-1.5 text-xs text-[#718079] sm:text-sm">
          View registered students, hostel providers, and administrators, and manage account access.
        </p>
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
            {['All', 'Student', 'Provider', 'Admin'].map((r) => {
              const count =
                r === 'All'
                  ? Object.values(countsByRole).reduce((a, b) => a + b, 0)
                  : r === 'Student'
                    ? (countsByRole.Student || 0) + (countsByRole.User || 0)
                    : countsByRole[r] || 0
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    setRoleFilter(r)
                    setPage(1)
                  }}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                    roleFilter === r
                      ? 'bg-[#17443b] text-white'
                      : 'bg-[#f4f7f5] text-[#45625a] hover:bg-[#e5efe9]'
                  }`}
                >
                  {r} ({count})
                </button>
              )
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by account status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value)
                setPage(1)
              }}
              className="h-10 rounded-xl border border-[#d8e0db] bg-[#fbfaf7] px-3 text-xs font-semibold text-[#203f38]"
            >
              <option value="All">All statuses</option>
              <option value="Approved">Approved</option>
              <option value="Pending">Pending</option>
              <option value="Suspended">Suspended</option>
              <option value="Rejected">Rejected</option>
            </select>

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
                placeholder="Search name, email, hostel..."
                className="h-10 rounded-xl border border-[#d8e0db] bg-[#fbfaf7] pl-9 pr-3 text-xs text-[#203f38] outline-none focus:border-[#17443b]"
              />
            </div>
          </div>
        </div>

        {loading ? (
          <p className="py-12 text-center text-sm text-[#718079]">Loading registered users...</p>
        ) : users.length === 0 ? (
          <p className="py-12 text-center text-sm text-[#718079]">
            No users match these filters. Visit Admin Overview and click “Seed demo dataset” to load sample users.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#e7ece9] text-[11px] uppercase tracking-[.6px] text-[#8f9d96]">
                  <th className="py-3 pr-3 font-bold">Name</th>
                  <th className="py-3 pr-3 font-bold">Email</th>
                  <th className="py-3 pr-3 font-bold">Role</th>
                  <th className="py-3 pr-3 font-bold">Details</th>
                  <th className="py-3 pr-3 font-bold">Status</th>
                  <th className="py-3 text-right font-bold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u._id} className="border-b border-[#eef1ef] text-[#33504a] last:border-0">
                    <td className="py-3.5 pr-3 font-bold text-[#17483e]">{u.name}</td>
                    <td className="py-3.5 pr-3 text-[#5c6d67]">{u.email}</td>
                    <td className="py-3.5 pr-3 font-semibold">{u.role === 'User' ? 'Student' : u.role}</td>
                    <td className="py-3.5 pr-3 text-[#718079]">
                      {u.businessName || u.university || u.phone || '—'}
                    </td>
                    <td className="py-3.5 pr-3">
                      <span
                        className={`inline-block rounded-full px-2.5 py-1 text-[10px] font-bold ${
                          statusBadge[u.status || 'Approved'] || ''
                        }`}
                      >
                        {u.status || 'Approved'}
                      </span>
                    </td>
                    <td className="py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {u.status !== 'Approved' && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(u, 'Approved')}
                            className="rounded-lg bg-[#17443b] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#246257]"
                          >
                            Activate
                          </button>
                        )}
                        {u.status !== 'Suspended' && u.role !== 'Admin' && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(u, 'Suspended')}
                            className="rounded-lg border border-[#e6ece8] bg-white px-2.5 py-1 text-[11px] font-bold text-[#8a6116] hover:bg-[#fdf6ea]"
                          >
                            Suspend
                          </button>
                        )}
                        {u.role !== 'Admin' && (
                          <button
                            type="button"
                            onClick={() => setDeleting(u)}
                            aria-label={`Delete ${u.name}`}
                            className="grid h-7 w-7 place-items-center rounded-lg border border-[#e6ece8] bg-white text-[#7f8c86] hover:border-[#f2bac1] hover:text-[#a33d3d]"
                          >
                            <Icon name="trash" size={13} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-5 flex items-center justify-between border-t border-[#edf1ef] pt-4 text-xs text-[#78827f]">
          <span>{total} user(s)</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="rounded-lg border border-[#d8e0db] bg-white px-3 py-1.5 font-bold disabled:opacity-40"
            >
              Previous
            </button>
            <span>Page {page} of {pages}</span>
            <button
              type="button"
              disabled={page >= pages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border border-[#d8e0db] bg-white px-3 py-1.5 font-bold disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </section>

      {deleting && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-[#0f2a25]/50 p-4" onClick={() => setDeleting(null)}>
          <div role="dialog" aria-modal="true" className="w-full max-w-[400px] rounded-[18px] bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-extrabold text-[#17483e]">Remove user account?</h2>
            <p className="mt-1.5 text-xs text-[#718079]">
              This will permanently remove <strong>{deleting.name}</strong> ({deleting.email}).
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setDeleting(null)} className="min-h-10 rounded-xl border border-[#d8e0db] bg-white px-4 text-xs font-bold text-[#33504a]">Cancel</button>
              <button type="button" onClick={handleDelete} className="min-h-10 rounded-xl border-0 bg-[#a33d3d] px-4 text-xs font-bold text-white">Delete user</button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
