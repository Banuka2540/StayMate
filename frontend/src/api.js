const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api')
  .replace(/\/$/, '')
const ASSET_CACHE_VERSION = '2'

export function apiAssetUrl(path) {
  if (/^https?:\/\//i.test(path)) return path
  const origin = new URL(API_BASE_URL, window.location.origin).origin
  const assetUrl = new URL(path, `${origin}/`)
  assetUrl.searchParams.set('v', ASSET_CACHE_VERSION)
  return assetUrl.href
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export async function apiRequest(path, { method = 'GET', body, signal } = {}) {
  const isFormData = body instanceof FormData
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    credentials: 'include',
    headers: isFormData ? undefined : body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
    signal,
  })

  let payload
  try {
    payload = await response.json()
  } catch {
    throw new ApiError(
      `The server returned an invalid response (${response.status})`,
      response.status
    )
  }
  if (!response.ok || payload.success === false) {
    throw new ApiError(payload.message || `Request failed with status ${response.status}`, response.status)
  }

  return payload.data ?? payload
}

export function queryString(values) {
  const params = new URLSearchParams()
  Object.entries(values).forEach(([key, value]) => {
    if (
      value !== undefined &&
      value !== null &&
      value !== '' &&
      !(Array.isArray(value) && value.length === 0)
    ) {
      params.set(key, Array.isArray(value) ? value.join(',') : String(value))
    }
  })
  const query = params.toString()
  return query ? `?${query}` : ''
}
