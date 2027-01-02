import mongoose from 'mongoose'

const roomSchema = new mongoose.Schema(
  {
    hostel: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hostel',
      required: true,
      index: true,
    },
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    roomType: {
      type: String,
      enum: ['Single room', 'Twin sharing', 'Triple sharing'],
      required: true,
    },
    capacity: { type: Number, required: true, min: 1, max: 12 },
    availableBeds: { type: Number, required: true, min: 0, max: 12 },
    reservationVersion: { type: Number, default: 0, select: false },
    pricePerMonth: { type: Number, required: true, min: 1, max: 10000000 },
    bathroom: {
      type: String,
      enum: ['Private', 'Shared'],
      default: 'Shared',
    },
    status: {
      type: String,
      enum: ['available', 'maintenance'],
      default: 'available',
    },
  },
  { timestamps: true }
)

roomSchema.index({ hostel: 1, status: 1, pricePerMonth: 1 })

const Room = mongoose.model('Room', roomSchema)
export default Room
