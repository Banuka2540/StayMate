import mongoose from 'mongoose'

const adminBootstrapSchema = new mongoose.Schema(
  {
    _id: { type: String, default: 'initial-admin' },
    completedAt: { type: Date, default: Date.now },
  },
  { versionKey: false }
)

const AdminBootstrap = mongoose.models.AdminBootstrap
  || mongoose.model('AdminBootstrap', adminBootstrapSchema)

export default AdminBootstrap
