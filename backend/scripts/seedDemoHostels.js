import { randomBytes } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { deflateSync } from 'node:zlib'
import dotenv from 'dotenv'
import mongoose from 'mongoose'
import Hostel from '../models/hostel.js'
import Room from '../models/room.js'
import User from '../models/user.js'
import connectDB from '../config/db.js'
import { hostelImageDirectory } from '../config/hostelImageUpload.js'

const filename = fileURLToPath(import.meta.url)
const directory = path.dirname(filename)
dotenv.config({ path: path.resolve(directory, '../../.env') })

const demoProviderEmail = 'demo-provider@staymate.example.test'
const confirmFlag = '--confirm-demo-database'
const demoHostelSpecs = [
  {
    name: 'Peradeniya Student Hostel',
    slug: 'demo-peradeniya-student-hostel',
    city: 'Peradeniya',
    district: 'Kandy',
    area: 'Peradeniya',
    university: 'University of Peradeniya',
    description: 'A quiet sample stay with a shared study lounge and garden seating.',
    priceFrom: 18000,
    amenities: ['Wi-Fi', 'Study area', 'Laundry'],
    rooms: [
      { name: 'Twin Room', roomType: 'Twin sharing', capacity: 2, availableBeds: 2, pricePerMonth: 18000 },
      { name: 'Single Room', roomType: 'Single room', capacity: 1, availableBeds: 1, pricePerMonth: 28000 },
    ],
  },
  {
    name: 'Colombo Campus Residence',
    slug: 'demo-colombo-campus-residence',
    city: 'Colombo',
    district: 'Colombo',
    area: 'Colombo 03',
    university: 'University of Colombo',
    description: 'A city-style sample residence with a bright common room and secure entry.',
    priceFrom: 25000,
    amenities: ['Wi-Fi', 'Study area', 'Security'],
    rooms: [
      { name: 'Shared Room', roomType: 'Triple sharing', capacity: 3, availableBeds: 3, pricePerMonth: 25000 },
      { name: 'Private Room', roomType: 'Single room', capacity: 1, availableBeds: 1, pricePerMonth: 42000 },
    ],
  },
  {
    name: 'Moratuwa Campus Hostel',
    slug: 'demo-moratuwa-campus-hostel',
    city: 'Moratuwa',
    district: 'Colombo',
    area: 'Moratuwa',
    university: 'University of Moratuwa',
    description: 'A practical sample hostel with kitchen access and shared outdoor space.',
    priceFrom: 20000,
    amenities: ['Wi-Fi', 'Kitchen access', 'Laundry'],
    rooms: [
      { name: 'Triple Room', roomType: 'Triple sharing', capacity: 3, availableBeds: 3, pricePerMonth: 20000 },
      { name: 'Twin Room', roomType: 'Twin sharing', capacity: 2, availableBeds: 2, pricePerMonth: 30000 },
    ],
  },
  {
    name: 'Kandy City Student House',
    slug: 'demo-kandy-city-student-house',
    city: 'Kandy',
    district: 'Kandy',
    area: 'Kandy City',
    university: 'University of Peradeniya',
    description: 'A colorful sample home with a small reading nook and shared meals area.',
    priceFrom: 22000,
    amenities: ['Wi-Fi', 'Study area', 'Kitchen access'],
    rooms: [
      { name: 'Kandy Twin Room', roomType: 'Twin sharing', capacity: 2, availableBeds: 2, pricePerMonth: 22000 },
      { name: 'Kandy Single Room', roomType: 'Single room', capacity: 1, availableBeds: 1, pricePerMonth: 36000 },
    ],
  },
  {
    name: 'Galle Campus Boarding',
    slug: 'demo-galle-campus-boarding',
    city: 'Galle',
    district: 'Galle',
    area: 'Galle Town',
    university: 'University of Ruhuna',
    description: 'A breezy sample boarding house with a shared courtyard and bicycle space.',
    priceFrom: 23000,
    amenities: ['Wi-Fi', 'Laundry', 'Bicycle parking'],
    rooms: [
      { name: 'Galle Shared Room', roomType: 'Triple sharing', capacity: 3, availableBeds: 3, pricePerMonth: 23000 },
      { name: 'Galle Single Room', roomType: 'Single room', capacity: 1, availableBeds: 1, pricePerMonth: 38000 },
    ],
  },
  {
    name: 'Matara Student Lodge',
    slug: 'demo-matara-student-lodge',
    city: 'Matara',
    district: 'Matara',
    area: 'Nupe',
    university: 'University of Ruhuna',
    description: 'A relaxed sample lodge with a shaded garden and quiet study corners.',
    priceFrom: 21000,
    amenities: ['Wi-Fi', 'Garden', 'Study area'],
    rooms: [
      { name: 'Matara Twin Room', roomType: 'Twin sharing', capacity: 2, availableBeds: 2, pricePerMonth: 21000 },
      { name: 'Matara Single Room', roomType: 'Single room', capacity: 1, availableBeds: 1, pricePerMonth: 34000 },
    ],
  },
  {
    name: 'Jaffna Campus Hostel',
    slug: 'demo-jaffna-campus-hostel',
    city: 'Jaffna',
    district: 'Jaffna',
    area: 'Kokuvil',
    university: 'University of Jaffna',
    description: 'A welcoming sample hostel with shared dining space and a calm courtyard.',
    priceFrom: 19000,
    amenities: ['Wi-Fi', 'Study area', 'Shared dining'],
    rooms: [
      { name: 'Jaffna Twin Room', roomType: 'Twin sharing', capacity: 2, availableBeds: 2, pricePerMonth: 19000 },
      { name: 'Jaffna Single Room', roomType: 'Single room', capacity: 1, availableBeds: 1, pricePerMonth: 32000 },
    ],
  },
  {
    name: 'Batticaloa Student Residence',
    slug: 'demo-batticaloa-student-residence',
    city: 'Batticaloa',
    district: 'Batticaloa',
    area: 'Kallady',
    university: 'Eastern University of Sri Lanka',
    description: 'A simple sample residence with a breezy common area and laundry facilities.',
    priceFrom: 17000,
    amenities: ['Wi-Fi', 'Laundry', 'Common room'],
    rooms: [
      { name: 'Batticaloa Shared Room', roomType: 'Triple sharing', capacity: 3, availableBeds: 3, pricePerMonth: 17000 },
      { name: 'Batticaloa Single Room', roomType: 'Single room', capacity: 1, availableBeds: 1, pricePerMonth: 29000 },
    ],
  },
  {
    name: 'Kurunegala Campus Rooms',
    slug: 'demo-kurunegala-campus-rooms',
    city: 'Kurunegala',
    district: 'Kurunegala',
    area: 'Malkaduwawa',
    university: 'Wayamba University of Sri Lanka',
    description: 'A bright sample stay with furnished rooms and a shared kitchen corner.',
    priceFrom: 20000,
    amenities: ['Wi-Fi', 'Kitchen access', 'Study area'],
    rooms: [
      { name: 'Kurunegala Twin Room', roomType: 'Twin sharing', capacity: 2, availableBeds: 2, pricePerMonth: 20000 },
      { name: 'Kurunegala Single Room', roomType: 'Single room', capacity: 1, availableBeds: 1, pricePerMonth: 33000 },
    ],
  },
  {
    name: 'Nugegoda Student House',
    slug: 'demo-nugegoda-student-house',
    city: 'Nugegoda',
    district: 'Colombo',
    area: 'Nugegoda',
    university: 'University of Sri Jayewardenepura',
    description: 'A modern sample house with a common lounge and secure bicycle storage.',
    priceFrom: 26000,
    amenities: ['Wi-Fi', 'Security', 'Bicycle parking'],
    rooms: [
      { name: 'Nugegoda Twin Room', roomType: 'Twin sharing', capacity: 2, availableBeds: 2, pricePerMonth: 26000 },
      { name: 'Nugegoda Single Room', roomType: 'Single room', capacity: 1, availableBeds: 1, pricePerMonth: 42000 },
    ],
  },
  {
    name: 'Rajagiriya Student Residence',
    slug: 'demo-rajagiriya-student-residence',
    city: 'Rajagiriya',
    district: 'Colombo',
    area: 'Rajagiriya',
    university: 'University of Colombo',
    description: 'A spacious sample residence with shared dining and a small reading room.',
    priceFrom: 32000,
    amenities: ['Wi-Fi', 'Study area', 'Shared dining'],
    residenceType: 'Boarding house',
    rooms: [
      { name: 'Rajagiriya Twin Room', roomType: 'Twin sharing', capacity: 2, availableBeds: 2, pricePerMonth: 32000 },
      { name: 'Rajagiriya Single Room', roomType: 'Single room', capacity: 1, availableBeds: 1, pricePerMonth: 50000 },
    ],
  },
  {
    name: 'Dehiwala Campus Hostel',
    slug: 'demo-dehiwala-campus-hostel',
    city: 'Dehiwala',
    district: 'Colombo',
    area: 'Dehiwala',
    university: 'University of Sri Jayewardenepura',
    description: 'A friendly sample hostel with a shared kitchen and bright common room.',
    priceFrom: 28000,
    amenities: ['Wi-Fi', 'Kitchen access', 'Laundry'],
    genderPreference: 'Female students',
    rooms: [
      { name: 'Dehiwala Shared Room', roomType: 'Triple sharing', capacity: 3, availableBeds: 3, pricePerMonth: 28000 },
      { name: 'Dehiwala Single Room', roomType: 'Single room', capacity: 1, availableBeds: 1, pricePerMonth: 44000 },
    ],
  },
  {
    name: 'Kelaniya Student Boarding',
    slug: 'demo-kelaniya-student-boarding',
    city: 'Kelaniya',
    district: 'Gampaha',
    area: 'Dalugama',
    university: 'University of Kelaniya',
    description: 'A compact sample boarding house with furnished rooms and a study table.',
    priceFrom: 21000,
    amenities: ['Wi-Fi', 'Study area', 'Laundry'],
    rooms: [
      { name: 'Kelaniya Twin Room', roomType: 'Twin sharing', capacity: 2, availableBeds: 2, pricePerMonth: 21000 },
      { name: 'Kelaniya Single Room', roomType: 'Single room', capacity: 1, availableBeds: 1, pricePerMonth: 35000 },
    ],
  },
  {
    name: 'Gampaha Campus Lodge',
    slug: 'demo-gampaha-campus-lodge',
    city: 'Gampaha',
    district: 'Gampaha',
    area: 'Yakkala',
    university: 'University of Kelaniya',
    description: 'A peaceful sample lodge with garden seating and a shared pantry.',
    priceFrom: 19000,
    amenities: ['Wi-Fi', 'Garden', 'Kitchen access'],
    residenceType: 'Boarding house',
    rooms: [
      { name: 'Gampaha Shared Room', roomType: 'Triple sharing', capacity: 3, availableBeds: 3, pricePerMonth: 19000 },
      { name: 'Gampaha Single Room', roomType: 'Single room', capacity: 1, availableBeds: 1, pricePerMonth: 31000 },
    ],
  },
  {
    name: 'Anuradhapura Student House',
    slug: 'demo-anuradhapura-student-house',
    city: 'Anuradhapura',
    district: 'Anuradhapura',
    area: 'Mihintale Road',
    university: 'Rajarata University of Sri Lanka',
    description: 'A practical sample house with a quiet study room and secure entry.',
    priceFrom: 18000,
    amenities: ['Wi-Fi', 'Study area', 'Security'],
    rooms: [
      { name: 'Anuradhapura Twin Room', roomType: 'Twin sharing', capacity: 2, availableBeds: 2, pricePerMonth: 18000 },
      { name: 'Anuradhapura Single Room', roomType: 'Single room', capacity: 1, availableBeds: 1, pricePerMonth: 30000 },
    ],
  },
  {
    name: 'Badulla Campus Hostel',
    slug: 'demo-badulla-campus-hostel',
    city: 'Badulla',
    district: 'Badulla',
    area: 'Hingurugamuwa',
    university: 'Uva Wellassa University',
    description: 'A cozy sample hostel with shared dining and a leafy outdoor corner.',
    priceFrom: 20000,
    amenities: ['Wi-Fi', 'Shared dining', 'Garden'],
    genderPreference: 'Male students',
    rooms: [
      { name: 'Badulla Twin Room', roomType: 'Twin sharing', capacity: 2, availableBeds: 2, pricePerMonth: 20000 },
      { name: 'Badulla Single Room', roomType: 'Single room', capacity: 1, availableBeds: 1, pricePerMonth: 33000 },
    ],
  },
  {
    name: 'Trincomalee Campus Boarding',
    slug: 'demo-trincomalee-campus-boarding',
    city: 'Trincomalee',
    district: 'Trincomalee',
    area: 'Nilaveli Road',
    university: 'Eastern University of Sri Lanka',
    description: 'A light-filled sample boarding stay with shared lounge and laundry space.',
    priceFrom: 22000,
    amenities: ['Wi-Fi', 'Laundry', 'Common room'],
    rooms: [
      { name: 'Trincomalee Shared Room', roomType: 'Triple sharing', capacity: 3, availableBeds: 3, pricePerMonth: 22000 },
      { name: 'Trincomalee Single Room', roomType: 'Single room', capacity: 1, availableBeds: 1, pricePerMonth: 36000 },
    ],
  },
  {
    name: 'Ratnapura Student Hostel',
    slug: 'demo-ratnapura-student-hostel',
    city: 'Ratnapura',
    district: 'Ratnapura',
    area: 'Ratnapura Town',
    university: 'Sabaragamuwa University of Sri Lanka',
    description: 'A simple sample hostel with covered study space and secure bicycle parking.',
    priceFrom: 19000,
    amenities: ['Wi-Fi', 'Study area', 'Bicycle parking'],
    rooms: [
      { name: 'Ratnapura Twin Room', roomType: 'Twin sharing', capacity: 2, availableBeds: 2, pricePerMonth: 19000 },
      { name: 'Ratnapura Single Room', roomType: 'Single room', capacity: 1, availableBeds: 1, pricePerMonth: 31000 },
    ],
  },
  {
    name: 'Vavuniya Student Residence',
    slug: 'demo-vavuniya-student-residence',
    city: 'Vavuniya',
    district: 'Vavuniya',
    area: 'Vavuniya Town',
    university: 'University of Vavuniya',
    description: 'A calm sample residence with a courtyard and shared kitchen facilities.',
    priceFrom: 18000,
    amenities: ['Wi-Fi', 'Kitchen access', 'Courtyard'],
    rooms: [
      { name: 'Vavuniya Shared Room', roomType: 'Triple sharing', capacity: 3, availableBeds: 3, pricePerMonth: 18000 },
      { name: 'Vavuniya Single Room', roomType: 'Single room', capacity: 1, availableBeds: 1, pricePerMonth: 30000 },
    ],
  },
  {
    name: 'Ampara Campus Hostel',
    slug: 'demo-ampara-campus-hostel',
    city: 'Ampara',
    district: 'Ampara',
    area: 'Sammanthurai',
    university: 'South Eastern University of Sri Lanka',
    description: 'A welcoming sample hostel with furnished rooms and a bright shared lounge.',
    priceFrom: 17000,
    amenities: ['Wi-Fi', 'Study area', 'Shared dining'],
    rooms: [
      { name: 'Ampara Twin Room', roomType: 'Twin sharing', capacity: 2, availableBeds: 2, pricePerMonth: 17000 },
      { name: 'Ampara Single Room', roomType: 'Single room', capacity: 1, availableBeds: 1, pricePerMonth: 29000 },
    ],
  },
]
const demoHostels = demoHostelSpecs.map((hostel) => ({
  ...hostel,
  description: `ONLY. ${hostel.description} Illustrative test content, not a real accommodation offer.`,
  address: {
    line1: `${hostel.area} Road`,
    city: hostel.city,
    district: hostel.district,
    area: hostel.area,
    university: hostel.university,
  },
  residenceType: hostel.residenceType || 'Student hostel',
  genderPreference: hostel.genderPreference || 'Mixed residence',
  images: [`/uploads/hostels/${hostel.slug}.png`],
}))

