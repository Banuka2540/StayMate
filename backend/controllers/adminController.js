import mongoose from "mongoose";
import User from "../models/User.js";
import Hostel from "../models/Hostel.js";
import Reservation from "../models/Reservation.js";
import Payment from "../models/Payment.js";
import Notification from "../models/Notification.js";
import ContentReport from "../models/ContentReport.js";
import {
    notifyListingApprovalEvent,
    notifyReservationEvent,
    sendNotification
} from "../services/notificationService.js";
import { seedStayMateDemoData } from "../services/seedService.js";

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const escapeRegex = (str) => str.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// @desc   Admin dashboard live counts (Day 2: Connect dashboard counts to real DB data)
// @route  GET /api/admin/overview
export const getAdminOverview = async (req, res) => {
    try {
        const [
            studentCount,
            providerCountsAgg,
            hostelCountsAgg,
            reservationCountsAgg,
            paymentAgg,
            openReportsCount,
            unreadAdminNotifs,
            recentHostels,
            recentReservations
        ] = await Promise.all([
            User.countDocuments({ role: { $in: ["Student", "User"] } }),
            User.aggregate([
                { $match: { role: "Provider" } },
                { $group: { _id: "$status", count: { $sum: 1 } } }
            ]),
            Hostel.aggregate([
                { $group: { _id: "$status", count: { $sum: 1 } } }
            ]),
            Reservation.aggregate([
                { $group: { _id: "$status", count: { $sum: 1 } } }
            ]),
            Payment.aggregate([
                {
                    $group: {
                        _id: null,
                        totalCollected: { $sum: { $cond: [{ $eq: ["$status", "Paid"] }, "$amount", 0] } },
                        paidCount: { $sum: { $cond: [{ $eq: ["$status", "Paid"] }, 1, 0] } },
                        failedCount: { $sum: { $cond: [{ $eq: ["$status", "Failed"] }, 1, 0] } },
                        refundedCount: { $sum: { $cond: [{ $eq: ["$status", "Refunded"] }, 1, 0] } }
                    }
                }
            ]),
            ContentReport.countDocuments({ status: { $in: ["Pending", "Under Review"] } }),
            Notification.countDocuments({ recipientRole: "Admin", isRead: false }),
            Hostel.find().sort({ createdAt: -1 }).limit(5).select("name city status providerName startingPrice createdAt"),
            Reservation.find().sort({ createdAt: -1 }).limit(5).select("studentName hostelName roomType monthlyRent status moveInDate createdAt")
        ]);

        const mapCounts = (rows, keys) => {
            const out = { total: 0 };
            for (const k of keys) out[k] = 0;
            for (const r of rows) {
                const key = r._id || "Pending";
                out[key] = (out[key] || 0) + r.count;
                out.total += r.count;
            }
            return out;
        };

        res.status(200).json({
            success: true,
            stats: {
                students: studentCount,
                providers: mapCounts(providerCountsAgg, ["Pending", "Approved", "Rejected", "Suspended"]),
                hostels: mapCounts(hostelCountsAgg, ["Pending", "Approved", "Rejected"]),
                reservations: mapCounts(reservationCountsAgg, ["Pending", "Confirmed", "Cancelled", "Completed"]),
                payments: paymentAgg[0] || {
                    totalCollected: 0,
                    paidCount: 0,
                    failedCount: 0,
                    refundedCount: 0
                },
                openReports: openReportsCount,
                unreadNotifications: unreadAdminNotifs
            },
            recentHostels,
            recentReservations
        });
    } catch (error) {
        console.error("ADMIN OVERVIEW ERROR:", error);
        res.status(500).json({ success: false, message: "Could not load admin dashboard overview" });
    }
};

