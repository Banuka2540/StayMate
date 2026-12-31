import assert from "node:assert/strict";
import test from "node:test";
import mongoose from "mongoose";

import User from "../models/User.js";
import Hostel from "../models/Hostel.js";
import Reservation from "../models/Reservation.js";
import Payment from "../models/Payment.js";
import Notification from "../models/Notification.js";
import { approveOrRejectHostel, approveOrRejectProvider, updateAdminReservationStatus } from "../controllers/adminController.js";
import { createPayment } from "../controllers/paymentController.js";

function mockRes() {
    return {
        statusCode: 200,
        body: null,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(data) {
            this.body = data;
            return this;
        }
    };
}

test("Day 4 E2E journey: provider approval -> hostel approval -> reservation confirm -> advance payment -> notifications", async () => {
    const providerId = new mongoose.Types.ObjectId();
    const studentId = new mongoose.Types.ObjectId();
    const hostelId = new mongoose.Types.ObjectId();
    const reservationId = new mongoose.Types.ObjectId();

    const state = {
        provider: {
            _id: providerId,
            name: "P.H. Rupawathi",
            role: "Provider",
            status: "Pending",
            async save() { return this; }
        },
        hostel: {
            _id: hostelId,
            provider: providerId,
            name: "Sawbhagya Hostel",
            status: "Pending",
            async save() { return this; }
        },
        reservation: {
            _id: reservationId,
            student: studentId,
            studentName: "Nethmi Perera",
            hostelName: "Sawbhagya Hostel",
            roomType: "Twin sharing",
            moveInDate: new Date("2026-12-01"),
            status: "Pending",
            async save() { return this; }
        },
        notifications: []
    };

    const origUserFindOne = User.findOne;
    const origHostelFindById = Hostel.findById;
    const origResFindById = Reservation.findById;
    const origPayFindOne = Payment.findOne;
    const origPayCreate = Payment.create;
    const origNotifCreate = Notification.create;

    User.findOne = () => ({ select: async () => state.provider });
    Hostel.findById = async () => state.hostel;
    Reservation.findById = async () => state.reservation;
    Payment.findOne = async () => null;
    Payment.create = async (payload) => ({
        _id: new mongoose.Types.ObjectId(),
        ...payload,
        async save() { return this; }
    });
    Notification.create = async (doc) => {
        const saved = { _id: new mongoose.Types.ObjectId(), ...doc };
        state.notifications.push(saved);
        return saved;
    };

    try {
        // 1. Admin approves hostel provider
        const pRes = mockRes();
        await approveOrRejectProvider(
            { params: { id: providerId.toString() }, body: { status: "Approved" } },
            pRes
        );
        assert.equal(pRes.statusCode, 200);
        assert.equal(state.provider.status, "Approved");

        // 2. Admin approves hostel listing
        const hRes = mockRes();
        await approveOrRejectHostel(
            { params: { id: hostelId.toString() }, body: { status: "Approved" } },
            hRes
        );
        assert.equal(hRes.statusCode, 200);
        assert.equal(state.hostel.status, "Approved");

        // 3. Admin confirms student reservation
        const rRes = mockRes();
        await updateAdminReservationStatus(
            { params: { id: reservationId.toString() }, body: { status: "Confirmed" } },
            rRes
        );
        assert.equal(rRes.statusCode, 200);
        assert.equal(state.reservation.status, "Confirmed");

        // 4. Student completes advance payment -> triggers payment notifications
        const payRes = mockRes();
        await createPayment(
            {
                body: {
                    studentId: studentId.toString(),
                    reservation: reservationId.toString(),
                    hostelName: "Sawbhagya Hostel",
                    roomType: "Twin sharing",
                    paymentType: "Advance",
                    amount: 15000,
                    cardLast4: "4242"
                }
            },
            payRes
        );
        assert.equal(payRes.statusCode, 201);
        assert.equal(payRes.body.payment.status, "Paid");

        // Verify all expected notifications were generated across the journey
        const types = state.notifications.map((n) => n.type);
        assert.ok(types.includes("listing_approval"));
        assert.ok(types.includes("reservation"));
        assert.ok(types.includes("payment"));
        assert.equal(state.notifications.length, 5);
    } finally {
        User.findOne = origUserFindOne;
        Hostel.findById = origHostelFindById;
        Reservation.findById = origResFindById;
        Payment.findOne = origPayFindOne;
        Payment.create = origPayCreate;
        Notification.create = origNotifCreate;
    }
});
