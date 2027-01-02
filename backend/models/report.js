import mongoose from 'mongoose'

const reportSchema = new mongoose.Schema(
  {
    targetType: {
      type: String,
      enum: ['hostel'],
      required: true,
    },
    target: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hostel',
      required: true,
      index: true,
    },
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    category: {
      type: String,
      enum: ['inaccurate_listing', 'safety_concern', 'fraud', 'other'],
      required: true,
    },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    status: {
      type: String,
      enum: ['open', 'handled'],
      default: 'open',
      index: true,
    },
    handledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    handledAt: Date,
    resolutionNote: { type: String, trim: true, maxlength: 1000 },
  },
  { timestamps: true }
)

reportSchema.index({ status: 1, createdAt: -1 })

const Report = mongoose.model('Report', reportSchema)
export default Report
