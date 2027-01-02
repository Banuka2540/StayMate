import assert from 'node:assert/strict'
import { test } from 'node:test'
import { verifyPayment } from '../controllers/paymentController.js'
import { requireVerifiedProvider } from '../middleware/roleMiddleware.js'
import { detectImageFormat } from '../utils/imageFormat.js'
import { isStrongPassword } from '../utils/validation.js'

test('password policy accepts a sufficiently long mixed password only', () => {
  assert.equal(isStrongPassword('StayMateUser2027'), true)
  assert.equal(isStrongPassword('short1A'), false)
  assert.equal(isStrongPassword('lettersletters'), false)
  assert.equal(isStrongPassword(`A1${'x'.repeat(71)}`), false)
})

test('image content detection accepts supported signatures and rejects renamed payloads', () => {
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0x00])
  const webp = Buffer.from('RIFF0000WEBP')

  assert.deepEqual(detectImageFormat(png), { extension: 'png', contentType: 'image/png' })
  assert.deepEqual(detectImageFormat(jpeg), { extension: 'jpg', contentType: 'image/jpeg' })
  assert.deepEqual(detectImageFormat(webp), { extension: 'webp', contentType: 'image/webp' })
  assert.equal(detectImageFormat(Buffer.from('<script>alert(1)</script>')), null)
})

test('pending providers cannot use verified-provider operations', () => {
  let error
  requireVerifiedProvider(
    { user: { role: 'Provider', providerVerificationStatus: 'pending' } },
    {},
    (nextError) => { error = nextError }
  )

  assert.equal(error.statusCode, 403)
})

test('legacy providers without a verification field remain compatible', () => {
  let passed = false
  requireVerifiedProvider(
    { user: { role: 'Provider' } },
    {},
    (error) => { passed = !error }
  )

  assert.equal(passed, true)
})

test('payment verification is blocked until a trusted gateway is configured', async () => {
  await assert.rejects(
    verifyPayment({}, {}),
    (error) => error.statusCode === 503
  )
})
