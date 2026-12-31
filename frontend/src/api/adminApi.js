const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:5000'

async function request(path, options = {}) {
  const token = localStorage.getItem('token')
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(data.message || 'Could not reach the StayMate backend.')
  }
  return data
}

const toQuery = (obj = {}) =>
  new URLSearchParams(
    Object.entries(obj).filter(([, v]) => v !== undefined && v !== null && v !== '' && v !== 'All'),
  ).toString()

export function getAdminOverview() {
  return request('/api/admin/overview')
}

export function seedAdminDemoData() {
  return request('/api/admin/seed-demo', { method: 'POST' })
}

// FR20: Users
export function getAdminUsers(filters = {}) {
  const q = toQuery(filters)
  return request(`/api/admin/users${q ? `?${q}` : ''}`)
}

export function updateAdminUserStatus(id, payload) {
  return request(`/api/admin/users/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export function deleteAdminUser(id) {
  return request(`/api/admin/users/${id}`, { method: 'DELETE' })
}

// FR21: Providers
export function getAdminProviders(filters = {}) {
  const q = toQuery(filters)
  return request(`/api/admin/providers${q ? `?${q}` : ''}`)
}

export function approveOrRejectProvider(id, payload) {
  return request(`/api/admin/providers/${id}/approval`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

// FR22: Hostels
export function getAdminHostels(filters = {}) {
  const q = toQuery(filters)
  return request(`/api/admin/hostels${q ? `?${q}` : ''}`)
}

export function approveOrRejectHostel(id, payload) {
  return request(`/api/admin/hostels/${id}/approval`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

// FR23: Reservations
export function getAdminReservations(filters = {}) {
  const q = toQuery(filters)
  return request(`/api/admin/reservations${q ? `?${q}` : ''}`)
}

export function updateAdminReservationStatus(id, payload) {
  return request(`/api/admin/reservations/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

// Public approved listings (controls visibility for students)
export function getApprovedPublicHostels(filters = {}) {
  const q = toQuery(filters)
  return request(`/api/hostels${q ? `?${q}` : ''}`)
}
