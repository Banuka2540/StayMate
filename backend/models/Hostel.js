import mongoose from "mongoose";

const roomSchema = new mongoose.Schema(
    {
        roomNumber: {
            type: String,
            trim: true
        },
        roomType: {
            type: String,
            enum: ["Single room", "Twin sharing", "Triple sharing", "Dormitory"],
            required: [true, "Room type is required"]
        },
        capacity: {
            type: Number,
            required: true,
            min: 1
        },
        availableBeds: {
            type: Number,
            required: true,
            min: 0
        },
        monthlyPrice: {
            type: Number,
            required: [true, "Monthly price is required"],
            min: 1
        },
        status: {
            type: String,
            enum: ["Available", "Full", "Maintenance"],
            default: "Available"
        }
    },
    { _id: true }
);

const hostelSchema = new mongoose.Schema(
    {
        provider: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            index: true
        },

        providerName: {
            type: String,
            trim: true,
            default: "Hostel Provider"
        },

        name: {
            type: String,
            required: [true, "Hostel name is required"],
            trim: true
        },

        description: {
            type: String,
            trim: true,
            default: "Student accommodation near university campus."
        },

        address: {
            type: String,
            required: [true, "Address is required"],
            trim: true
        },

        city: {
            type: String,
            required: [true, "City or location is required"],
            trim: true
        },

        distanceLabel: {
            type: String,
            trim: true,
            default: "10 min to University of Sabaragamuwa"
        },

        distanceKm: {
            type: Number,
            default: 2.0,
            min: 0
        },

        genderType: {
            type: String,
            enum: ["Female students", "Male students", "Mixed residence"],
            default: "Mixed residence"
        },

        facilities: {
            wifi: { type: Boolean, default: true },
            bath: { type: Boolean, default: true },
            kitchen: { type: Boolean, default: true },
            security: { type: Boolean, default: true }
        },

        images: {
            type: [String],
            default: []
        },

        rooms: {
            type: [roomSchema],
            default: []
        },

        startingPrice: {
            type: Number,
            default: 10000,
            min: 0
        },

        latitude: {
            type: Number
        },

        longitude: {
            type: Number
        },

        rating: {
            type: Number,
            default: 4.8,
            min: 0,
            max: 5
        },

        // Admin listing approval status (FR22)
        // Only "Approved" listings are visible in public student search
        status: {
            type: String,
            enum: ["Pending", "Approved", "Rejected"],
            default: "Pending",
            index: true
        },

        approvalNote: {
            type: String,
            trim: true
        },

        reviewedAt: {
            type: Date
        }
    },
    { timestamps: true }
);

hostelSchema.index({ status: 1, city: 1 });
hostelSchema.index({ name: "text", city: "text", address: "text" });

const Hostel = mongoose.model("Hostel", hostelSchema);

export default Hostel;
