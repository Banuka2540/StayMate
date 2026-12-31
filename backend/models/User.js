import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, "Name is required"],
            trim: true
        },

        email: {
            type: String,
            required: [true, "Email is required"],
            unique: true,
            lowercase: true,
            trim: true
        },

        password: {
            type: String,
            required: [true, "Password is required"]
        },

        phone: {
            type: String,
            trim: true
        },

        role: {
            type: String,
            enum: ["User", "Student", "Provider", "Admin"],
            default: "Student",
            required: true
        },

        // Providers start as Pending so Admin can approve/reject (FR21)
        status: {
            type: String,
            enum: ["Pending", "Approved", "Rejected", "Suspended"],
            default: function () {
                return this.role === "Provider" ? "Pending" : "Approved";
            },
            index: true
        },

        university: {
            type: String,
            trim: true
        },

        studentId: {
            type: String,
            trim: true
        },

        businessName: {
            type: String,
            trim: true
        },

        approvalNote: {
            type: String,
            trim: true
        },

        approvedAt: {
            type: Date
        }
    },
    { timestamps: true }
);

// Hash password before saving when modified
userSchema.pre("save", async function () {
    if (!this.isModified("password")) {
        return;
    }
    this.password = await bcrypt.hash(this.password, 10);
});

userSchema.index({ role: 1, status: 1 });

const User = mongoose.model("User", userSchema);

export default User;
