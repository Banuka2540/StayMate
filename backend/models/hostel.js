import mongoose from 'mongoose'

const addressSchema = new mongoose.Schema(
  {
    line1: { type: String, required: true, trim: true, maxlength: 200 },
    city: { type: String, required: true, trim: true, maxlength: 100 },
    district: { type: String, trim: true, maxlength: 100 },
    area: { type: String, trim: true, maxlength: 100 },
    university: { type: String, trim: true, maxlength: 160 },
  },
  { _id: false }
)

const hostelSchema = new mongoose.Schema(
  {
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 160 },
    slug: { type: String, required: true, unique: true, index: true },
    description: { type: String, required: true, trim: true, maxlength: 4000 },
    address: { type: addressSchema, required: true },
    residenceType: {
      type: String,
      enum: ['Student hostel', 'Boarding house', 'Apartment'],
      default: 'Student hostel',
    },
    genderPreference: {
      type: String,
      enum: ['Female students', 'Male students', 'Mixed residence'],
      default: 'Mixed residence',
    },
    priceFrom: { type: Number, required: true, min: 1, max: 10000000 },
    amenities: [{ type: String, trim: true, maxlength: 80 }],
    images: [{ type: String, trim: true, maxlength: 1000 }],
    status: {
      type: String,
      enum: ['draft', 'pending', 'approved', 'rejected', 'suspended'],
      default: 'draft',
      index: true,
    },
    reviewNote: { type: String, trim: true, maxlength: 1000 },
    rating: { type: Number, min: 0, max: 5, default: 0 },
    reviewCount: { type: Number, min: 0, default: 0 },
  },
  { timestamps: true }
)

hostelSchema.index({ status: 1, priceFrom: 1, 'address.area': 1 })

const Hostel = mongoose.model('Hostel', hostelSchema)
export default Hostel
