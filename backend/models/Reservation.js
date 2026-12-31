import mongoose from "mongoose";

const reservationSchema = new mongoose.Schema(
    {
        student: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            index: true
        },

        studentName: {
            type: String,
            required: [true, "Student name is required"],
            trim: true
        },

        studentEmail: {
            type: String,
            trim: true
        },

        studentIdNumber: {
            type: String,
            trim: true
        },

        hostel: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Hostel",
            index: true
        },

        hostelName: {
            type: String,
            required: [true, "Hostel name is required"],
            trim: true
        },

        roomId: {
            type: String,
            trim: true
        },

        roomType: {
            type: String,
            required: [true, "Room type is required"],
            trim: true
        },

        moveInDate: {
            type: Date,
            required: [true, "Move-in date is required"]
        },

        durationMonths: {
            type: Number,
            default: 6,
            min: 1
        },

        monthlyRent: {
            type: Number,
            required: [true, "Monthly rent is required"],
            min: 1
        },

        advanceAmount: {
            type: Number,
            required: [true, "Advance amount is required"],
            min: 0
        },

        status: {
            type: String,
            enum: ["Pending", "Confirmed", "Cancelled", "Completed"],
            default: "Pending",
            index: true
        },

        note: {
            type: String,
            trim: true
        }
    },
    { timestamps: true }
);

reservationSchema.index({ status: 1, createdAt: -1 });

const Reservation = mongoose.model("Reservation", reservationSchema);

export default Reservation;
