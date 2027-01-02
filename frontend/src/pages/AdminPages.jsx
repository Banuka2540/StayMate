import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { apiAssetUrl, apiRequest } from '../api'
import { useAuth } from '../auth/useAuth'
import { Icon } from '../components/Icon'
import {
  Badge,
  DataTable,
  Field,
  PageHeading,
  Panel,
  PortalLayout,
  PrimaryButton,
  StatCard,
} from '../components/PortalUi'

const adminNav = [
  { label: 'Platform overview', to: '/admin', icon: 'home' },
  { label: 'Students & providers', to: '/admin/users', icon: 'check' },
  { label: 'Listing review', to: '/admin/listings', icon: 'home' },
  { label: 'Reservations & payments', to: '/admin/reservations', icon: 'wallet' },
  { label: 'Reports & analytics', to: '/admin/reports', icon: 'magnify' },
]

function useAdminData(path, refresh = 0) {
  const [state, setState] = useState(null)
  const key = `${path}:${refresh}`
  useEffect(() => {
    let active = true
    apiRequest(path)
      .then((data) => { if (active) setState({ key, data, error: '' }) })
      .catch((error) => { if (active) setState({ key, data: null, error: error.message }) })
    return () => { active = false }
  }, [key, path])
  const current = state?.key === key ? state : null
  return { data: current?.data || null, error: current?.error || '', loading: !current }
}

const dateLabel = (value) => value
  ? new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
  : 'Not set'
const money = (value) => `LKR ${Number(value || 0).toLocaleString('en-LK')}`

