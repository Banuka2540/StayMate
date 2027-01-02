import mongoose from 'mongoose'

const paymentSchema = new mongoose.Schema(
  {
    reference: { type: String, required: true, unique: true, index: true },
    reservation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Reservation',
      required: true,
      index: true,
    },
    payer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    purpose: {
      type: String,
      enum: ['reservation_deposit', 'monthly_rent'],
      required: true,
    },
    billingPeriod: { type: String, match: /^\d{4}-(0[1-9]|1[0-2])$/ },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, enum: ['LKR'], default: 'LKR' },
    method: {
      type: String,
      enum: ['card', 'bank_transfer', 'cash'],
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded'],
      default: 'pending',
      index: true,
    },
    externalReference: { type: String, trim: true, maxlength: 160 },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    verifiedAt: Date,
  },
  { timestamps: true }
)

paymentSchema.index({ payer: 1, createdAt: -1 })
paymentSchema.index({ externalReference: 1 }, { unique: true, sparse: true })
paymentSchema.index(
  { reservation: 1, purpose: 1, billingPeriod: 1 },
  { unique: true }
)

const Payment = mongoose.model('Payment', paymentSchema)
export default Payment
