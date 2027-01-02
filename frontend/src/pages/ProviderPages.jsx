import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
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
  PrimaryLink,
  StatCard,
} from '../components/PortalUi'

const providerNav = [
  { label: 'Overview', to: '/provider/dashboard', icon: 'home' },
  { label: 'Hostel listings', to: '/provider/listings', icon: 'home' },
  { label: 'Rooms & pricing', to: '/provider/rooms', icon: 'calendar' },
  { label: 'Reservations', to: '/provider/reservations', icon: 'check' },
  { label: 'Payments', to: '/provider/payments', icon: 'wallet' },
  { label: 'Profile & settings', to: '/provider/settings', icon: 'home' },
]

const money = (value) => `LKR ${Number(value).toLocaleString('en-LK')}`
const dateLabel = (value) => value
  ? new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
  : 'Not set'
const addressLabel = (address = {}) => [address.area, address.city].filter(Boolean).join(', ')

function useApiData(path, refresh = 0) {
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

export function ProviderAuthPage({ mode }) {
  const navigate = useNavigate()
  const { signIn, signUp, signOut } = useAuth()
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const isSignup = mode === 'signup'

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    const form = Object.fromEntries(new FormData(event.currentTarget).entries())
    try {
      const user = isSignup
        ? await signUp({
          name: form.name,
          email: form.email,
          password: form.password,
        }, 'Provider')
        : await signIn({ email: form.email, password: form.password })
      if (user.role !== 'Provider') {
        await signOut()
        throw new Error('This account is not a provider account.')
      }
      navigate('/provider/dashboard', { replace: true })
    } catch (submitError) {
      setError(submitError.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="grid min-h-screen bg-white lg:grid-cols-2">
      <section className="flex items-center justify-center px-5 py-10 sm:px-12 lg:px-16">
        <div className="w-full max-w-[440px]">
          <Link className="inline-flex items-center gap-2 text-lg font-extrabold text-[#173f38]" to="/">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#153f38] text-white"><Icon name="home" size={18} /></span>
            StayMate
          </Link>
          <p className="mt-10 text-[11px] font-extrabold uppercase tracking-[1.3px] text-[#588575]">
            Provider workspace
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-[-1px] text-[#17483e]">
            {isSignup ? 'Create your provider account' : 'Welcome back'}
          </h1>
          <p className="mt-2 text-sm leading-6 text-[#78867e]">
            {isSignup
              ? 'Join trusted providers helping students find a place to call home.'
              : 'Sign in to manage your listings, rooms, and student reservations.'}
          </p>
          <form className="mt-7 grid gap-4" onSubmit={submit}>
            {isSignup && <Field name="name" label="Provider or business name" placeholder="Your name or business" required />}
            <Field name="email" label="Email address" type="email" placeholder="you@hostel.com" autoComplete="email" required />
            <Field name="password" label="Password" type="password" placeholder="At least 12 characters" autoComplete={isSignup ? 'new-password' : 'current-password'} minLength={isSignup ? 12 : undefined} required />
            {isSignup && (
              <label className="flex items-start gap-2 text-xs leading-5 text-[#718079]">
                <input className="mt-1 accent-[#17483e]" type="checkbox" required />
                I agree to the provider terms and verification process.
              </label>
            )}
            {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
            <PrimaryButton className="mt-1 w-full" type="submit" disabled={submitting}>
              {submitting ? 'Please wait…' : isSignup ? 'Create provider account' : 'Sign in'}
            </PrimaryButton>
          </form>
          <p className="mt-6 text-center text-xs text-[#839087]">
            {isSignup ? 'Already have a provider account?' : 'New to StayMate?'}{' '}
            <Link className="font-bold text-[#31735b]" to={isSignup ? '/provider/signin' : '/provider/signup'}>
              {isSignup ? 'Sign in' : 'Create an account'}
            </Link>
          </p>
          <p className="mt-8 text-center text-[10px] text-[#9aa59f]">
            New provider accounts need administrator verification before managing listings.
          </p>
        </div>
      </section>
      <section className="relative hidden min-h-screen overflow-hidden bg-[#17483e] lg:block">
        <img
          className="absolute inset-0 h-full w-full object-cover opacity-65"
          src="https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=85"
          alt=""
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#10372f]/90 via-[#10372f]/20 to-transparent" />
        <div className="absolute bottom-14 left-12 right-12 text-white">
          <p className="text-xs font-extrabold uppercase tracking-[1.5px] text-[#c5dfce]">A better stay starts here</p>
          <h2 className="mt-3 max-w-xl text-4xl font-extrabold leading-tight">
            The right students. The right place. A better way to host.
          </h2>
          <p className="mt-4 max-w-lg text-sm leading-6 text-white/80">
            Keep your listings, room availability, and reservations organized in one place.
          </p>
        </div>
      </section>
    </main>
  )
}

function ProviderOverview() {
  const listingsState = useApiData('/hostels/mine')
  const roomsState = useApiData('/rooms/mine')
  const reservationsState = useApiData('/reservations?limit=100')
  const listings = listingsState.data?.items || []
  const rooms = roomsState.data?.rooms || []
  const reservations = reservationsState.data?.items || []
  const activeRequests = reservations.filter((item) => item.status === 'pending')
  const occupied = rooms.reduce((sum, room) => sum + room.capacity - room.availableBeds, 0)
  const capacity = rooms.reduce((sum, room) => sum + room.capacity, 0)
  const rows = reservations.slice(0, 5).map((item) => ({
    id: item._id,
    student: item.guest?.name || 'Student',
    room: `${item.room?.roomType || 'Room'} · ${item.room?.name || ''}`,
    date: dateLabel(item.moveInDate),
    status: item.status,
  }))

  return (
    <>
      <PageHeading
        eyebrow="Provider workspace"
        title="Your residence overview"
        description="Current listing, room, and reservation information from your account."
        actions={<PrimaryLink to="/provider/listings/edit">+ Add a listing</PrimaryLink>}
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Your listings" value={listings.length} note="Across all review states" icon="home" />
        <StatCard label="Occupied beds" value={`${occupied} / ${capacity}`} note={capacity ? `${Math.round(occupied / capacity * 100)}% capacity` : 'No room capacity recorded'} icon="check" />
        <StatCard label="Pending reservations" value={activeRequests.length} note="Awaiting your decision" icon="calendar" />
        <StatCard label="Payments received" value="Not available" note="No verified payment gateway configured" icon="wallet" />
      </div>
      {(listingsState.error || roomsState.error || reservationsState.error) && (
        <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">
          {[listingsState.error, roomsState.error, reservationsState.error].filter(Boolean).join(' · ')}
        </p>
      )}
      <div className="mt-6 grid items-start gap-5 xl:grid-cols-[1.25fr_.75fr]">
        <Panel>
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-[#20493f]">Recent reservations</h2>
              <p className="mt-1 text-xs text-[#849188]">Requests that may need your attention</p>
            </div>
            <Link className="text-xs font-bold text-[#34725c]" to="/provider/reservations">View all</Link>
          </div>
          <DataTable
            emptyMessage={reservationsState.loading ? 'Loading reservations…' : 'No reservation requests yet.'}
            columns={[
              { key: 'student', label: 'Student' },
              { key: 'room', label: 'Room' },
              { key: 'date', label: 'Move-in' },
              { key: 'status', label: 'Status', render: (row) => <Badge tone={row.status === 'pending' ? 'gold' : 'green'}>{row.status}</Badge> },
            ]}
            rows={rows}
          />
        </Panel>
        <Panel>
          <h2 className="text-base font-extrabold text-[#20493f]">Listing performance</h2>
          <p className="mt-1 text-xs text-[#849188]">Bed capacity across your residences</p>
          <div className="mt-5 grid gap-4">
            {listings.map((listing) => {
              const ownRooms = rooms.filter((room) => (room.hostel?._id || room.hostel) === listing._id)
              const total = ownRooms.reduce((sum, room) => sum + room.capacity, 0)
              const filled = ownRooms.reduce((sum, room) => sum + room.capacity - room.availableBeds, 0)
              const value = total ? Math.round(filled / total * 100) : 0
              return <div key={listing._id}>
                <div className="mb-2 flex justify-between gap-3 text-xs">
                  <span className="font-semibold text-[#52675c]">{listing.name}</span>
                  <strong className="text-[#315c4d]">{value}%</strong>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[#eaf0eb]">
                  <div className="h-full rounded-full bg-[#4d8c70]" style={{ width: `${value}%` }} />
                </div>
              </div>
            })}
            {!listings.length && <p className="text-xs text-[#718079]">{listingsState.loading ? 'Loading listings…' : 'Create a listing to see occupancy.'}</p>}
          </div>
        </Panel>
      </div>
    </>
  )
}

function ProviderListings() {
  const [query, setQuery] = useState('')
  const listingsState = useApiData('/hostels/mine')
  const roomsState = useApiData('/rooms/mine')
  const listings = listingsState.data?.items || []
  const rooms = roomsState.data?.rooms || []
  const rows = listings.map((item) => ({
    id: item._id,
    name: item.name,
    location: addressLabel(item.address),
    rooms: `${rooms.filter((room) => (room.hostel?._id || room.hostel) === item._id).length} rooms`,
    occupancy: money(item.priceFrom),
    status: item.status,
  })).filter((item) =>
    `${item.name} ${item.location}`.toLowerCase().includes(query.toLowerCase())
  )

  return (
    <>
      <PageHeading
        eyebrow="Your properties"
        title="Manage hostel listings"
        description="Keep property details, publishing status, and room information up to date."
        actions={<PrimaryLink to="/provider/listings/edit">+ Add a listing</PrimaryLink>}
      />
      {(listingsState.error || roomsState.error) && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">{[listingsState.error, roomsState.error].filter(Boolean).join(' · ')}</p>}
      <Panel>
        <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-extrabold text-[#20493f]">All listings</h2>
            <p className="mt-1 text-xs text-[#849188]">{listings.length} residences in your provider account</p>
          </div>
          <Field
            className="sm:w-72"
            aria-label="Search listings"
            placeholder="Search by name or location"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <DataTable
          emptyMessage={listingsState.loading ? 'Loading your listings…' : 'You have not created any listings yet.'}
          columns={[
            { key: 'name', label: 'Hostel' },
            { key: 'location', label: 'Location' },
            { key: 'rooms', label: 'Rooms' },
            { key: 'occupancy', label: 'Starting rent' },
            { key: 'status', label: 'Status', render: (row) => <Badge tone={row.status === 'approved' ? 'green' : row.status === 'draft' ? 'gray' : 'gold'}>{row.status}</Badge> },
            {
              key: 'actions',
              label: 'Actions',
              render: (row) => <Link className="font-bold text-[#34725c]" to={`/provider/listings/edit?id=${row.id}`}>Edit listing</Link>,
            },
          ]}
          rows={rows}
        />
      </Panel>
    </>
  )
}

function ProviderListingEditor() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [refresh, setRefresh] = useState(0)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const selectedId = searchParams.get('id') || ''
  const listingsState = useApiData('/hostels/mine', refresh)
  const listings = listingsState.data?.items || []
  const selected = listings.find((item) => item._id === selectedId)

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setMessage('')
    setSubmitting(true)
    const form = new FormData(event.currentTarget)
    const payload = {
      name: form.get('name'),
      description: form.get('description'),
      residenceType: form.get('residenceType'),
      genderPreference: form.get('genderPreference'),
      priceFrom: Number(form.get('priceFrom')),
      address: {
        line1: form.get('line1'),
        city: form.get('city'),
        area: form.get('area'),
        district: form.get('district'),
        university: form.get('university'),
      },
      amenities: String(form.get('amenities') || '').split(',').map((item) => item.trim()).filter(Boolean),
    }
    try {
      const result = await apiRequest(selected ? `/hostels/${selected._id}` : '/hostels', {
        method: selected ? 'PATCH' : 'POST',
        body: payload,
      })
      const hostel = result.hostel
      setSearchParams({ id: hostel._id })
      setMessage('Listing saved. It will only appear in public search after approval.')
      setRefresh((value) => value + 1)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSubmitting(false)
    }
  }

  const submitForReview = async () => {
    setError('')
    setMessage('')
    try {
      await apiRequest(`/hostels/${selected._id}/submit`, { method: 'POST' })
      setMessage('Listing submitted for administrator review.')
      setRefresh((value) => value + 1)
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  const uploadImages = async (event) => {
    event.preventDefault()
    setError('')
    const formElement = event.currentTarget
    const files = formElement.elements.images.files
    const body = new FormData()
    Array.from(files).forEach((file) => body.append('images', file))
    try {
      await apiRequest(`/hostels/${selected._id}/images`, { method: 'POST', body })
      setMessage('Images uploaded successfully.')
      setRefresh((value) => value + 1)
      formElement.reset()
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  return (
    <>
      <PageHeading
        eyebrow="Listing details"
        title={selected ? 'Edit hostel listing' : 'Create hostel listing'}
        description="Save a draft, add locally stored images, and submit the listing for approval."
        actions={<Link className="text-xs font-bold text-[#557066]" to="/provider/listings">← Back to listings</Link>}
      />
      {listingsState.error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">{listingsState.error}</p>}
      {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</p>}
      {message && <p className="mb-4 rounded-lg bg-[#edf7ef] p-3 text-sm text-[#28634f]" role="status">{message}</p>}
      {selectedId && !selected && <p className="mb-4 text-sm text-[#718079]" role="status">{listingsState.loading ? 'Loading the selected listing…' : 'The selected listing is not available in your account.'}</p>}
      {selected && (
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <Badge tone={selected.status === 'approved' ? 'green' : 'gold'}>{selected.status}</Badge>
          {selected.reviewNote && <span className="text-xs text-[#718079]">{selected.reviewNote}</span>}
          {['draft', 'rejected'].includes(selected.status) && <PrimaryButton type="button" onClick={submitForReview}>Submit for review</PrimaryButton>}
        </div>
      )}
      <form key={selected?._id || 'new-listing'} className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_330px]" onSubmit={submit}>
        <Panel>
          <h2 className="text-base font-extrabold text-[#20493f]">Basic information</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field className="sm:col-span-2" name="name" label="Residence name" defaultValue={selected?.name || ''} required />
            <Field label="Residence type" name="residenceType" as="select" defaultValue={selected?.residenceType || 'Student hostel'}>
              <option>Student hostel</option><option>Boarding house</option><option>Apartment</option>
            </Field>
            <Field label="Gender preference" name="genderPreference" as="select" defaultValue={selected?.genderPreference || 'Mixed residence'}>
              <option>Female students</option><option>Male students</option><option>Mixed residence</option>
            </Field>
            <Field label="Street address" name="line1" defaultValue={selected?.address?.line1 || ''} required />
            <Field label="Area" name="area" defaultValue={selected?.address?.area || ''} />
            <Field label="City" name="city" defaultValue={selected?.address?.city || ''} required />
            <Field label="District" name="district" defaultValue={selected?.address?.district || ''} />
            <Field className="sm:col-span-2" label="Nearby university" name="university" defaultValue={selected?.address?.university || ''} />
            <Field label="Monthly rent from (LKR)" name="priceFrom" type="number" defaultValue={selected?.priceFrom || ''} min="1" required />
            <Field className="sm:col-span-2" as="textarea" inputClassName="min-h-28 py-3" name="description" label="About this residence" defaultValue={selected?.description || ''} required />
            <Field className="sm:col-span-2" label="Amenities (comma separated)" name="amenities" defaultValue={selected?.amenities?.join(', ') || ''} />
          </div>
          <PrimaryButton className="mt-7" type="submit" disabled={submitting || Boolean(selectedId && !selected)}>{submitting ? 'Saving…' : selected ? 'Save listing' : 'Create draft'}</PrimaryButton>
        </Panel>
        <div className="grid gap-5">
          <Panel>
            <h2 className="text-base font-extrabold text-[#20493f]">Residence images</h2>
            {selected?.images?.[0] && <img className="mt-4 h-40 w-full rounded-xl object-cover" src={apiAssetUrl(selected.images[0])} alt={`${selected.name} residence`} />}
            {selected ? (
              <form className="mt-4 grid gap-3" onSubmit={uploadImages}>
                <input className="text-xs" type="file" name="images" accept="image/jpeg,image/png,image/webp" multiple required />
                <PrimaryButton type="submit">Upload images</PrimaryButton>
              </form>
            ) : <p className="mt-3 text-xs leading-5 text-[#718079]">Save a draft before uploading images. Only JPEG, PNG, and WebP files up to the server limit are accepted.</p>}
            <p className="mt-4 rounded-xl bg-[#f2f7f2] p-3 text-[11px] leading-5 text-[#718079]">Your listing stays out of student search results until it is approved.</p>
          </Panel>
        </div>
      </form>
    </>
  )
}

function ProviderRooms() {
  const [refresh, setRefresh] = useState(0)
  const [showForm, setShowForm] = useState(false)
  const [selectedRoom, setSelectedRoom] = useState(null)
  const [selectedHostelId, setSelectedHostelId] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const hostelsState = useApiData('/hostels/mine')
  const roomsState = useApiData('/rooms/mine', refresh)
  const hostels = hostelsState.data?.items || []
  const rooms = roomsState.data?.rooms || []
  const hostelId = hostels.some((hostel) => hostel._id === selectedHostelId)
    ? selectedHostelId
    : hostels[0]?._id || ''
  const filteredRooms = rooms.filter((room) => (room.hostel?._id || room.hostel) === hostelId)
  const availableBeds = rooms.reduce((sum, room) => sum + room.availableBeds, 0)
  const capacity = rooms.reduce((sum, room) => sum + room.capacity, 0)

  const submitRoom = async (event) => {
    event.preventDefault()
    setError('')
    setMessage('')
    setSubmitting(true)
    const form = new FormData(event.currentTarget)
    const payload = {
      name: form.get('name'),
      roomType: form.get('roomType'),
      capacity: Number(form.get('capacity')),
      availableBeds: Number(form.get('availableBeds')),
      pricePerMonth: Number(form.get('pricePerMonth')),
      bathroom: form.get('bathroom'),
      status: form.get('status'),
    }
    try {
      await apiRequest(selectedRoom ? `/rooms/${selectedRoom._id}` : '/rooms', {
        method: selectedRoom ? 'PATCH' : 'POST',
        body: selectedRoom ? payload : { ...payload, hostelId },
      })
      setMessage(selectedRoom ? 'Room updated.' : 'Room created.')
      setSelectedRoom(null)
      setShowForm(false)
      setRefresh((value) => value + 1)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSubmitting(false)
    }
  }

  const deleteRoom = async (id) => {
    setError('')
    if (!window.confirm('Delete this room? Rooms with reservation history cannot be deleted.')) return
    try {
      await apiRequest(`/rooms/${id}`, { method: 'DELETE' })
      setMessage('Room deleted.')
      setRefresh((value) => value + 1)
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  return (
    <>
      <PageHeading
        eyebrow={hostels.find((hostel) => hostel._id === hostelId)?.name || 'Your residences'}
        title="Rooms, prices and availability"
        description="Manage room capacity, pricing, and available beds for your own residences."
        actions={<PrimaryButton onClick={() => { setSelectedRoom(null); setShowForm((value) => !value) }} type="button" disabled={!hostelId}>+ Add room</PrimaryButton>}
      />
      {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</p>}
      {message && <p className="mb-4 rounded-lg bg-[#edf7ef] p-3 text-sm text-[#28634f]" role="status">{message}</p>}
      {(hostelsState.error || roomsState.error) && <p className="mb-4 text-sm text-red-700" role="alert">{[hostelsState.error, roomsState.error].filter(Boolean).join(' · ')}</p>}
      {showForm && (
        <Panel className="mb-5">
          <form key={selectedRoom?._id || 'new-room'} className="grid gap-3 sm:grid-cols-2" onSubmit={submitRoom}>
            <Field label="Room name" name="name" defaultValue={selectedRoom?.name || ''} placeholder="e.g. Room 12" required />
            <Field label="Room type" name="roomType" as="select" defaultValue={selectedRoom?.roomType || 'Twin sharing'}>
              <option>Single room</option><option>Twin sharing</option><option>Triple sharing</option>
            </Field>
            <Field label="Capacity" name="capacity" type="number" defaultValue={selectedRoom?.capacity || 2} min="1" max="12" required />
            <Field label="Available beds" name="availableBeds" type="number" defaultValue={selectedRoom?.availableBeds ?? 2} min="0" max="12" required />
            <Field label="Monthly price (LKR)" name="pricePerMonth" type="number" defaultValue={selectedRoom?.pricePerMonth || ''} min="1" max="10000000" required />
            <Field label="Bathroom" name="bathroom" as="select" defaultValue={selectedRoom?.bathroom || 'Shared'}>
              <option>Shared</option><option>Private</option>
            </Field>
            <Field label="Room status" name="status" as="select" defaultValue={selectedRoom?.status || 'available'}>
              <option value="available">Available</option><option value="maintenance">Maintenance</option>
            </Field>
            <div className="flex items-end gap-2">
              <PrimaryButton type="submit" disabled={submitting}>{submitting ? 'Saving…' : selectedRoom ? 'Save room' : 'Create room'}</PrimaryButton>
              <button className="text-xs font-bold text-[#557066]" onClick={() => { setShowForm(false); setSelectedRoom(null) }} type="button">Cancel</button>
            </div>
          </form>
        </Panel>
      )}
      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <StatCard label="Total rooms" value={rooms.length} note="Across your residences" icon="home" />
        <StatCard label="Available beds" value={availableBeds} note={`Of ${capacity} listed beds`} icon="check" />
        <StatCard label="Average monthly rent" value={money(rooms.length ? rooms.reduce((sum, room) => sum + room.pricePerMonth, 0) / rooms.length : 0)} note="Based on your listed rooms" icon="wallet" />
      </div>
      <Panel>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-[#20493f]">Room inventory</h2>
            <p className="mt-1 text-xs text-[#849188]">{hostels.find((hostel) => hostel._id === hostelId)?.name || 'Select a residence'}</p>
          </div>
          <Field as="select" aria-label="Filter by residence" value={hostelId} onChange={(event) => setSelectedHostelId(event.target.value)} className="sm:w-64">
            {hostels.map((hostel) => <option value={hostel._id} key={hostel._id}>{hostel.name}</option>)}
          </Field>
        </div>
        <DataTable
          emptyMessage={roomsState.loading ? 'Loading your rooms…' : 'No rooms are listed for this residence.'}
          columns={[
            { key: 'name', label: 'Room' },
            { key: 'type', label: 'Type' },
            { key: 'beds', label: 'Occupied / total beds' },
            { key: 'price', label: 'Rent / month', render: (row) => money(row.price) },
            { key: 'status', label: 'Availability', render: (row) => <Badge tone={row.status === 'available' ? 'green' : 'gray'}>{row.status}</Badge> },
            { key: 'id', label: 'Action', render: (row) => <span className="flex gap-2"><button className="font-bold text-[#34725c]" onClick={() => { setSelectedRoom(rooms.find((room) => room._id === row.id)); setShowForm(true) }} type="button">Edit</button><button className="font-bold text-red-700" onClick={() => deleteRoom(row.id)} type="button">Delete</button></span> },
          ]}
          rows={filteredRooms.map((room) => ({
            id: room._id,
            name: room.name,
            type: room.roomType,
            beds: `${room.capacity - room.availableBeds} / ${room.capacity}`,
            price: room.pricePerMonth,
            status: room.status,
          }))}
        />
      </Panel>
    </>
  )
}

function ProviderReservations() {
  const [refresh, setRefresh] = useState(0)
  const [actionError, setActionError] = useState('')
  const reservationsState = useApiData('/reservations?limit=100', refresh)
  const reservations = reservationsState.data?.items || []
  const rows = reservations.map((item) => ({
    id: item._id,
    reference: item.reference,
    student: item.guest?.name || 'Student',
    room: `${item.room?.roomType || 'Room'} · ${item.room?.name || ''}`,
    date: dateLabel(item.moveInDate),
    status: item.status,
  }))

  const updateStatus = async (id, action) => {
    setActionError('')
    try {
      await apiRequest(`/reservations/${id}/status`, { method: 'PATCH', body: { action } })
      setRefresh((value) => value + 1)
    } catch (error) {
      setActionError(error.message)
    }
  }

  return (
    <>
      <PageHeading
        eyebrow="Student requests"
        title="Reservations and approvals"
        description="Review booking requests, contact students, and keep each reservation moving."
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Needs your review" value={rows.filter((row) => row.status === 'pending').length} note="Awaiting your decision" icon="calendar" />
        <StatCard label="Confirmed" value={rows.filter((row) => row.status === 'confirmed').length} note="Upcoming student stays" icon="check" />
        <StatCard label="Move-ins this month" value={reservations.filter((item) => new Date(item.moveInDate).getMonth() === new Date().getMonth() && new Date(item.moveInDate).getFullYear() === new Date().getFullYear()).length} note="Across your residences" icon="home" />
      </div>
      {(reservationsState.error || actionError) && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">{actionError || reservationsState.error}</p>}
      <Panel className="mt-6">
        <div className="mb-4">
          <h2 className="text-base font-extrabold text-[#20493f]">Reservation requests</h2>
          <p className="mt-1 text-xs text-[#849188]">Check details before confirming a student’s stay.</p>
        </div>
        <DataTable
          emptyMessage={reservationsState.loading ? 'Loading reservations…' : 'No reservation requests have been received.'}
          columns={[
            { key: 'reference', label: 'Reference' },
            { key: 'student', label: 'Student' },
            { key: 'room', label: 'Room requested' },
            { key: 'date', label: 'Move-in date' },
            { key: 'status', label: 'Status', render: (row) => <Badge tone={row.status === 'confirmed' ? 'green' : row.status === 'declined' ? 'red' : 'gold'}>{row.status}</Badge> },
            {
              key: 'actions',
              label: 'Review',
              render: (row) => row.status === 'pending' ? (
                <span className="flex gap-2">
                  <button className="font-bold text-[#28634f]" onClick={() => updateStatus(row.id, 'confirm')} type="button">Approve</button>
                  <button className="font-bold text-[#a34c4c]" onClick={() => updateStatus(row.id, 'decline')} type="button">Decline</button>
                </span>
              ) : <span className="text-xs text-[#8a968e]">Reviewed</span>,
            },
          ]}
          rows={rows}
        />
      </Panel>
    </>
  )
}

function ProviderPayments() {
  const paymentsState = useApiData('/payments?limit=100')
  const payments = paymentsState.data?.items || []
  const rows = payments.map((payment) => ({
    id: payment._id,
    reference: payment.reference,
    student: payment.payer?.name || 'Student',
    period: payment.purpose === 'monthly_rent' ? payment.billingPeriod : 'Reservation deposit',
    amount: money(payment.amount),
    status: payment.status,
  }))

  return (
    <>
      <PageHeading
        eyebrow="Provider finances"
        title="Payment records"
        description="Review payment ledger records associated with your residences."
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Payment records" value={payments.length} note="For your provider account" icon="wallet" />
        <StatCard label="Pending verification" value={payments.filter((payment) => payment.status === 'pending').length} note="Not treated as collected" icon="calendar" />
        <StatCard label="Verified payments" value={payments.filter((payment) => payment.status === 'paid').length} note="Payment provider confirmation required" icon="check" />
        <StatCard label="Payouts" value="Unavailable" note="No payout integration configured" icon="home" />
      </div>
      {paymentsState.error && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">{paymentsState.error}</p>}
      <Panel className="mt-6">
        <div className="mb-4">
          <h2 className="text-base font-extrabold text-[#20493f]">Payment history</h2>
          <p className="mt-1 text-xs text-[#849188]">Pending and verified payment records associated with your properties</p>
        </div>
        <DataTable
          emptyMessage={paymentsState.loading ? 'Loading payment records…' : 'No payment records exist for your account.'}
          columns={[
            { key: 'reference', label: 'Reference' },
            { key: 'student', label: 'Student' },
            { key: 'period', label: 'Period' },
            { key: 'amount', label: 'Amount' },
            { key: 'status', label: 'Status', render: (row) => <Badge tone={row.status === 'paid' ? 'green' : row.status === 'pending' ? 'gold' : 'gray'}>{row.status}</Badge> },
          ]}
          rows={rows}
        />
      </Panel>
      <p className="mt-4 text-[11px] text-[#8b978f]">Pending records are not proof of payment. Payment collection and payouts require a trusted provider integration.</p>
    </>
  )
}

function ProviderSettings() {
  const { user, refreshUser } = useAuth()
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const submit = async (event) => {
    event.preventDefault()
    setSaved(false)
    setError('')
    setSaving(true)
    const form = new FormData(event.currentTarget)
    try {
      await apiRequest('/users/me', {
        method: 'PATCH',
        body: { name: form.get('name'), phone: form.get('phone') },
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
    <>
      <PageHeading
        eyebrow="Provider account"
        title="Profile and settings"
        description="Manage your contact details, account preferences, and notification settings."
      />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_330px]">
        <Panel>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-extrabold text-[#20493f]">Provider information</h2>
            {saved && <Badge>Saved</Badge>}
          </div>
          <form className="mt-5 grid gap-4 sm:grid-cols-2" onSubmit={submit}>
            <Field label="Provider name" name="name" defaultValue={user?.name || ''} required minLength={2} />
            <Field label="Email address" type="email" value={user?.email || ''} readOnly />
            <Field label="Phone number" name="phone" type="tel" defaultValue={user?.phone || ''} />
            {error && <p className="text-sm text-red-700 sm:col-span-2" role="alert">{error}</p>}
            <PrimaryButton className="sm:col-span-2 sm:w-fit" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save settings'}</PrimaryButton>
          </form>
        </Panel>
        <Panel>
          <h2 className="text-base font-extrabold text-[#20493f]">Verification status</h2>
          <div className="mt-4 flex items-center gap-3 rounded-xl bg-[#edf7ef] p-4">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-white text-[#2e785b]"><Icon name="check" size={18} /></span>
            <div>
              <p className="text-sm font-extrabold text-[#2e634d]">{user?.providerVerificationStatus || 'approved'}</p>
              <p className="mt-1 text-[11px] text-[#718079]">Account state: {user?.status || 'active'}</p>
            </div>
          </div>
          <p className="mt-4 text-xs leading-5 text-[#718079]">Provider verification is managed by a StayMate administrator. Unverified accounts cannot create or edit listings, rooms, or reservations.</p>
        </Panel>
      </div>
    </>
  )
}

export function ProviderWorkspace({ section }) {
  const pages = {
    overview: ['Overview dashboard', <ProviderOverview key="overview" />],
    listings: ['Manage hostel listings', <ProviderListings key="listings" />],
    edit: ['Edit hostel listing', <ProviderListingEditor key="edit" />],
    rooms: ['Rooms, prices and availability', <ProviderRooms key="rooms" />],
    reservations: ['Reservations and approvals', <ProviderReservations key="reservations" />],
    payments: ['Advance and monthly payments', <ProviderPayments key="payments" />],
    settings: ['Profile and settings', <ProviderSettings key="settings" />],
  }
  const [title, content] = pages[section] || pages.overview

  return (
    <PortalLayout role="provider" title={title} navItems={providerNav}>
      {content}
    </PortalLayout>
  )
}
