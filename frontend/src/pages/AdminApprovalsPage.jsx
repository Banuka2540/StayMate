import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  approveOrRejectHostel,
  approveOrRejectProvider,
  getAdminHostels,
  getAdminProviders,
} from '../api/adminApi'
import { AdminNav } from '../components/AdminNav'
import { useNotifications } from '../context/useNotifications'

const wrap = 'mx-auto w-[calc(100%-36px)] max-w-[1450px] sm:w-[calc(100%-88px)]'
const card = 'rounded-[18px] border border-[#d8e0db] bg-white p-5 shadow-[0_8px_24px_#00000008] sm:p-6'

const money = (value) => `LKR ${Number(value || 0).toLocaleString()}`

const statusBadge = {
  Pending: 'bg-[#fbf0d9] text-[#8a6116]',
  Approved: 'bg-[#e3f1ea] text-[#1f6a4f]',
  Rejected: 'bg-[#f8e3e3] text-[#a33d3d]',
}

export function AdminApprovalsPage() {
  const notifCtx = useNotifications()
  const [tab, setTab] = useState('hostels')
  const [statusFilter, setStatusFilter] = useState('All')
  const [search, setSearch] = useState('')

  const [hostels, setHostels] = useState([])
  const [hostelCounts, setHostelCounts] = useState({ Pending: 0, Approved: 0, Rejected: 0 })
  const [providers, setProviders] = useState([])
  const [providerCounts, setProviderCounts] = useState({ Pending: 0, Approved: 0, Rejected: 0 })

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [banner, setBanner] = useState('')

  const [decisionModal, setDecisionModal] = useState(null)
  const [approvalNote, setApprovalNote] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const refreshData = async () => {
    setLoading(true)
    try {
      const [hData, pData] = await Promise.all([
        getAdminHostels({ status: statusFilter, search: search.trim() }),
        getAdminProviders({ status: statusFilter, search: search.trim() }),
      ])
      setHostels(hData.hostels || [])
      setHostelCounts(hData.countsByStatus || { Pending: 0, Approved: 0, Rejected: 0 })
      setProviders(pData.providers || [])
      setProviderCounts(pData.countsByStatus || { Pending: 0, Approved: 0, Rejected: 0 })
      setError('')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let cancelled = false
    Promise.all([
      getAdminHostels({ status: statusFilter, search: search.trim() }),
      getAdminProviders({ status: statusFilter, search: search.trim() }),
    ])
      .then(([hData, pData]) => {
        if (cancelled) return
        setHostels(hData.hostels || [])
        setHostelCounts(hData.countsByStatus || { Pending: 0, Approved: 0, Rejected: 0 })
        setProviders(pData.providers || [])
        setProviderCounts(pData.countsByStatus || { Pending: 0, Approved: 0, Rejected: 0 })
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
  }, [search, statusFilter])

  const openDecision = (kind, item, nextStatus) => {
    setDecisionModal({ kind, item, nextStatus })
    setApprovalNote(item.approvalNote || '')
  }

  const handleConfirmDecision = async (e) => {
    e.preventDefault()
    if (!decisionModal) return
    setSubmitting(true)
    setError('')
    try {
      const { kind, item, nextStatus } = decisionModal
      const res =
        kind === 'hostel'
          ? await approveOrRejectHostel(item._id, { status: nextStatus, approvalNote })
          : await approveOrRejectProvider(item._id, { status: nextStatus, approvalNote })
      setBanner(`${res.message}. Notification sent to provider.`)
      setDecisionModal(null)
      setApprovalNote('')
      await refreshData()
      notifCtx?.refreshUnread?.()
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className={`${wrap} pb-16 pt-7 sm:pt-10`}>
      <div className="flex gap-2 text-[10px] text-[#8f9d96] sm:text-xs">
        <Link to="/">Home</Link>
        <span>/</span>
        <Link to="/admin">Admin</Link>
        <span>/</span>
        <span>Approvals</span>
      </div>

      <div className="mt-4">
        <h1 className="text-[29px] font-extrabold tracking-[-1.2px] text-[#17483e] sm:text-4xl">
          Provider &amp; Listing Approvals
        </h1>
        <p className="mt-1.5 text-xs text-[#718079] sm:text-sm">
          Verify hostel providers and approve listings before they appear in student search results.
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
          <div className="inline-flex rounded-xl border border-[#d8e0db] bg-[#f8fbf9] p-1">
            <button
              type="button"
              onClick={() => setTab('hostels')}
              className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
                tab === 'hostels' ? 'bg-[#17443b] text-white' : 'text-[#52635f]'
              }`}
            >
              Hostel listings ({hostelCounts.Pending || 0} pending)
            </button>
            <button
              type="button"
              onClick={() => setTab('providers')}
              className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
                tab === 'providers' ? 'bg-[#17443b] text-white' : 'text-[#52635f]'
              }`}
            >
              Hostel providers ({providerCounts.Pending || 0} pending)
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {['All', 'Pending', 'Approved', 'Rejected'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                  statusFilter === st ? 'bg-[#17443b] text-white' : 'bg-[#f4f7f5] text-[#45625a]'
                }`}
              >
                {st}
              </button>
            ))}

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or location..."
              className="h-9 rounded-xl border border-[#d8e0db] bg-[#fbfaf7] px-3 text-xs outline-none focus:border-[#17443b]"
            />
          </div>
        </div>

        {loading ? (
          <p className="py-12 text-center text-sm text-[#718079]">Loading approval queue...</p>
        ) : tab === 'hostels' ? (
          hostels.length === 0 ? (
            <p className="py-12 text-center text-sm text-[#718079]">No hostel listings match this filter.</p>
          ) : (
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              {hostels.map((h) => (
                <article key={h._id} className="flex flex-col justify-between rounded-2xl border border-[#e3ebe6] bg-[#fcfdfb] p-4">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-extrabold text-[#17483e]">{h.name}</h3>
                        <p className="mt-0.5 text-xs text-[#718079]">
                          {h.address}, {h.city} · {h.genderType}
                        </p>
                      </div>
                      <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${statusBadge[h.status] || ''}`}>
                        {h.status}
                      </span>
                    </div>

                    <p className="mt-2.5 text-xs leading-5 text-[#52635f]">{h.description}</p>

                    <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-[#31594f]">
                      <span className="rounded-full bg-[#e9f2ed] px-2.5 py-0.5 font-semibold">
                        From {money(h.startingPrice)}/mo
                      </span>
                      <span className="rounded-full bg-[#e9f2ed] px-2.5 py-0.5 font-semibold">
                        Provider: {h.providerName}
                      </span>
                      <span className="rounded-full bg-[#e9f2ed] px-2.5 py-0.5 font-semibold">
                        {h.rooms?.length || 0} room type(s)
                      </span>
                    </div>

                    {h.approvalNote && (
                      <p className="mt-2.5 rounded-lg bg-[#f4f7f5] px-3 py-2 text-[11px] text-[#52635f]">
                        <strong>Admin note:</strong> {h.approvalNote}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-[#edf1ef] pt-3">
                    {h.status !== 'Approved' && (
                      <button
                        type="button"
                        onClick={() => openDecision('hostel', h, 'Approved')}
                        className="rounded-xl bg-[#17443b] px-4 py-2 text-xs font-bold text-white hover:bg-[#246257]"
                      >
                        Approve listing
                      </button>
                    )}
                    {h.status !== 'Rejected' && (
                      <button
                        type="button"
                        onClick={() => openDecision('hostel', h, 'Rejected')}
                        className="rounded-xl border border-[#f2bac1] bg-[#fff5f5] px-4 py-2 text-xs font-bold text-[#a33d3d] hover:bg-[#ffe8e8]"
                      >
                        Reject
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )
        ) : providers.length === 0 ? (
          <p className="py-12 text-center text-sm text-[#718079]">No hostel providers match this filter.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#e7ece9] text-[11px] uppercase tracking-[.6px] text-[#8f9d96]">
                  <th className="py-3 pr-3 font-bold">Provider</th>
                  <th className="py-3 pr-3 font-bold">Hostel / Business</th>
                  <th className="py-3 pr-3 font-bold">Contact</th>
                  <th className="py-3 pr-3 font-bold">Status</th>
                  <th className="py-3 text-right font-bold">Decision</th>
                </tr>
              </thead>
              <tbody>
                {providers.map((p) => (
                  <tr key={p._id} className="border-b border-[#eef1ef] text-[#33504a] last:border-0">
                    <td className="py-3.5 pr-3 font-bold text-[#17483e]">{p.name}</td>
                    <td className="py-3.5 pr-3">{p.businessName || '—'}</td>
                    <td className="py-3.5 pr-3 text-[#5c6d67]">
                      <div>{p.email}</div>
                      {p.phone && <div className="text-[11px] text-[#84918c]">{p.phone}</div>}
                    </td>
                    <td className="py-3.5 pr-3">
                      <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${statusBadge[p.status] || ''}`}>
                        {p.status}
                      </span>
                      {p.approvalNote && <p className="mt-1 text-[10px] text-[#718079]">{p.approvalNote}</p>}
                    </td>
                    <td className="py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex gap-2">
                        {p.status !== 'Approved' && (
                          <button
                            type="button"
                            onClick={() => openDecision('provider', p, 'Approved')}
                            className="rounded-lg bg-[#17443b] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#246257]"
                          >
                            Approve
                          </button>
                        )}
                        {p.status !== 'Rejected' && (
                          <button
                            type="button"
                            onClick={() => openDecision('provider', p, 'Rejected')}
                            className="rounded-lg border border-[#f2bac1] bg-[#fff5f5] px-3 py-1.5 text-[11px] font-bold text-[#a33d3d]"
                          >
                            Reject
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
      </section>

      {decisionModal && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-[#0f2a25]/50 p-4" onClick={() => setDecisionModal(null)}>
          <div role="dialog" aria-modal="true" className="w-full max-w-[440px] rounded-[18px] bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-extrabold text-[#17483e]">
              {decisionModal.nextStatus === 'Approved' ? 'Approve' : 'Reject'}{' '}
              {decisionModal.kind === 'hostel' ? 'hostel listing' : 'hostel provider'}?
            </h2>
            <p className="mt-1 text-xs text-[#718079]">
              Target: <strong>{decisionModal.item.name}</strong>. An automatic notification will be sent to the provider.
            </p>
            <form onSubmit={handleConfirmDecision} className="mt-4 space-y-3">
              <label className="block text-[11px] font-bold text-[#52635f]">
                Approval / rejection note (optional)
                <textarea
                  rows={3}
                  value={approvalNote}
                  onChange={(e) => setApprovalNote(e.target.value)}
                  placeholder={
                    decisionModal.nextStatus === 'Approved'
                      ? 'Verified and approved for StayMate students.'
                      : 'Please clarify photos or room details before resubmitting.'
                  }
                  className="mt-1.5 w-full resize-none rounded-xl border border-[#d8e0db] p-3 text-xs outline-none focus:border-[#17443b]"
                />
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setDecisionModal(null)} className="min-h-10 rounded-xl border border-[#d8e0db] bg-white px-4 text-xs font-bold text-[#33504a]">Cancel</button>
                <button
                  type="submit"
                  disabled={submitting}
                  className={`min-h-10 rounded-xl border-0 px-5 text-xs font-bold text-white ${
                    decisionModal.nextStatus === 'Approved' ? 'bg-[#17443b]' : 'bg-[#a33d3d]'
                  }`}
                >
                  {submitting ? 'Saving...' : `Confirm ${decisionModal.nextStatus}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  )
}
