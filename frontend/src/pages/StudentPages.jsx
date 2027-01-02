import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { apiAssetUrl, apiRequest } from '../api'
import { useAuth } from '../auth/useAuth'
import { Icon } from '../components/Icon'
import {
  Badge,
  DataTable,
  Field,
  PageHeading,
  Panel,
  PrimaryButton,
  PrimaryLink,
  StatCard,
} from '../components/PortalUi'

const wrap = 'mx-auto w-[calc(100%-32px)] max-w-[1180px] py-8 sm:w-[calc(100%-72px)] sm:py-12'
const money = (value) => `LKR ${Number(value || 0).toLocaleString('en-LK')}`
const dateLabel = (value) => value
  ? new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
  : 'Not set'
const locationLabel = (address = {}) =>
  [address.area, address.city, address.district].filter(Boolean).join(', ')

function useHostel(slug) {
  const [result, setResult] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    apiRequest(`/hostels/${encodeURIComponent(slug)}`, { signal: controller.signal })
      .then(async ({ hostel: foundHostel }) => {
        const { rooms: availableRooms } = await apiRequest(
          `/rooms/hostel/${foundHostel._id}`,
          { signal: controller.signal }
        )
        if (active) setResult({ slug, hostel: foundHostel, rooms: availableRooms, error: '' })
      })
      .catch((requestError) => {
        if (!active || controller.signal.aborted) return
        setResult({ slug, hostel: null, rooms: [], error: requestError.message })
      })
    return () => {
      active = false
      controller.abort()
    }
  }, [slug])

  const current = result?.slug === slug ? result : null
  return {
    hostel: current?.hostel || null,
    rooms: current?.rooms || [],
    loading: !current,
    error: current?.error || '',
  }
}

function StateMessage({ loading, error, empty }) {
  if (loading) return <p className="py-8 text-sm text-[#718079]" role="status">Loading residence details…</p>
  if (error) return <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700" role="alert">{error}</p>
  if (empty) return <p className="py-8 text-sm text-[#718079]">{empty}</p>
  return null
}

function ResidenceImage({ images = [], name, className = '' }) {
  const image = images[0]
  return image
    ? <img className={className} src={apiAssetUrl(image)} alt={`${name} residence`} />
    : <div className={`${className} grid place-items-center bg-gradient-to-br from-[#dbe9df] to-[#b8cdbf] text-sm font-bold text-[#3d6857]`}>Image not available</div>
}