// @desc   List registered users (FR20)
// @route  GET /api/admin/users
export const getAllUsers = async (req, res) => {
    try {
        const { role, status, search } = req.query;
        const page = Math.max(1, Number(req.query.page) || 1);
        const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));

        const filter = {};
        if (role && role !== "All") {
            filter.role = role === "Student" ? { $in: ["Student", "User"] } : role;
        }
        if (status && status !== "All") filter.status = status;
        if (search && search.trim()) {
            const safe = escapeRegex(search);
            filter.$or = [
                { name: { $regex: safe, $options: "i" } },
                { email: { $regex: safe, $options: "i" } },
                { university: { $regex: safe, $options: "i" } },
                { businessName: { $regex: safe, $options: "i" } }
            ];
        }

        const [users, total, roleAgg] = await Promise.all([
            User.find(filter)
                .select("-password")
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit),
            User.countDocuments(filter),
            User.aggregate([{ $group: { _id: "$role", count: { $sum: 1 } } }])
        ]);

        const countsByRole = {};
        for (const r of roleAgg) countsByRole[r._id] = r.count;

        res.status(200).json({
            success: true,
            count: users.length,
            total,
            page,
            pages: Math.max(1, Math.ceil(total / limit)),
            countsByRole,
            users
        });
    } catch (error) {
        console.error("ADMIN GET USERS ERROR:", error);
        res.status(500).json({ success: false, message: "Could not load registered users" });
    }
};

// @desc   Update user status or role (FR20)
// @route  PATCH /api/admin/users/:id/status
export const updateUserStatus = async (req, res) => {
    try {
        const { status, role, approvalNote } = req.body;
        if (!isValidId(req.params.id)) {
            return res.status(400).json({ success: false, message: "Invalid user id" });
        }

        const user = await User.findById(req.params.id).select("-password");
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        if (status) {
            if (!["Pending", "Approved", "Rejected", "Suspended"].includes(status)) {
                return res.status(400).json({ success: false, message: "Invalid user status" });
            }
            user.status = status;
            if (status === "Approved") user.approvedAt = new Date();
        }

        if (role) {
            if (!["User", "Student", "Provider", "Admin"].includes(role)) {
                return res.status(400).json({ success: false, message: "Invalid user role" });
            }
            user.role = role;
        }

        if (approvalNote !== undefined) user.approvalNote = approvalNote;
        await user.save();

        if (status) {
            await sendNotification({
                recipient: user._id,
                recipientRole: user.role === "Provider" ? "Provider" : user.role === "Admin" ? "Admin" : "Student",
                title: `Account status updated: ${status}`,
                message: approvalNote
                    ? `Your StayMate account status is now ${status}. Note: ${approvalNote}`
                    : `Your StayMate account status has been updated to ${status} by an administrator.`,
                type: "system",
                priority: status === "Suspended" || status === "Rejected" ? "high" : "normal",
                actionUrl: "/notifications",
                relatedEntity: { entityType: "User", entityId: String(user._id), label: user.name }
            });
        }

        res.status(200).json({ success: true, message: "User updated", user });
    } catch (error) {
        console.error("ADMIN UPDATE USER ERROR:", error);
        res.status(500).json({ success: false, message: "Could not update user" });
    }
};

// @desc   Delete registered user (FR20)
// @route  DELETE /api/admin/users/:id
export const deleteUser = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) {
            return res.status(400).json({ success: false, message: "Invalid user id" });
        }
        const deleted = await User.findByIdAndDelete(req.params.id);
        if (!deleted) {
            return res.status(404).json({ success: false, message: "User not found" });
        }
        res.status(200).json({ success: true, message: `User ${deleted.name} removed` });
    } catch (error) {
        console.error("ADMIN DELETE USER ERROR:", error);
        res.status(500).json({ success: false, message: "Could not delete user" });
    }
};

// @desc   List hostel providers for approval (FR21)
// @route  GET /api/admin/providers
export const getProviders = async (req, res) => {
    try {
        const { status, search } = req.query;
        const filter = { role: "Provider" };
        if (status && status !== "All") filter.status = status;
        if (search && search.trim()) {
            const safe = escapeRegex(search);
            filter.$or = [
                { name: { $regex: safe, $options: "i" } },
                { email: { $regex: safe, $options: "i" } },
                { businessName: { $regex: safe, $options: "i" } }
            ];
        }

        const [providers, statusAgg] = await Promise.all([
            User.find(filter).select("-password").sort({ createdAt: -1 }),
            User.aggregate([
                { $match: { role: "Provider" } },
                { $group: { _id: "$status", count: { $sum: 1 } } }
            ])
        ]);

        const countsByStatus = { Pending: 0, Approved: 0, Rejected: 0, Suspended: 0 };
        for (const s of statusAgg) countsByStatus[s._id] = s.count;

        res.status(200).json({ success: true, count: providers.length, countsByStatus, providers });
    } catch (error) {
        console.error("ADMIN GET PROVIDERS ERROR:", error);
        res.status(500).json({ success: false, message: "Could not load hostel providers" });
    }
};