function hslToRgb(hue, saturation, lightness) {
  const s = saturation / 100
  const l = lightness / 100
  const chroma = (1 - Math.abs(2 * l - 1)) * s
  const huePart = hue / 60
  const second = chroma * (1 - Math.abs((huePart % 2) - 1))
  const match = l - chroma / 2
  const rgb = huePart < 1 ? [chroma, second, 0]
    : huePart < 2 ? [second, chroma, 0]
      : huePart < 3 ? [0, chroma, second]
        : huePart < 4 ? [0, second, chroma]
          : huePart < 5 ? [second, 0, chroma]
            : [chroma, 0, second]
  return rgb.map((value) => Math.round((value + match) * 255))
}

function pngChunk(type, data) {
  const typeBytes = Buffer.from(type)
  const chunk = Buffer.alloc(12 + data.length)
  chunk.writeUInt32BE(data.length, 0)
  typeBytes.copy(chunk, 4)
  data.copy(chunk, 8)

  let crc = 0xffffffff
  for (const byte of chunk.subarray(4, 8 + data.length)) {
    crc ^= byte
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0)
    }
  }
  chunk.writeUInt32BE((crc ^ 0xffffffff) >>> 0, 8 + data.length)
  return chunk
}

function makeDemoImage(variant) {
  const width = 480
  const height = 320
  const hue = (variant * 47 + 28) % 360
  const skyTop = hslToRgb((hue + 190) % 360, 48, 89)
  const skyBottom = hslToRgb((hue + 190) % 360, 55, 72)
  const wall = hslToRgb(hue, 32, 78)
  const roof = hslToRgb((hue + 350) % 360, 58, 38)
  const window = hslToRgb((hue + 185) % 360, 62, 34)
  const ground = hslToRgb((hue + 108) % 360, 38, 55)
  const foliage = hslToRgb((hue + 112) % 360, 42, 34)
  const door = hslToRgb((hue + 15) % 360, 50, 34)
  const sun = [255, 239, 177]
  const stride = width * 4 + 1
  const pixels = Buffer.alloc(stride * height)

  for (let y = 0; y < height; y += 1) {
    const row = y * stride
    pixels[row] = 0
    for (let x = 0; x < width; x += 1) {
      const ratio = Math.min(y / 260, 1)
      let color = skyTop.map((start, channel) =>
        Math.round(start + (skyBottom[channel] - start) * ratio))

      if (y >= 260) color = ground
      if ((x - 392) ** 2 + (y - 66) ** 2 < 28 ** 2 && y < 260) color = sun

      const leftTree = (x - 77) ** 2 + (y - 218) ** 2 < 48 ** 2
      const rightTree = (x - 414) ** 2 + (y - 215) ** 2 < 54 ** 2
      const treeTrunk = ((x >= 69 && x <= 84) || (x >= 406 && x <= 422)) && y >= 220 && y <= 270
      if ((leftTree || rightTree) && y < 260) color = foliage
      if (treeTrunk) color = door

      const roofHalfWidth = (y - 92) * 1.65
      if (y >= 92 && y <= 160 && x >= 240 - roofHalfWidth && x <= 240 + roofHalfWidth) {
        color = roof
      }
      if (x >= 140 && x <= 340 && y >= 158 && y <= 276) color = wall

      const leftWindow = x >= 166 && x <= 207 && y >= 184 && y <= 218
      const rightWindow = x >= 273 && x <= 314 && y >= 184 && y <= 218
      const lowerWindow = x >= 166 && x <= 207 && y >= 233 && y <= 253
      if (leftWindow || rightWindow || lowerWindow) color = window
      if (x >= 222 && x <= 258 && y >= 226 && y <= 276) color = door

      const offset = row + 1 + x * 4
      pixels[offset] = color[0]
      pixels[offset + 1] = color[1]
      pixels[offset + 2] = color[2]
      pixels[offset + 3] = 255
    }
  }

  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  header[8] = 8
  header[9] = 6
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', header),
    pngChunk('IDAT', deflateSync(pixels)),
    pngChunk('IEND', Buffer.alloc(0)),
  ])
}

