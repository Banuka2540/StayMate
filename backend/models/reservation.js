import mongoose from 'mongoose'

const guestSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, lowercase: true, trim: true, maxlength: 254 },
    phone: { type: String, required: true, trim: true, maxlength: 30 },
    studentId: { type: String, trim: true, maxlength: 80 },
    university: { type: String, required: true, trim: true, maxlength: 160 },
  },
  { _id: false }
)

const reservationSchema = new mongoose.Schema(
  {
    reference: { type: String, required: true, unique: true, index: true },
    student: {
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
    hostel: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hostel',
      required: true,
      index: true,
    },
    room: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Room',
      required: true,
      index: true,
    },
    guest: { type: guestSchema, required: true },
    moveInDate: { type: Date, required: true },
    moveOutDate: { type: Date, required: true },
    durationMonths: { type: Number, required: true, min: 1, max: 36 },
    monthlyRent: { type: Number, required: true, min: 0 },
    depositAmount: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'declined', 'cancelled', 'completed'],
      default: 'pending',
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: ['unpaid', 'pending', 'paid', 'refunded'],
      default: 'unpaid',
    },
    providerNote: { type: String, trim: true, maxlength: 1000 },
  },
  { timestamps: true }
)

reservationSchema.index({ room: 1, status: 1, moveInDate: 1, moveOutDate: 1 })
reservationSchema.index({ student: 1, createdAt: -1 })

const Reservation = mongoose.model('Reservation', reservationSchema)
export default Reservation