// @desc   Approve or reject a hostel provider (FR21 + Day 3 provider approval notifications)
// @route  PATCH /api/admin/providers/:id/approval
export const approveOrRejectProvider = async (req, res) => {
    try {
        const { status, approvalNote } = req.body;
        if (!isValidId(req.params.id)) {
            return res.status(400).json({ success: false, message: "Invalid provider id" });
        }
        if (!["Approved", "Rejected", "Pending"].includes(status)) {
            return res.status(400).json({ success: false, message: "Status must be Approved, Rejected, or Pending" });
        }

        const provider = await User.findOne({ _id: req.params.id, role: "Provider" }).select("-password");
        if (!provider) {
            return res.status(404).json({ success: false, message: "Hostel provider not found" });
        }

        provider.status = status;
        if (approvalNote !== undefined) provider.approvalNote = approvalNote;
        if (status === "Approved") provider.approvedAt = new Date();
        await provider.save();

        await sendNotification({
            recipient: provider._id,
            recipientRole: "Provider",
            title:
                status === "Approved"
                    ? "Your hostel provider account is approved"
                    : status === "Rejected"
                      ? "Provider verification needs attention"
                      : "Provider account moved back to review",
            message:
                status === "Approved"
                    ? `Welcome to StayMate, ${provider.name}! You can now publish hostel listings and manage rooms.`
                    : `Your provider verification was marked as ${status}.${approvalNote ? ` Note: ${approvalNote}` : ""}`,
            type: "listing_approval",
            priority: "high",
            actionUrl: "/notifications",
            relatedEntity: { entityType: "User", entityId: String(provider._id), label: provider.name },
            metadata: { status, approvalNote }
        });

        res.status(200).json({
            success: true,
            message: `Provider ${provider.name} marked as ${status}`,
            provider
        });
    } catch (error) {
        console.error("ADMIN PROVIDER APPROVAL ERROR:", error);
        res.status(500).json({ success: false, message: "Could not update provider approval" });
    }
};

// @desc   List all hostel listings for admin review (FR22)
// @route  GET /api/admin/hostels
export const getAdminHostels = async (req, res) => {
    try {
        const { status, search } = req.query;
        const filter = {};
        if (status && status !== "All") filter.status = status;
        if (search && search.trim()) {
            const safe = escapeRegex(search);
            filter.$or = [
                { name: { $regex: safe, $options: "i" } },
                { city: { $regex: safe, $options: "i" } },
                { address: { $regex: safe, $options: "i" } },
                { providerName: { $regex: safe, $options: "i" } }
            ];
        }

        const [hostels, statusAgg] = await Promise.all([
            Hostel.find(filter).sort({ createdAt: -1 }),
            Hostel.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }])
        ]);

        const countsByStatus = { Pending: 0, Approved: 0, Rejected: 0 };
        for (const s of statusAgg) countsByStatus[s._id] = s.count;

        res.status(200).json({ success: true, count: hostels.length, countsByStatus, hostels });
    } catch (error) {
        console.error("ADMIN GET HOSTELS ERROR:", error);
        res.status(500).json({ success: false, message: "Could not load hostel listings" });
    }
};