export function HostelDetailsPage() {
  const { slug } = useParams()
  const { hostel, rooms, loading, error } = useHostel(slug)
  const { user } = useAuth()
  const [reportError, setReportError] = useState('')
  const [reportMessage, setReportMessage] = useState('')
  const [reporting, setReporting] = useState(false)

  const submitReport = async (event) => {
    event.preventDefault()
    const formElement = event.currentTarget
    setReporting(true)
    setReportError('')
    setReportMessage('')
    const form = new FormData(formElement)
    try {
      await apiRequest('/reports', {
        method: 'POST',
        body: {
          hostelId: hostel._id,
          category: form.get('category'),
          description: form.get('description'),
        },
      })
      setReportMessage('Your report has been sent to the StayMate team.')
      formElement.reset()
    } catch (requestError) {
      setReportError(requestError.message)
    } finally {
      setReporting(false)
    }
  }

  if (loading || error || !hostel) {
    return <main className={wrap}><StateMessage loading={loading} error={error} /></main>
  }
  const place = locationLabel(hostel.address)

  return (
    <main className={wrap}>
      <nav className="mb-6 flex gap-2 text-xs text-[#87948c]" aria-label="Breadcrumb">
        <Link to="/">Home</Link><span>/</span><Link to="/search">Search results</Link><span>/</span>
        <span className="text-[#4d675c]">{hostel.name}</span>
      </nav>
      <div className="grid gap-7 lg:grid-cols-[minmax(0,1.55fr)_minmax(300px,.8fr)]">
        <div className="min-w-0">
          <div className="relative h-[260px] overflow-hidden rounded-[24px] bg-[#dfe8e1] sm:h-[430px]">
            <ResidenceImage images={hostel.images} name={hostel.name} className="h-full w-full object-cover" />
            <span className="absolute left-4 top-4"><Badge>StayMate verified</Badge></span>
          </div>
          <div className="mt-6">
            <div className="flex flex-wrap items-center gap-2">
              <Badge>{hostel.residenceType}</Badge>
              <span className="text-xs text-[#77857d]">{place}</span>
            </div>
            <h1 className="mt-3 text-[28px] font-extrabold tracking-[-1.2px] text-[#17483e] sm:text-[36px]">{hostel.name}</h1>
            <p className="mt-2 text-sm text-[#748279]">
              <span className="font-bold text-[#a87c36]">
                {Number(hostel.rating) > 0 ? `★ ${hostel.rating}` : 'New residence'}
              </span>
              {hostel.reviewCount > 0 && ` · ${hostel.reviewCount} reviews`}
              {hostel.address?.university && ` · Near ${hostel.address.university}`}
            </p>
            <p className="mt-5 max-w-3xl whitespace-pre-line text-sm leading-7 text-[#65766d]">{hostel.description}</p>
          </div>
          <Panel className="mt-6">
            <h2 className="text-lg font-extrabold text-[#1d493f]">What this place offers</h2>
            {hostel.amenities?.length
              ? <div className="mt-5 grid grid-cols-2 gap-4 text-sm text-[#597067] sm:grid-cols-3">
                  {hostel.amenities.map((amenity) => (
                    <span className="flex items-center gap-2" key={amenity}><Icon name="check" size={16} />{amenity}</span>
                  ))}
                </div>
              : <p className="mt-3 text-sm text-[#718079]">No amenities have been listed yet.</p>}
          </Panel>
          <Panel className="mt-5">
            <h2 className="text-lg font-extrabold text-[#1d493f]">Report a concern</h2>
            <p className="mt-2 text-xs leading-5 text-[#718079]">Tell our team about inaccurate information, safety, or suspected fraud.</p>
            {user && ['User', 'Provider'].includes(user.role) ? (
              <form className="mt-4 grid gap-3" onSubmit={submitReport}>
                <Field as="select" name="category" label="Concern type" defaultValue="inaccurate_listing">
                  <option value="inaccurate_listing">Inaccurate listing</option>
                  <option value="safety_concern">Safety concern</option>
                  <option value="fraud">Suspected fraud</option>
                  <option value="other">Other</option>
                </Field>
                <Field as="textarea" name="description" label="Details" inputClassName="min-h-24 py-3" minLength={10} maxLength={2000} required />
                {reportError && <p className="text-sm text-red-700" role="alert">{reportError}</p>}
                {reportMessage && <p className="text-sm text-[#28634f]" role="status">{reportMessage}</p>}
                <PrimaryButton type="submit" disabled={reporting}>{reporting ? 'Sending…' : 'Submit report'}</PrimaryButton>
              </form>
            ) : <p className="mt-3 text-xs text-[#718079]"><Link className="font-bold text-[#34725c]" to="/student/signin">Sign in</Link> to submit a report.</p>}
          </Panel>
        </div>
        <aside>
          <Panel className="sticky top-24">
            <p className="text-xs font-bold uppercase tracking-[1px] text-[#7b8b82]">Rooms from</p>
            <p className="mt-2 text-[26px] font-extrabold text-[#17483e]">
              {money(hostel.priceFrom)}<span className="ml-1 text-sm font-medium text-[#829087]">/ month</span>
            </p>
            <div className="my-5 border-t border-[#e9efea]" />
            <h2 className="text-sm font-extrabold text-[#284b40]">Available rooms</h2>
            <StateMessage loading={false} error="" empty={!rooms.length ? 'No rooms with available beds are listed right now.' : ''} />
            <div className="mt-3 grid gap-3">
              {rooms.map((room) => (
                <div className="rounded-xl border border-[#e4ebe5] p-3" key={room._id}>
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-sm text-[#344f44]">{room.name} · {room.roomType}</strong>
                    <strong className="whitespace-nowrap text-xs text-[#1b5948]">{money(room.pricePerMonth)}</strong>
                  </div>
                  <p className="mt-1 text-[11px] text-[#839087]">
                    {room.availableBeds} available of {room.capacity} · {room.bathroom || 'Shared'} bathroom
                  </p>
                  <PrimaryLink className="mt-3 w-full" to={`/reservation/${hostel.slug}?roomId=${room._id}`}>
                    Reserve this room
                  </PrimaryLink>
                </div>
              ))}
            </div>
            <p className="mt-3 text-center text-[11px] text-[#88958d]">Payment is not processed until a trusted gateway is configured.</p>
          </Panel>
        </aside>
      </div>
    </main>
  )
}

export function ReservationPage() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { user } = useAuth()
  const { hostel, rooms, loading, error } = useHostel(slug)
  const [selectedRoomId, setSelectedRoomId] = useState(searchParams.get('roomId') || '')
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const selectedRoom = rooms.find((room) => room._id === selectedRoomId) || rooms[0]

  const submit = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setSubmitError('')
    const form = new FormData(event.currentTarget)
    try {
      const { reservation } = await apiRequest('/reservations', {
        method: 'POST',
        body: {
          roomId: selectedRoom?._id,
          moveInDate: form.get('moveInDate'),
          durationMonths: Number(form.get('durationMonths')),
          guest: {
            name: form.get('name'),
            email: form.get('email'),
            phone: form.get('phone'),
            studentId: form.get('studentId'),
            university: form.get('university'),
          },
        },
      })
      navigate(`/checkout/${reservation._id}`)
    } catch (requestError) {
      setSubmitError(requestError.message)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading || error || !hostel) {
    return <main className={wrap}><StateMessage loading={loading} error={error} /></main>
  }

  return (
    <main className="mx-auto w-[calc(100%-32px)] max-w-[1100px] py-8 sm:w-[calc(100%-72px)] sm:py-12">
      <PageHeading eyebrow="Your next chapter" title="Request a reservation" description="Choose an available room and share your contact details with the residence." />
      {!rooms.length && <StateMessage loading={false} error="" empty="There are no rooms with available beds to reserve." />}
      {!!rooms.length && (
        <form className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_350px]" onSubmit={submit}>
          <Panel>
            <h2 className="text-lg font-extrabold text-[#20493f]">Room and stay details</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field as="select" label="Available room" value={selectedRoom?._id || ''} onChange={(event) => setSelectedRoomId(event.target.value)} required>
                {rooms.map((room) => <option value={room._id} key={room._id}>{room.name} · {room.roomType} · {money(room.pricePerMonth)}/mo</option>)}
              </Field>
              <Field label="Move-in date" name="moveInDate" type="date" min={new Date().toISOString().slice(0, 10)} required />
              <Field as="select" label="Planned stay" name="durationMonths" defaultValue="6">
                {[3, 6, 9, 12].map((months) => <option key={months} value={months}>{months} months</option>)}
              </Field>
              <Field label="University" name="university" defaultValue={user?.university || hostel.address?.university || ''} required />
            </div>
            <div className="my-6 border-t border-[#e9efea]" />
            <h2 className="text-lg font-extrabold text-[#20493f]">Your details</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field label="Full name" name="name" defaultValue={user?.name || ''} autoComplete="name" minLength={2} required />
              <Field label="Email address" name="email" type="email" defaultValue={user?.email || ''} autoComplete="email" required />
              <Field label="Phone number" name="phone" type="tel" defaultValue={user?.phone || ''} autoComplete="tel" required />
              <Field label="Student ID" name="studentId" defaultValue={user?.studentId || ''} />
            </div>
            {submitError && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">{submitError}</p>}
            <PrimaryButton className="mt-6 w-full sm:w-auto" type="submit" disabled={submitting || !selectedRoom}>
              {submitting ? 'Submitting request…' : 'Continue'}
            </PrimaryButton>
          </Panel>
          <Panel>
            <h2 className="text-lg font-extrabold text-[#20493f]">Reservation summary</h2>
            <ResidenceImage images={hostel.images} name={hostel.name} className="mt-4 h-36 w-full rounded-xl object-cover" />
            <strong className="mt-3 block text-sm text-[#315145]">{hostel.name}</strong>
            <p className="mt-1 text-xs text-[#839087]">{locationLabel(hostel.address)}</p>
            <div className="my-5 border-t border-[#e9efea]" />
            <p className="text-xs text-[#7c8981]">{selectedRoom?.name || selectedRoom?.roomType || 'Select a room'}</p>
            <p className="mt-1 text-sm font-bold text-[#385449]">{money(selectedRoom?.pricePerMonth)} / month</p>
            <p className="mt-4 rounded-xl bg-[#f2f7f2] p-3 text-[11px] leading-5 text-[#718079]">
              Your request is subject to provider confirmation. A deposit record can only remain pending until trusted payment verification is available.
            </p>
          </Panel>
        </form>
      )}
    </main>
  )
}