async function writeDemoImages() {
  await mkdir(hostelImageDirectory, { recursive: true })
  for (const [index, hostel] of demoHostels.entries()) {
    const imagePath = path.join(hostelImageDirectory, `${hostel.slug}.png`)
    await writeFile(imagePath, makeDemoImage(index))
  }
}

async function getDemoProvider() {
  const existing = await User.findOne({ email: demoProviderEmail })
  if (existing) {
    if (
      existing.role !== 'Provider' ||
      existing.status !== 'active' ||
      existing.providerVerificationStatus !== 'approved'
    ) {
      throw new Error(`Existing ${demoProviderEmail} account is not an active, approved provider`)
    }
    return existing
  }

  return User.create({
    name: 'StayMate Demo Provider',
    email: demoProviderEmail,
    password: randomBytes(32).toString('base64url'),
    role: 'Provider',
    providerVerificationStatus: 'approved',
  })
}

async function seedHostel(provider, data) {
  let hostel = await Hostel.findOne({ slug: data.slug })
  if (hostel && hostel.provider.toString() !== provider._id.toString()) {
    throw new Error(`Refusing to overwrite hostel slug owned by another provider: ${data.slug}`)
  }

  const hostelData = {
    provider: provider._id,
    name: data.name,
    slug: data.slug,
    description: data.description,
    address: data.address,
    residenceType: data.residenceType,
    genderPreference: data.genderPreference,
    priceFrom: data.priceFrom,
    amenities: data.amenities,
    images: data.images,
    status: 'approved',
  }

  if (hostel) {
    Object.assign(hostel, hostelData)
    await hostel.save()
  } else {
    hostel = await Hostel.create(hostelData)
  }

  let createdRooms = 0
  for (const roomData of data.rooms) {
    const existingRoom = await Room.findOne({ hostel: hostel._id, name: roomData.name })
    if (existingRoom) {
      if (existingRoom.provider.toString() !== provider._id.toString()) {
        throw new Error(`Refusing to overwrite room owned by another provider: ${roomData.name}`)
      }
      continue
    }

    await Room.create({
      ...roomData,
      hostel: hostel._id,
      provider: provider._id,
      bathroom: 'Shared',
      status: 'available',
    })
    createdRooms += 1
  }

  return { roomsCreated: createdRooms, name: data.name }
}

async function main() {
  if (!process.argv.includes(confirmFlag)) {
    throw new Error(`Refusing to seed a database without ${confirmFlag}`)
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Demo data cannot be seeded when NODE_ENV=production')
  }

  await connectDB()
  await writeDemoImages()
  const provider = await getDemoProvider()
  const results = []
  for (const hostel of demoHostels) {
    results.push(await seedHostel(provider, hostel))
  }

  const hostelIds = await Hostel.find({
    provider: provider._id,
    slug: { $in: demoHostels.map(({ slug }) => slug) },
  }).distinct('_id')
  const [hostelCount, roomCount] = await Promise.all([
    Hostel.countDocuments({ provider: provider._id, _id: { $in: hostelIds } }),
    Room.countDocuments({ provider: provider._id, hostel: { $in: hostelIds } }),
  ])
  console.log(`Demo seed verified: ${hostelCount} hostels and ${roomCount} rooms.`)
  for (const result of results) {
    console.log(`${result.name}: ${result.roomsCreated} room(s) added`)
  }
}

try {
  await main()
} catch (error) {
  console.error('Demo hostel seed failed:', error.message)
  process.exitCode = 1
} finally {
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect()
}
