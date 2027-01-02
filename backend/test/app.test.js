import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { after, before, test } from 'node:test'
import mongoose from 'mongoose'
import app from '../app.js'
import AdminBootstrap from '../models/adminBootstrap.js'
import User from '../models/User.js'
import { hostelImageDirectory } from '../config/hostelImageUpload.js'

let server
let baseUrl

before(async () => {
  server = app.listen(0, '127.0.0.1')
  await new Promise((resolve, reject) => {
    server.once('listening', resolve)
    server.once('error', reject)
  })
  baseUrl = `http://127.0.0.1:${server.address().port}`
})

after(async () => {
  if (server) await new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve())
  })
})

test('root route returns API status', async () => {
  const response = await fetch(baseUrl)
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), {
    success: true,
    message: 'StayMate API is running',
  })
})

test('hostel images use detected content types and revalidate cached files', async () => {
  const filename = `mime-test-${randomUUID()}.png`
  const imagePath = path.join(hostelImageDirectory, filename)
  const jpegHeader = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01])

  await mkdir(hostelImageDirectory, { recursive: true })
  await writeFile(imagePath, jpegHeader)
  try {
    const response = await fetch(`${baseUrl}/uploads/hostels/${filename}`)
    assert.equal(response.status, 200)
    assert.equal(response.headers.get('content-type'), 'image/jpeg')
    assert.equal(response.headers.get('cache-control'), 'no-cache')
  } finally {
    await rm(imagePath, { force: true })
  }
})

test('protected profile route rejects unauthenticated requests', async () => {
  const response = await fetch(`${baseUrl}/api/auth/me`)
  assert.equal(response.status, 401)
  assert.equal((await response.json()).message, 'Authentication required')
})

test('protected profile route rejects invalid bearer tokens', async () => {
  const previousSecret = process.env.JWT_SECRET
  process.env.JWT_SECRET = 'unit-test-secret'
  try {
    const response = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { authorization: 'Bearer invalid-token' },
    })
    assert.equal(response.status, 401)
    assert.equal((await response.json()).message, 'Invalid or expired token')
  } finally {
    if (previousSecret === undefined) delete process.env.JWT_SECRET
    else process.env.JWT_SECRET = previousSecret
  }
})

test('public registration cannot create administrator accounts', async () => {
  const response = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      name: 'Test Admin',
      email: 'admin@example.com',
      password: 'strong-password-123',
      role: 'Admin',
    }),
  })
  assert.equal(response.status, 403)
  assert.match((await response.json()).message, /limited to student and provider/)
})

test('student registration cannot select the provider role', async () => {
  const response = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      name: 'Test Student',
      email: 'student@example.com',
      password: 'StayMateUser2027',
      role: 'Provider',
    }),
  })
  assert.equal(response.status, 403)
  assert.match((await response.json()).message, /role is limited|registration is limited/i)
})

test('provider registration cannot accept a client-selected role', async () => {
  const response = await fetch(`${baseUrl}/api/auth/providers/register`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      name: 'Test Provider',
      email: 'provider@example.com',
      password: 'StayMateUser2027',
      role: 'Admin',
    }),
  })
  assert.equal(response.status, 403)
  assert.match((await response.json()).message, /assigned by the .*registration endpoint/i)
})

test('registration rejects malformed optional profile fields before persistence', async () => {
  const response = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      name: 'Test Student',
      email: 'student@example.com',
      password: 'StayMateUser2027',
      phone: { number: '123' },
    }),
  })
  assert.equal(response.status, 400)
  assert.match((await response.json()).message, /phone must be a string/i)
})

test('cookie-authenticated mutations reject an untrusted origin', async () => {
  const response = await fetch(`${baseUrl}/api/auth/logout`, {
    method: 'POST',
    headers: {
      cookie: 'staymate_session=opaque',
      origin: 'https://untrusted.example',
    },
  })
  assert.equal(response.status, 403)
})

test('logout clears the HTTP-only session cookie from the configured frontend origin', async () => {
  const response = await fetch(`${baseUrl}/api/auth/logout`, {
    method: 'POST',
    headers: {
      cookie: 'staymate_session=opaque',
      origin: 'http://localhost:5173',
    },
  })
  assert.equal(response.status, 200)
  assert.match(response.headers.get('set-cookie'), /HttpOnly/)
  assert.match(response.headers.get('set-cookie'), /Max-Age=0/)
})

test('unmatched routes return a JSON 404', async () => {
  const response = await fetch(`${baseUrl}/missing-route`)
  assert.equal(response.status, 404)
  assert.deepEqual(await response.json(), {
    success: false,
    message: 'Route not found',
  })
})