export function CheckoutPage() {
  const { reservationId } = useParams()
  const navigate = useNavigate()
  const [reservation, setReservation] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [submitError, setSubmitError] = useState('')
  const [method, setMethod] = useState('bank_transfer')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let active = true
    apiRequest(`/reservations/${encodeURIComponent(reservationId)}`)
      .then(({ reservation: item }) => { if (active) setReservation(item) })
      .catch((requestError) => { if (active) setError(requestError.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [reservationId])

  const submit = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setSubmitError('')
    try {
      await apiRequest('/payments', {
        method: 'POST',
        body: { reservationId, purpose: 'reservation_deposit', method },
      })
      navigate(`/booking-confirmed/${reservationId}`)
    } catch (requestError) {
      setSubmitError(requestError.message)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading || error || !reservation) {
    return <main className={wrap}><StateMessage loading={loading} error={error} /></main>
  }

  return (
    <main className="mx-auto w-[calc(100%-32px)] max-w-[1060px] py-8 sm:w-[calc(100%-72px)] sm:py-12">
      <PageHeading eyebrow="Payment request" title="Review your reservation" description="This creates a pending payment record only. No card is charged and payment cannot be verified yet." />
      <form className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_350px]" onSubmit={submit}>
        <Panel>
          <h2 className="text-lg font-extrabold text-[#20493f]">Payment method preference</h2>
          <Field as="select" className="mt-5" label="Preferred method" value={method} onChange={(event) => setMethod(event.target.value)}>
            <option value="bank_transfer">Bank transfer</option>
            <option value="card">Card (gateway unavailable)</option>
            <option value="cash">Cash</option>
          </Field>
          <p className="mt-4 rounded-xl bg-[#fbf2df] p-4 text-sm leading-6 text-[#765b2e]">
            A trusted payment gateway is not configured. This request stays pending; do not enter card details or treat this as a completed payment.
          </p>
          {submitError && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">{submitError}</p>}
          <PrimaryButton className="mt-6 w-full" type="submit" disabled={submitting || reservation.paymentStatus === 'paid'}>
            {submitting ? 'Creating pending record…' : `Create pending deposit record · ${money(reservation.depositAmount)}`}
          </PrimaryButton>
        </Panel>
        <Panel>
          <h2 className="text-lg font-extrabold text-[#20493f]">Reservation summary</h2>
          <p className="mt-4 text-sm font-bold text-[#365348]">{reservation.hostel?.name || 'Residence'}</p>
          <p className="mt-1 text-xs text-[#829087]">{reservation.room?.name} · {reservation.room?.roomType}</p>
          <p className="mt-1 text-xs text-[#829087]">Move-in {dateLabel(reservation.moveInDate)}</p>
          <div className="my-5 border-t border-[#e9efea]" />
          <div className="flex justify-between gap-2 text-sm">
            <span className="text-[#7c8981]">Requested deposit</span>
            <strong className="text-[#385449]">{money(reservation.depositAmount)}</strong>
          </div>
          <p className="mt-4 text-[11px] leading-5 text-[#849188]">Monthly rent: {money(reservation.monthlyRent)}. The provider must confirm the reservation.</p>
        </Panel>
      </form>
    </main>
  )
}

export function BookingConfirmationPage() {
  const { reservationId } = useParams()
  const [reservation, setReservation] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    apiRequest(`/reservations/${encodeURIComponent(reservationId)}`)
      .then(({ reservation: item }) => { if (active) setReservation(item) })
      .catch((requestError) => { if (active) setError(requestError.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [reservationId])

  if (loading || error || !reservation) {
    return <main className={wrap}><StateMessage loading={loading} error={error} /></main>
  }
  const paymentPending = reservation.paymentStatus === 'pending'

  return (
    <main className="mx-auto w-[calc(100%-32px)] max-w-[900px] py-10 sm:w-[calc(100%-72px)] sm:py-16">
      <Panel className="overflow-hidden p-0">
        <div className="bg-[#17483e] px-6 py-10 text-center text-white sm:px-12 sm:py-14">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-white/15"><Icon name="check" size={32} /></span>
          <p className="mt-5 text-xs font-extrabold uppercase tracking-[1.4px] text-[#b9d5c6]">Reservation request received</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-[-1px] sm:text-4xl">Your request is pending.</h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-[#d8e8de]">
            {paymentPending
              ? 'The deposit has not been verified or charged. The residence must confirm your reservation.'
              : 'The residence will review your request. No payment has been processed.'}
          </p>
        </div>
        <div className="p-6 sm:p-10">
          <div className="grid gap-5 sm:grid-cols-3">
            {[
              ['Reference', reservation.reference],
              ['Residence', reservation.hostel?.name || 'Residence'],
              ['Room', reservation.room?.name || reservation.room?.roomType || 'Room'],
            ].map(([label, value]) => (
              <div key={label}><p className="text-[10px] font-extrabold uppercase tracking-[1px] text-[#87948c]">{label}</p><p className="mt-2 text-sm font-bold text-[#345247]">{value}</p></div>
            ))}
          </div>
          <div className="my-7 border-t border-[#e8eee9]" />
          <div className="flex flex-wrap gap-3">
            <PrimaryLink to="/student/bookings">Track my booking</PrimaryLink>
            <Link className="inline-flex min-h-11 items-center rounded-xl border border-[#dce6df] px-4 text-sm font-bold text-[#3b5a4d]" to="/search">Keep exploring</Link>
          </div>
        </div>
      </Panel>
    </main>
  )
}

export function StudentBookingsPage() {
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    let active = true
    apiRequest('/reservations?limit=100')
      .then(({ items }) => { if (active) setBookings(items) })
      .catch((requestError) => { if (active) setError(requestError.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [refresh])

  const cancelBooking = async (id) => {
    setActionError('')
    try {
      await apiRequest(`/reservations/${id}/status`, { method: 'PATCH', body: { action: 'cancel' } })
      setRefresh((current) => current + 1)
    } catch (requestError) {
      setActionError(requestError.message)
    }
  }
  const rows = bookings.map((booking) => ({
    id: booking._id,
    reference: booking.reference,
    hostel: booking.hostel?.name || 'Residence',
    room: booking.room?.roomType || booking.room?.name || 'Room',
    moveIn: dateLabel(booking.moveInDate),
    status: booking.status,
    price: booking.monthlyRent,
  }))

  return (
    <main className={wrap}>
      <PageHeading eyebrow="Your student account" title="My bookings" description="Track reservation requests, provider decisions, and your upcoming stay." actions={<PrimaryLink to="/search">Find a place</PrimaryLink>} />
      {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</p>}
      {actionError && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">{actionError}</p>}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Reservations" value={bookings.length} note="Your submitted requests" icon="home" />
        <StatCard label="Next move-in" value={dateLabel(bookings.find((item) => ['pending', 'confirmed'].includes(item.status))?.moveInDate)} note="Based on active requests" icon="calendar" />
        <StatCard label="Needs review" value={bookings.filter((item) => item.status === 'pending').length} note="Waiting for residence response" icon="check" />
      </div>
      <Panel className="mt-6">
        <h2 className="mb-4 text-lg font-extrabold text-[#20493f]">Reservation history</h2>
        {loading && <p className="py-4 text-sm text-[#718079]" role="status">Loading your reservations…</p>}
        {!loading && (
          <DataTable
            emptyMessage="You have not submitted any reservation requests."
            columns={[
              { key: 'reference', label: 'Reference' },
              { key: 'hostel', label: 'Residence' },
              { key: 'room', label: 'Room' },
              { key: 'moveIn', label: 'Move-in' },
              { key: 'status', label: 'Status', render: (row) => <Badge tone={row.status === 'confirmed' ? 'green' : row.status === 'pending' ? 'gold' : 'gray'}>{row.status}</Badge> },
              { key: 'price', label: 'Monthly rent', render: (row) => money(row.price) },
              { key: 'actions', label: 'Actions', render: (row) => ['pending', 'confirmed'].includes(row.status) ? <button className="text-xs font-bold text-red-700" type="button" onClick={() => cancelBooking(row.id)}>Cancel</button> : '—' },
            ]}
            rows={rows}
          />
        )}
      </Panel>
    </main>
  )
}

export function StudentPaymentsPage() {
  const [payments, setPayments] = useState([])
  const [reservations, setReservations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refresh, setRefresh] = useState(0)
  const [actionError, setActionError] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    let active = true
    Promise.all([
      apiRequest('/payments?limit=100'),
      apiRequest('/reservations?limit=100'),
    ])
      .then(([paymentResult, reservationResult]) => {
        if (!active) return
        setPayments(paymentResult.items)
        setReservations(reservationResult.items)
        setError('')
      })
      .catch((requestError) => { if (active) setError(requestError.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [refresh])

  const billingPeriod = new Date().toISOString().slice(0, 7)
  const periodStart = new Date(`${billingPeriod}-01T00:00:00.000Z`)
  const nextPeriodStart = new Date(periodStart)
  nextPeriodStart.setUTCMonth(nextPeriodStart.getUTCMonth() + 1)
  const monthlyEligible = reservations.filter((reservation) =>
    reservation.status === 'confirmed' &&
    reservation.paymentStatus === 'paid' &&
    new Date(reservation.moveInDate) < nextPeriodStart &&
    new Date(reservation.moveOutDate) > periodStart
  )

  const recordMonthlyRent = async (reservationId) => {
    setActionError('')
    setMessage('')
    try {
      await apiRequest('/payments', {
        method: 'POST',
        body: {
          reservationId,
          purpose: 'monthly_rent',
          method: 'bank_transfer',
          billingPeriod,
        },
      })
      setMessage('Monthly payment record created as pending. It has not been charged or verified.')
      setRefresh((value) => value + 1)
    } catch (requestError) {
      setActionError(requestError.message)
    }
  }

  const rows = payments.map((payment) => ({
    id: payment._id,
    reference: payment.reference,
    date: dateLabel(payment.createdAt),
    description: payment.purpose === 'monthly_rent'
      ? `Monthly rent · ${payment.billingPeriod}`
      : 'Reservation deposit',
    amount: money(payment.amount),
    status: payment.status,
  }))
  const pendingTotal = payments.filter((payment) => payment.status === 'pending').length

  return (
    <main className={wrap}>
      <PageHeading eyebrow="Your student account" title="Rent and payments" description="Review payment records and their current verification status." />
      {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</p>}
      {actionError && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">{actionError}</p>}
      {message && <p className="mb-4 rounded-lg bg-[#edf7ef] p-3 text-sm text-[#28634f]" role="status">{message}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard label="Payment records" value={payments.length} note="All records linked to your account" icon="home" />
        <StatCard label="Pending verification" value={pendingTotal} note="No pending record is treated as paid" icon="check" />
      </div>
      <Panel className="mt-6">
        <h2 className="text-lg font-extrabold text-[#20493f]">Monthly rent requests</h2>
        <p className="mt-1 text-xs leading-5 text-[#829087]">A confirmed reservation and verified deposit are required. New records remain pending until an approved gateway verifies payment.</p>
        {monthlyEligible.length
          ? <div className="mt-4 grid gap-3">
              {monthlyEligible.map((reservation) => (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e6ece7] p-4" key={reservation._id}>
                  <div>
                    <p className="text-sm font-bold text-[#385449]">{reservation.hostel?.name || 'Residence'}</p>
                    <p className="mt-1 text-xs text-[#829087]">{billingPeriod} · {money(reservation.monthlyRent)}</p>
                  </div>
                  <PrimaryButton type="button" onClick={() => recordMonthlyRent(reservation._id)}>Create pending rent record</PrimaryButton>
                </div>
              ))}
            </div>
          : <p className="mt-4 text-sm text-[#718079]">{loading ? 'Loading eligible reservations…' : 'No confirmed, deposit-verified reservation overlaps the current billing period.'}</p>}
      </Panel>
      <Panel className="mt-6">
        <div className="mb-4">
          <h2 className="text-lg font-extrabold text-[#20493f]">Payment history</h2>
          <p className="mt-1 text-xs text-[#829087]">Transactions remain pending until a trusted payment gateway confirms them.</p>
        </div>
        {loading && <p className="py-4 text-sm text-[#718079]" role="status">Loading payment history…</p>}
        {!loading && (
          <DataTable
            emptyMessage="No payment records have been created."
            columns={[
              { key: 'reference', label: 'Reference' },
              { key: 'date', label: 'Date' },
              { key: 'description', label: 'Description' },
              { key: 'amount', label: 'Amount' },
              { key: 'status', label: 'Status', render: (row) => <Badge tone={row.status === 'paid' ? 'green' : row.status === 'pending' ? 'gold' : 'gray'}>{row.status}</Badge> },
            ]}
            rows={rows}
          />
        )}
        <p className="mt-4 text-xs leading-5 text-[#849188]">Online payment confirmation is disabled until a trusted gateway is configured. Monthly rent requires a confirmed reservation and verified deposit.</p>
      </Panel>
    </main>
  )
}

export function StudentProfilePage() {
  const { user, refreshUser } = useAuth()
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const initials = user?.name?.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'ST'

  const submit = async (event) => {
    event.preventDefault()
    setSaving(true)
    setSaved(false)
    setError('')
    const form = new FormData(event.currentTarget)
    try {
      await apiRequest('/users/me', {
        method: 'PATCH',
        body: {
          name: form.get('name'),
          phone: form.get('phone'),
          university: form.get('university'),
          studentId: form.get('studentId'),
        },
      })
      await refreshUser()
      setSaved(true)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className={wrap}>
      <PageHeading eyebrow="Your student account" title="Profile management" description="Keep your contact and student details up to date for reservations." />
      <div className="grid items-start gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
        <Panel className="text-center">
          <span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-[#e4efe7] text-2xl font-extrabold text-[#2e6652]">{initials}</span>
          <h2 className="mt-4 text-lg font-extrabold text-[#20493f]">{user?.name}</h2>
          <p className="mt-1 text-xs text-[#849188]">{user?.email}</p>
          <Badge>Student account</Badge>
          <div className="mt-5 border-t border-[#e9efea] pt-4 text-left text-xs leading-6 text-[#718079]">
            <p>{user?.university || 'University not provided'}</p>
            <p>Student ID: {user?.studentId || 'Not provided'}</p>
          </div>
        </Panel>
        <Panel>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-extrabold text-[#20493f]">Personal information</h2>
            {saved && <Badge>Changes saved</Badge>}
          </div>
          <form className="mt-5 grid gap-4 sm:grid-cols-2" onSubmit={submit}>
            <Field label="Full name" name="name" defaultValue={user?.name || ''} required minLength={2} />
            <Field label="Email address" type="email" value={user?.email || ''} readOnly />
            <Field label="Phone number" name="phone" type="tel" defaultValue={user?.phone || ''} />
            <Field label="University" name="university" defaultValue={user?.university || ''} />
            <Field label="Student ID" name="studentId" defaultValue={user?.studentId || ''} />
            {error && <p className="text-sm text-red-700 sm:col-span-2" role="alert">{error}</p>}
            <PrimaryButton className="sm:col-span-2 sm:w-fit" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</PrimaryButton>
          </form>
        </Panel>
      </div>
    </main>
  )
}
