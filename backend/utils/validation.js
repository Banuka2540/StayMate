export const normalizeEmail = (value) =>
  typeof value === 'string' ? value.trim().toLowerCase() : ''

export const cleanString = (value, maxLength = 200) =>
  typeof value === 'string' ? value.trim().slice(0, maxLength) : ''

export const isValidEmail = (value) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizeEmail(value))

export const isStrongPassword = (value) =>
  typeof value === 'string' &&
  value.length >= 12 &&
  Buffer.byteLength(value) <= 72 &&
  /[A-Za-z]/.test(value) &&
  /\d/.test(value)

export const slugify = (value) =>
  cleanString(value, 160)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

export const parsePage = (value, fallback = 1) => {
  const parsed = Number.parseInt(value, 10)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback
}

export const parsePageSize = (value, fallback = 20) => {
  const parsed = Number.parseInt(value, 10)
  if (!Number.isInteger(parsed) || parsed < 1) return fallback
  return Math.min(parsed, 100)
}

export const isValidObjectId = (value) =>
  typeof value === 'string' && /^[a-f\d]{24}$/i.test(value)

export const pick = (source, allowedKeys) =>
  Object.fromEntries(
    allowedKeys
      .filter((key) => source?.[key] !== undefined)
      .map((key) => [key, source[key]])
  )