test('invalid JSON receives a client error', async () => {
  const response = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{',
  })
  assert.equal(response.status, 400)
  assert.equal((await response.json()).message, 'Request body contains invalid JSON')
})

test('first-admin setup stays disabled without a configured bootstrap token', async () => {
  const previousToken = process.env.ADMIN_BOOTSTRAP_TOKEN
  delete process.env.ADMIN_BOOTSTRAP_TOKEN
  try {
    const status = await fetch(`${baseUrl}/api/auth/admin/bootstrap-status`)
    assert.equal(status.status, 200)
    assert.deepEqual((await status.json()).data, {
      enabled: false,
      reason: 'token_missing',
    })

    const response = await fetch(`${baseUrl}/api/auth/admin/bootstrap`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: 'Dummy Admin',
        email: 'dummy-admin@example.test',
        password: 'StrongDummyPassword2027',
        bootstrapToken: 'not-configured',
      }),
    })
    assert.equal(response.status, 503)
  } finally {
    if (previousToken === undefined) delete process.env.ADMIN_BOOTSTRAP_TOKEN
    else process.env.ADMIN_BOOTSTRAP_TOKEN = previousToken
  }
})

test('first-admin setup creates one protected admin account and then closes', async () => {
  const previous = {
    token: process.env.ADMIN_BOOTSTRAP_TOKEN,
    secret: process.env.JWT_SECRET,
    userExists: User.exists,
    userCreate: User.create,
    bootstrapExists: AdminBootstrap.exists,
    bootstrapCreate: AdminBootstrap.create,
    startSession: mongoose.startSession,
  }
  let hasAdmin = false
  let bootstrapClaimed = false
  const makeQuery = (getValue) => ({
    session() { return this },
    then(resolve, reject) { return Promise.resolve().then(getValue).then(resolve, reject) },
  })

  process.env.ADMIN_BOOTSTRAP_TOKEN = 'unit-test-bootstrap-token-with-at-least-32-chars'
  process.env.JWT_SECRET = 'unit-test-secret'
  User.exists = () => makeQuery(() => hasAdmin)
  User.create = async ([input]) => {
    hasAdmin = true
    return [{
      ...input,
      _id: new mongoose.Types.ObjectId(),
      status: 'active',
    }]
  }
  AdminBootstrap.exists = () => makeQuery(() => bootstrapClaimed)
  AdminBootstrap.create = async () => {
    bootstrapClaimed = true
  }
  mongoose.startSession = async () => ({
    withTransaction: async (callback) => callback(),
    endSession: async () => {},
  })

  try {
    const status = await fetch(`${baseUrl}/api/auth/admin/bootstrap-status`)
    assert.deepEqual((await status.json()).data, { enabled: true, reason: '' })

    const invalidToken = await fetch(`${baseUrl}/api/auth/admin/bootstrap`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: 'Dummy Admin',
        email: 'dummy-admin@example.test',
        password: 'StrongDummyPassword2027',
        bootstrapToken: 'incorrect-token',
      }),
    })
    assert.equal(invalidToken.status, 401)

    const response = await fetch(`${baseUrl}/api/auth/admin/bootstrap`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: 'Dummy Admin',
        email: 'Dummy.Admin@example.test',
        password: 'StrongDummyPassword2027',
        bootstrapToken: process.env.ADMIN_BOOTSTRAP_TOKEN,
      }),
    })
    assert.equal(response.status, 201)
    const payload = await response.json()
    assert.equal(payload.data.user.email, 'dummy.admin@example.test')
    assert.equal(payload.data.user.role, 'Admin')
    assert.equal('password' in payload.data.user, false)
    assert.match(response.headers.get('set-cookie'), /HttpOnly/)

    const closedStatus = await fetch(`${baseUrl}/api/auth/admin/bootstrap-status`)
    assert.deepEqual((await closedStatus.json()).data, {
      enabled: false,
      reason: 'already_initialized',
    })
    const secondAttempt = await fetch(`${baseUrl}/api/auth/admin/bootstrap`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: 'Another Admin',
        email: 'another-admin@example.test',
        password: 'AnotherStrongPassword2027',
        bootstrapToken: process.env.ADMIN_BOOTSTRAP_TOKEN,
      }),
    })
    assert.equal(secondAttempt.status, 409)
  } finally {
    if (previous.token === undefined) delete process.env.ADMIN_BOOTSTRAP_TOKEN
    else process.env.ADMIN_BOOTSTRAP_TOKEN = previous.token
    if (previous.secret === undefined) delete process.env.JWT_SECRET
    else process.env.JWT_SECRET = previous.secret
    User.exists = previous.userExists
    User.create = previous.userCreate
    AdminBootstrap.exists = previous.bootstrapExists
    AdminBootstrap.create = previous.bootstrapCreate
    mongoose.startSession = previous.startSession
  }
})
