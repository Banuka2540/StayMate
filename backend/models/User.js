import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
    {
        name:{
            type: String,
            required: true,
            trim: true,
            minlength: 2,
            maxlength: 100,
        },
        role: {
            type: String,
            enum: ["User", "Admin", "Provider"],
            default: "User",
            required: true,
        },
        providerVerificationStatus: {
            type: String,
            enum: ["pending", "approved", "rejected"],
            default: function () {
                return this.role === "Provider" ? "pending" : undefined;
            },
        },
        email:{
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
            maxlength: 254,
        },
        password:{
            type: String,
            required: true,
            minlength: 8,
            select: false,
        },
        phone: { type: String, trim: true, maxlength: 30 },
        university: { type: String, trim: true, maxlength: 160 },
        studentId: { type: String, trim: true, maxlength: 80 },
        status: {
            type: String,
            enum: ["active", "suspended"],
            default: "active",
        },
    },
    { timestamps: true }
)

userSchema.pre("save", async function () {
    if (this.isModified("password")) {
        this.password = await bcrypt.hash(this.password, 12);
    }
});

userSchema.methods.comparePassword = function (candidatePassword) {
    return bcrypt.compare(candidatePassword, this.password);
};

const User = mongoose.model("User", userSchema);
export default User;