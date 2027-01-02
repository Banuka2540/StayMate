import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import connectDB from './config/db.js'
import mongoose from 'mongoose'

const filename = fileURLToPath(import.meta.url)
const directory = path.dirname(filename)
dotenv.config({ path: path.resolve(directory, '../.env') })
const { default: app } = await import('./app.js')

const port = Number(process.env.PORT) || 5000

try {
  await connectDB()
  const server = app.listen(port, '0.0.0.0', () => {
    console.log(`StayMate API listening on port ${port}`)
  })

  const shutdown = (signal) => {
    console.log(`${signal} received; closing server`)
    server.close(async (error) => {
      if (error) {
        console.error('Error closing HTTP server:', error)
        process.exitCode = 1
      }
      await mongoose.disconnect()
    })
  }
  process.once('SIGINT', () => shutdown('SIGINT'))
  process.once('SIGTERM', () => shutdown('SIGTERM'))
} catch (error) {
  console.error('Server startup failed:', error)
  process.exitCode = 1
}