// @desc   Approve or reject a hostel listing (FR22 + Day 3 listing approval notifications)
// @route  PATCH /api/admin/hostels/:id/approval
export const approveOrRejectHostel = async (req, res) => {
    try {
        const { status, approvalNote } = req.body;
        if (!isValidId(req.params.id)) {
            return res.status(400).json({ success: false, message: "Invalid hostel id" });
        }
        if (!["Approved", "Rejected", "Pending"].includes(status)) {
            return res.status(400).json({ success: false, message: "Status must be Approved, Rejected, or Pending" });
        }

        const hostel = await Hostel.findById(req.params.id);
        if (!hostel) {
            return res.status(404).json({ success: false, message: "Hostel listing not found" });
        }

        hostel.status = status;
        if (approvalNote !== undefined) hostel.approvalNote = approvalNote;
        hostel.reviewedAt = new Date();
        await hostel.save();

        await notifyListingApprovalEvent({
            providerId: hostel.provider ? String(hostel.provider) : undefined,
            hostelName: hostel.name,
            hostelId: String(hostel._id),
            status,
            reason: approvalNote
        });

        res.status(200).json({
            success: true,
            message: `${hostel.name} marked as ${status}`,
            hostel
        });
    } catch (error) {
        console.error("ADMIN HOSTEL APPROVAL ERROR:", error);
        res.status(500).json({ success: false, message: "Could not update hostel approval" });
    }
};

// @desc   Monitor all reservations (FR23 + Day 3)
// @route  GET /api/admin/reservations
export const getAdminReservations = async (req, res) => {
    try {
        const { status, search } = req.query;
        const page = Math.max(1, Number(req.query.page) || 1);
        const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));

        const filter = {};
        if (status && status !== "All") filter.status = status;
        if (search && search.trim()) {
            const safe = escapeRegex(search);
            filter.$or = [
                { studentName: { $regex: safe, $options: "i" } },
                { studentEmail: { $regex: safe, $options: "i" } },
                { hostelName: { $regex: safe, $options: "i" } },
                { roomType: { $regex: safe, $options: "i" } }
            ];
        }

        const [reservations, total, statusAgg] = await Promise.all([
            Reservation.find(filter)
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit),
            Reservation.countDocuments(filter),
            Reservation.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }])
        ]);

        const countsByStatus = { Pending: 0, Confirmed: 0, Cancelled: 0, Completed: 0 };
        for (const s of statusAgg) countsByStatus[s._id] = s.count;

        res.status(200).json({
            success: true,
            count: reservations.length,
            total,
            page,
            pages: Math.max(1, Math.ceil(total / limit)),
            countsByStatus,
            reservations
        });
    } catch (error) {
        console.error("ADMIN RESERVATIONS ERROR:", error);
        res.status(500).json({ success: false, message: "Could not load reservations" });
    }
};

// @desc   Update reservation status from Admin monitoring (FR23 + reservation notifications)
// @route  PATCH /api/admin/reservations/:id/status
export const updateAdminReservationStatus = async (req, res) => {
    try {
        const { status, note } = req.body;
        if (!isValidId(req.params.id)) {
            return res.status(400).json({ success: false, message: "Invalid reservation id" });
        }
        if (!["Pending", "Confirmed", "Cancelled", "Completed"].includes(status)) {
            return res.status(400).json({ success: false, message: "Invalid reservation status" });
        }

        const reservation = await Reservation.findById(req.params.id);
        if (!reservation) {
            return res.status(404).json({ success: false, message: "Reservation not found" });
        }

        reservation.status = status;
        if (note !== undefined) reservation.note = note;
        await reservation.save();

        await notifyReservationEvent({
            studentId: reservation.student ? String(reservation.student) : undefined,
            studentName: reservation.studentName,
            hostelName: reservation.hostelName,
            roomType: reservation.roomType,
            status,
            reservationId: String(reservation._id),
            moveInDate: reservation.moveInDate
                ? new Date(reservation.moveInDate).toISOString().slice(0, 10)
                : undefined
        });

        res.status(200).json({
            success: true,
            message: `Reservation marked as ${status}`,
            reservation
        });
    } catch (error) {
        console.error("ADMIN UPDATE RESERVATION ERROR:", error);
        res.status(500).json({ success: false, message: "Could not update reservation" });
    }
};

// @desc   Seed sample users, hostels, reservations, payments, and alerts for demo
// @route  POST /api/admin/seed-demo
export const seedAdminDemo = async (req, res) => {
    try {
        const result = await seedStayMateDemoData();
        res.status(201).json({
            success: true,
            message: "StayMate demo dataset seeded successfully",
            ...result
        });
    } catch (error) {
        console.error("ADMIN SEED DEMO ERROR:", error);
        res.status(500).json({ success: false, message: "Could not seed demo data" });
    }
};