export function AdminLoginPage() {
  const navigate = useNavigate()
  const { signIn, signOut, bootstrapAdmin } = useAuth()
  const [bootstrapStatus, setBootstrapStatus] = useState(null)
  const [mode, setMode] = useState('login')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const bootstrapInstructions = {
    token_missing: 'To enable initial setup (if no administrator exists), configure a 32-character or longer ADMIN_BOOTSTRAP_TOKEN in the root .env and restart the backend.',
    token_too_short: 'ADMIN_BOOTSTRAP_TOKEN must contain at least 32 characters.',
    authentication_not_configured: 'Configure JWT_SECRET in the root .env and restart the backend before creating an administrator.',
  }

  useEffect(() => {
    let active = true
    apiRequest('/auth/admin/bootstrap-status')
      .then((status) => { if (active) setBootstrapStatus(status) })
      .catch((statusError) => {
        if (active) setBootstrapStatus({ enabled: false, error: statusError.message })
      })
    return () => { active = false }
  }, [])

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    const form = Object.fromEntries(new FormData(event.currentTarget).entries())
    try {
      const user = mode === 'bootstrap'
        ? await bootstrapAdmin({
          name: form.name,
          email: form.email,
          password: form.password,
          bootstrapToken: form.bootstrapToken,
        })
        : await signIn({ email: form.email, password: form.password })
      if (user.role !== 'Admin') {
        await signOut()
        throw new Error('Administrator access is required.')
      }
      navigate('/admin', { replace: true })
    } catch (submitError) {
      setError(submitError.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="grid min-h-screen bg-white lg:grid-cols-[1.05fr_.95fr]">
      <section className="flex items-center justify-center px-5 py-12 sm:px-12">
        <div className="w-full max-w-[420px]">
          <Link className="inline-flex items-center gap-2 text-lg font-extrabold text-[#173f38]" to="/">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#153f38] text-white"><Icon name="home" size={18} /></span>
            StayMate
          </Link>
          <p className="mt-12 text-[11px] font-extrabold uppercase tracking-[1.4px] text-[#588575]">Administrator access</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-[-1px] text-[#17483e]">
            {mode === 'bootstrap' ? 'Create first administrator' : 'Secure sign in'}
          </h1>
          <p className="mt-2 text-sm leading-6 text-[#78867e]">
            {mode === 'bootstrap'
              ? 'One-time setup for the initial administrator account.'
              : 'Sign in to review listings, manage accounts, and monitor platform activity.'}
          </p>
          <form className="mt-7 grid gap-4" onSubmit={submit}>
            {mode === 'bootstrap' && (
              <>
                <Field name="name" label="Full name" autoComplete="name" minLength={2} maxLength={100} required />
                <Field name="bootstrapToken" label="One-time setup token" type="password" autoComplete="off" minLength={32} required />
              </>
            )}
            <Field name="email" label="Administrator email" type="email" placeholder="admin@staymate.lk" autoComplete="username" required />
            <Field
              name="password"
              label={mode === 'bootstrap' ? 'Create password' : 'Password'}
              type="password"
              placeholder={mode === 'bootstrap' ? 'At least 12 characters' : 'Enter your password'}
              autoComplete={mode === 'bootstrap' ? 'new-password' : 'current-password'}
              minLength={mode === 'bootstrap' ? 12 : undefined}
              required
            />
            {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
            <PrimaryButton className="mt-2 w-full" type="submit" disabled={submitting}>
              {submitting
                ? 'Please wait…'
                : mode === 'bootstrap'
                  ? 'Create administrator'
                  : 'Sign in securely'}
            </PrimaryButton>
          </form>
          {bootstrapStatus?.enabled && (
            <button
              className="mt-5 w-full text-center text-xs font-bold text-[#31735b] hover:underline"
              type="button"
              onClick={() => {
                setError('')
                setMode((current) => current === 'bootstrap' ? 'login' : 'bootstrap')
              }}
            >
              {mode === 'bootstrap' ? 'Back to administrator sign in' : 'Create the first administrator'}
            </button>
          )}
          {bootstrapInstructions[bootstrapStatus?.reason] && (
            <p className="mt-5 text-center text-xs leading-5 text-[#839087]">
              {bootstrapInstructions[bootstrapStatus.reason]}
            </p>
          )}
          {bootstrapStatus?.error && (
            <p className="mt-5 text-center text-xs text-red-700" role="status">
              Could not check first-admin setup status: {bootstrapStatus.error}
            </p>
          )}
        </div>
      </section>
      <section className="relative hidden min-h-screen overflow-hidden bg-[#163d35] lg:block">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_72%_28%,rgba(173,211,183,0.2),transparent_35%),linear-gradient(140deg,#163d35,#2d6753)]" />
        <div className="absolute inset-x-12 bottom-14 rounded-3xl border border-white/15 bg-white/10 p-8 text-white backdrop-blur-sm">
          <p className="text-xs font-extrabold uppercase tracking-[1.5px] text-[#c5dfce]">Platform operations</p>
          <h2 className="mt-3 text-3xl font-extrabold leading-tight">A trusted place to find a student home.</h2>
          <p className="mt-3 text-sm leading-6 text-white/75">Review every listing and help keep the StayMate community safe.</p>
        </div>
      </section>
    </main>
  )
}

function AdminOverview() {
  const overviewState = useAdminData('/admin/overview')
  const analyticsState = useAdminData('/admin/reports/analytics')
  const overview = overviewState.data || {}
  const analytics = analyticsState.data || {}
  const reservations = analytics.reservationStates || []
  const errors = [overviewState.error, analyticsState.error].filter(Boolean)

  return (
    <>
      <PageHeading
        eyebrow="Live platform data"
        title="Platform overview"
        description="Current account, listing, reservation, and pending-payment counts."
        actions={<Badge tone={errors.length ? 'gold' : 'green'}>{errors.length ? 'Some data unavailable' : 'Connected'}</Badge>}
      />
      {errors.length > 0 && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">{errors.join(' · ')}</p>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Registered students" value={overview.students ?? '—'} note="Active student accounts" icon="home" />
        <StatCard label="Active providers" value={overview.providers ?? '—'} note="Includes providers awaiting review" icon="check" />
        <StatCard label="Verified residences" value={overview.verifiedResidences ?? '—'} note={`${overview.listingsAwaitingReview ?? '—'} listings awaiting review`} icon="home" />
        <StatCard label="Reservations" value={overview.reservations ?? '—'} note={`${overview.paymentsAwaitingVerification ?? '—'} payments awaiting verification`} icon="calendar" />
      </div>
      <div className="mt-6 grid items-start gap-5 xl:grid-cols-[1.2fr_.8fr]">
        <Panel>
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-[#20493f]">Reservation states</h2>
              <p className="mt-1 text-xs text-[#849188]">Counts from the current reservation ledger</p>
            </div>
          </div>
          <div className="grid gap-4">
            {reservations.map(({ _id, count }) => (
              <div key={_id}>
                <div className="mb-2 flex justify-between text-xs"><span className="capitalize text-[#52675c]">{_id}</span><strong className="text-[#315c4d]">{count}</strong></div>
                <div className="h-2 overflow-hidden rounded-full bg-[#eaf0eb]"><div className="h-full rounded-full bg-[#4d8c70]" style={{ width: `${Math.min(100, count / Math.max(overview.reservations || 1, 1) * 100)}%` }} /></div>
              </div>
            ))}
            {!reservations.length && <p className="text-sm text-[#849188]">{analyticsState.loading ? 'Loading analytics…' : 'No reservation data to report.'}</p>}
          </div>
        </Panel>
        <Panel>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-[#20493f]">Operational queues</h2>
              <p className="mt-1 text-xs text-[#849188]">Items requiring administrator review</p>
            </div>
          </div>
          <div className="grid gap-4 text-sm">
            <Link to="/admin/listings" className="flex justify-between gap-3 text-[#3d574b]">Listings awaiting review <strong>{overview.listingsAwaitingReview ?? '—'}</strong></Link>
            <Link to="/admin/users" className="flex justify-between gap-3 text-[#3d574b]">Provider verifications <strong>{overview.providers ?? '—'}</strong></Link>
            <Link to="/admin/reservations" className="flex justify-between gap-3 text-[#3d574b]">Payments awaiting verification <strong>{overview.paymentsAwaitingVerification ?? '—'}</strong></Link>
          </div>
        </Panel>
      </div>
    </>
  )
}

function AdminUsers() {
  const [query, setQuery] = useState('')
  const [refresh, setRefresh] = useState(0)
  const [actionError, setActionError] = useState('')
  const usersState = useAdminData(`/admin/users?limit=100&q=${encodeURIComponent(query)}`, refresh)
  const accounts = usersState.data?.items || []
  const rows = accounts.map((account) => ({
    id: account._id,
    name: account.name,
    email: account.email,
    role: account.role === 'User' ? 'Student' : account.role,
    joined: dateLabel(account.createdAt),
    status: account.status,
    providerStatus: account.providerVerificationStatus || (account.role === 'Provider' ? 'legacy-approved' : ''),
  }))

  const setStatus = async (id, status) => {
    setActionError('')
    try {
      await apiRequest(`/admin/users/${id}/status`, { method: 'PATCH', body: { status } })
      setRefresh((value) => value + 1)
    } catch (error) { setActionError(error.message) }
  }
  const reviewProvider = async (id, decision) => {
    setActionError('')
    try {
      await apiRequest(`/admin/users/${id}/provider-review`, { method: 'PATCH', body: { decision } })
      setRefresh((value) => value + 1)
    } catch (error) { setActionError(error.message) }
  }

  return (
    <>
      <PageHeading
        eyebrow="Community management"
        title="Students and providers"
        description="Review member accounts, verification, and account status."
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Total members" value={accounts.length} note="Matching the current search" icon="home" />
        <StatCard label="Pending provider verification" value={accounts.filter((account) => account.role === 'Provider' && account.providerVerificationStatus === 'pending').length} note="Review before workspace access" icon="calendar" />
        <StatCard label="Suspended accounts" value={accounts.filter((account) => account.status === 'suspended').length} note="Current search results" icon="check" />
      </div>
      {(usersState.error || actionError) && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">{actionError || usersState.error}</p>}
      <Panel className="mt-6">
        <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-extrabold text-[#20493f]">Member directory</h2>
            <p className="mt-1 text-xs text-[#849188]">Search and review platform accounts</p>
          </div>
          <Field
            className="sm:w-72"
            aria-label="Search members"
            placeholder="Search name, email or role"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <DataTable
          emptyMessage={usersState.loading ? 'Loading member accounts…' : 'No member accounts match your search.'}
          columns={[
            { key: 'id', label: 'Account ID' },
            { key: 'name', label: 'Member' },
            { key: 'email', label: 'Email' },
            { key: 'role', label: 'Role', render: (row) => <Badge tone={row.role === 'Provider' ? 'blue' : 'gray'}>{row.role}</Badge> },
            { key: 'joined', label: 'Joined' },
            { key: 'providerStatus', label: 'Verification', render: (row) => row.role === 'Provider' ? <Badge tone={row.providerStatus === 'approved' || row.providerStatus === 'legacy-approved' ? 'green' : row.providerStatus === 'rejected' ? 'red' : 'gold'}>{row.providerStatus}</Badge> : '—' },
            { key: 'status', label: 'Status', render: (row) => <Badge tone={row.status === 'active' ? 'green' : 'gold'}>{row.status}</Badge> },
            { key: 'actions', label: 'Action', render: (row) => <span className="flex flex-wrap gap-2">{row.status === 'active' ? <button className="font-bold text-red-700" onClick={() => setStatus(row.id, 'suspended')} type="button">Suspend</button> : <button className="font-bold text-[#34725c]" onClick={() => setStatus(row.id, 'active')} type="button">Restore</button>}{row.role === 'Provider' && ['pending', 'rejected'].includes(row.providerStatus) && <button className="font-bold text-[#28634f]" onClick={() => reviewProvider(row.id, 'approved')} type="button">Approve provider</button>}{row.role === 'Provider' && row.providerStatus === 'pending' && <button className="font-bold text-red-700" onClick={() => reviewProvider(row.id, 'rejected')} type="button">Reject</button>}</span> },
          ]}
          rows={rows}
        />
      </Panel>
    </>
  )
}

function AdminListings() {
  const [refresh, setRefresh] = useState(0)
  const [filter, setFilter] = useState('pending')
  const [actionError, setActionError] = useState('')
  const listingsState = useAdminData(`/admin/listings?limit=100${filter === 'all' ? '' : `&status=${filter}`}`, refresh)
  const listings = listingsState.data?.items || []

  const updateStatus = async (id, decision) => {
    setActionError('')
    try {
      await apiRequest(`/admin/listings/${id}/review`, { method: 'PATCH', body: { decision } })
      setRefresh((value) => value + 1)
    } catch (error) { setActionError(error.message) }
  }

  return (
    <>
      <PageHeading
        eyebrow="Quality and safety"
        title="Listing review and approval"
        description="Check residence details and verification documents before publishing a listing."
      />
      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <StatCard label="Waiting for review" value={listings.filter((item) => item.status === 'pending').length} note="Pending listing decisions" icon="calendar" />
        <StatCard label="Approved residences" value={listings.filter((item) => item.status === 'approved').length} note="Matching the selected filter" icon="check" />
        <StatCard label="Rejected listings" value={listings.filter((item) => item.status === 'rejected').length} note="Matching the selected filter" icon="home" />
      </div>
      {(listingsState.error || actionError) && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">{actionError || listingsState.error}</p>}
      <Panel>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-[#20493f]">Residence submissions</h2>
            <p className="mt-1 text-xs text-[#849188]">Review property information and uploaded documents.</p>
          </div>
          <Field as="select" aria-label="Filter listings" className="sm:w-48" value={filter} onChange={(event) => setFilter(event.target.value)}>
            <option value="pending">Awaiting review</option><option value="all">All listings</option><option value="approved">Approved</option><option value="rejected">Rejected</option>
          </Field>
        </div>
        <div className="grid gap-4">
          {listings.length ? listings.map((item) => (
            <article className="grid gap-4 rounded-xl border border-[#e6ece7] p-4 sm:grid-cols-[170px_minmax(0,1fr)_auto] sm:items-center" key={item._id}>
              {item.images?.[0]
                ? <img className="h-28 w-full rounded-lg object-cover sm:h-24" src={apiAssetUrl(item.images[0])} alt={`${item.name} residence`} />
                : <div className="grid h-28 place-items-center rounded-lg bg-[#edf3ee] text-xs text-[#718079] sm:h-24">No image</div>}
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-extrabold text-[#345247]">{item.name}</h3>
                  <Badge tone={item.status === 'approved' ? 'green' : item.status === 'rejected' ? 'red' : item.status === 'pending' ? 'gold' : 'blue'}>{item.status}</Badge>
                </div>
                <p className="mt-2 text-xs text-[#718079]">{[item.address?.area, item.address?.city].filter(Boolean).join(', ')} · Submitted {dateLabel(item.createdAt)}</p>
                <p className="mt-1 text-xs text-[#849188]">Provider: {item.provider?.name || 'Unknown'} · From LKR {Number(item.priceFrom).toLocaleString('en-LK')} / month</p>
                <p className="mt-2 line-clamp-2 text-xs leading-5 text-[#718079]">{item.description}</p>
                {item.amenities?.length > 0 && <p className="mt-1 text-[11px] text-[#849188]">Amenities: {item.amenities.join(', ')}</p>}
                {item.reviewNote && <p className="mt-2 text-xs text-[#9b4a4a]">{item.reviewNote}</p>}
                <div className="mt-3 flex gap-4 text-[11px] font-bold text-[#34725c]">
                  <Link to={`/hostels/${item.slug}`} target="_blank" rel="noreferrer">View public listing</Link>
                </div>
              </div>
              <div className="flex gap-2 sm:flex-col">
                {item.status === 'pending' ? (
                  <>
                    <button className="rounded-lg bg-[#e6f2eb] px-3 py-2 text-xs font-bold text-[#28634f]" onClick={() => updateStatus(item._id, 'approved')} type="button">Approve</button>
                    <button className="rounded-lg border border-[#eadede] px-3 py-2 text-xs font-bold text-[#9b4a4a]" onClick={() => updateStatus(item._id, 'rejected')} type="button">Reject</button>
                  </>
                ) : <span className="text-xs text-[#7b8981]">Reviewed</span>}
              </div>
            </article>
          )) : (
            <p className="py-8 text-center text-sm text-[#849188]">{listingsState.loading ? 'Loading listing queue…' : 'No listings match this filter.'}</p>
          )}
        </div>
      </Panel>
    </>
  )
}

function AdminReservations() {
  const reservationsState = useAdminData('/admin/reservations?limit=100')
  const paymentsState = useAdminData('/admin/payments?limit=100')
  const reservations = reservationsState.data?.items || []
  const payments = paymentsState.data?.items || []
  const rows = reservations.map((item) => ({
    id: item._id,
    reference: item.reference,
    student: item.student?.name || 'Student',
    provider: item.provider?.name || 'Provider',
    residence: item.hostel?.name || 'Residence',
    date: dateLabel(item.moveInDate),
    amount: `Deposit ${money(item.depositAmount)} · ${item.paymentStatus}`,
    status: item.status,
  }))
  const paymentRows = payments.map((item) => ({
    id: item._id,
    reference: item.reference,
    payer: item.payer?.name || 'Student',
    purpose: item.purpose === 'monthly_rent' ? `Rent · ${item.billingPeriod}` : 'Reservation deposit',
    amount: money(item.amount),
    status: item.status,
  }))

  return (
    <>
      <PageHeading
        eyebrow="Platform operations"
        title="Reservations and payment management"
        description="Monitor persisted reservations and payment records. Pending payments cannot be marked paid without a trusted gateway."
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Reservations" value={reservations.length} note="Matching current page" icon="calendar" />
        <StatCard label="Awaiting host" value={reservations.filter((item) => item.status === 'pending').length} note="Pending provider decisions" icon="home" />
        <StatCard label="Payment records" value={payments.length} note="Pending is not paid" icon="wallet" />
        <StatCard label="Pending verification" value={payments.filter((item) => item.status === 'pending').length} note="Gateway setup required" icon="check" />
      </div>
      {(reservationsState.error || paymentsState.error) && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">{[reservationsState.error, paymentsState.error].filter(Boolean).join(' · ')}</p>}
      <Panel className="mt-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-[#20493f]">Reservations</h2>
            <p className="mt-1 text-xs text-[#849188]">Student, provider, residence, and payment state</p>
          </div>
        </div>
        <DataTable
          emptyMessage={reservationsState.loading ? 'Loading reservations…' : 'No reservations have been recorded.'}
          columns={[
            { key: 'reference', label: 'Reference' },
            { key: 'student', label: 'Student' },
            { key: 'provider', label: 'Provider' },
            { key: 'residence', label: 'Residence' },
            { key: 'date', label: 'Move-in' },
            { key: 'amount', label: 'Payment' },
            { key: 'status', label: 'Status', render: (row) => <Badge tone={row.status === 'confirmed' ? 'green' : row.status === 'pending' ? 'gold' : 'gray'}>{row.status}</Badge> },
          ]}
          rows={rows}
        />
      </Panel>
      <Panel className="mt-6">
        <h2 className="mb-4 text-base font-extrabold text-[#20493f]">Payment ledger</h2>
        <DataTable
          emptyMessage={paymentsState.loading ? 'Loading payment ledger…' : 'No payment records exist.'}
          columns={[
            { key: 'reference', label: 'Reference' },
            { key: 'payer', label: 'Payer' },
            { key: 'purpose', label: 'Purpose' },
            { key: 'amount', label: 'Amount' },
            { key: 'status', label: 'Status', render: (row) => <Badge tone={row.status === 'paid' ? 'green' : row.status === 'pending' ? 'gold' : 'gray'}>{row.status}</Badge> },
          ]}
          rows={paymentRows}
        />
      </Panel>
    </>
  )
}

function AdminReports() {
  const [filter, setFilter] = useState('open')
  const [refresh, setRefresh] = useState(0)
  const [actionError, setActionError] = useState('')
  const analyticsState = useAdminData('/admin/reports/analytics')
  const overviewState = useAdminData('/admin/overview')
  const reportsState = useAdminData(`/admin/reports?limit=100&status=${filter}`, refresh)
  const analytics = analyticsState.data || {}
  const reports = reportsState.data?.items || []
  const reservationStates = analytics.reservationStates || []
  const paymentTotals = analytics.paymentTotals || []
  const paidTotal = paymentTotals.find((item) => item._id === 'paid')?.amount || 0

  const handleReport = async (id) => {
    setActionError('')
    try {
      await apiRequest(`/admin/reports/${id}/handle`, {
        method: 'PATCH',
        body: { resolutionNote: 'Reviewed by an administrator.' },
      })
      setRefresh((value) => value + 1)
    } catch (error) { setActionError(error.message) }
  }

  return (
    <>
      <PageHeading
        eyebrow="Live platform insights"
        title="Reports and analytics"
        description="Current persisted reservation, payment, and area aggregates, plus user-submitted reports."
      />
      {(analyticsState.error || overviewState.error || reportsState.error || actionError) && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">{actionError || [analyticsState.error, overviewState.error, reportsState.error].filter(Boolean).join(' · ')}</p>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Verified payment volume" value={`LKR ${Number(paidTotal).toLocaleString('en-LK')}`} note="Paid ledger records only" icon="wallet" />
        <StatCard label="Completed reservations" value={reservationStates.find((item) => item._id === 'completed')?.count || 0} note="Current reservation ledger" icon="check" />
        <StatCard label="Student accounts" value={overviewState.data?.students ?? '—'} note="Active student accounts" icon="home" />
        <StatCard label="Payment records" value={paymentTotals.reduce((sum, item) => sum + item.count, 0)} note="All ledger statuses" icon="calendar" />
      </div>
      <div className="mt-6 grid items-start gap-5 xl:grid-cols-[1.1fr_.9fr]">
        <Panel>
          <div className="mb-5">
            <h2 className="text-base font-extrabold text-[#20493f]">Approved residences by area</h2>
            <p className="mt-1 text-xs text-[#849188]">Current listing distribution, not demand</p>
          </div>
          <div className="grid gap-5">
            {(analytics.topAreas || []).map(({ _id, residences }) => (
              <div key={_id || 'unspecified'}>
                <div className="mb-2 flex items-center justify-between gap-3 text-xs">
                  <span className="font-bold text-[#52675c]">{_id || 'Area not specified'}</span>
                  <span className="text-[#829087]">{residences} residences</span>
                </div>
                <div className="h-2.5 rounded-full bg-[#edf2ed]">
                  <div className="h-2.5 rounded-full bg-[#4d8c70]" style={{ width: `${Math.min(100, residences / Math.max(...(analytics.topAreas || []).map((area) => area.residences), 1) * 100)}%` }} />
                </div>
              </div>
            ))}
            {!analytics.topAreas?.length && <p className="text-sm text-[#849188]">{analyticsState.loading ? 'Loading area aggregates…' : 'No approved listings are available.'}</p>}
          </div>
        </Panel>
        <Panel>
          <h2 className="text-base font-extrabold text-[#20493f]">Reservation status</h2>
          <p className="mt-1 text-xs text-[#849188]">Current booking distribution</p>
          <div className="mt-6 grid gap-4">
            {reservationStates.map(({ _id, count }) => {
              const total = reservationStates.reduce((sum, item) => sum + item.count, 0) || 1
              const percent = Math.round(count / total * 100)
              const tone = _id === 'confirmed' || _id === 'completed' ? 'green' : _id === 'pending' ? 'gold' : _id === 'cancelled' ? 'red' : 'blue'
              return (
              <div className="flex items-center gap-3" key={_id}>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#edf2ed]">
                  <div className={`h-full rounded-full ${tone === 'green' ? 'bg-[#4d8c70]' : tone === 'gold' ? 'bg-[#d6a64f]' : tone === 'blue' ? 'bg-[#7096bc]' : 'bg-[#cc7676]'}`} style={{ width: `${percent}%` }} />
                </div>
                <span className="w-28 text-xs capitalize text-[#65766d]">{_id}</span>
                <strong className="w-9 text-right text-xs text-[#345247]">{percent}%</strong>
              </div>
            )})}
            {!reservationStates.length && <p className="text-sm text-[#849188]">{analyticsState.loading ? 'Loading reservation aggregates…' : 'No reservations are recorded.'}</p>}
          </div>
        </Panel>
      </div>
      <Panel className="mt-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="text-base font-extrabold text-[#20493f]">User reports</h2><p className="mt-1 text-xs text-[#849188]">Review reported residence information and safety concerns.</p></div>
          <Field as="select" aria-label="Filter reports" className="sm:w-40" value={filter} onChange={(event) => setFilter(event.target.value)}>
            <option value="open">Open</option><option value="handled">Handled</option><option value="all">All reports</option>
          </Field>
        </div>
        <DataTable
          emptyMessage={reportsState.loading ? 'Loading reports…' : 'No reports match this filter.'}
          columns={[
            { key: 'id', label: 'Report' },
            { key: 'residence', label: 'Residence' },
            { key: 'description', label: 'Report details' },
            { key: 'category', label: 'Category' },
            { key: 'reporter', label: 'Reported by' },
            { key: 'status', label: 'Status', render: (row) => <Badge tone={row.status === 'open' ? 'gold' : 'green'}>{row.status}</Badge> },
            { key: 'action', label: 'Action', render: (row) => row.status === 'open' ? <button className="font-bold text-[#34725c]" type="button" onClick={() => handleReport(row.id)}>Mark handled</button> : row.note || '—' },
          ]}
          rows={reports.map((report) => ({
            id: report._id,
            residence: report.target?.name || 'Residence removed',
            description: report.description,
            category: report.category,
            reporter: report.reportedBy?.name || 'Member',
            status: report.status,
            note: report.resolutionNote,
          }))}
        />
      </Panel>
    </>
  )
}

export function AdminWorkspace({ section }) {
  const pages = {
    overview: ['Platform overview', <AdminOverview key="overview" />],
    users: ['Students and providers management', <AdminUsers key="users" />],
    listings: ['Listing review and approval', <AdminListings key="listings" />],
    reservations: ['Reservations and payment management', <AdminReservations key="reservations" />],
    reports: ['Reports and analytics', <AdminReports key="reports" />],
  }
  const [title, content] = pages[section] || pages.overview

  return (
    <PortalLayout role="admin" title={title} navItems={adminNav}>
      {content}
    </PortalLayout>
  )
}
