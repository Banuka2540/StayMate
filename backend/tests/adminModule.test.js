import assert from "node:assert/strict";
import test from "node:test";
import mongoose from "mongoose";

import User from "../models/User.js";
import Hostel from "../models/Hostel.js";
import Reservation from "../models/Reservation.js";
import Payment from "../models/Payment.js";
import Notification from "../models/Notification.js";
import ContentReport from "../models/ContentReport.js";
import {
    approveOrRejectHostel,
    approveOrRejectProvider,
    getAdminOverview,
    getAllUsers,
    updateAdminReservationStatus,
    updateUserStatus
} from "../controllers/adminController.js";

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

test("User model defaults Provider to Pending and Student to Approved", async () => {
    const provider = new User({
        name: "Test Host",
        email: "host@staymate.lk",
        password: "Password123!",
        role: "Provider"
    });
    await provider.validate();
    assert.equal(provider.status, "Pending");

    const student = new User({
        name: "Test Student",
        email: "student@ms.sab.ac.lk",
        password: "Password123!",
        role: "Student"
    });
    await student.validate();
    assert.equal(student.status, "Approved");
});

test("Hostel model defaults status to Pending so unapproved listings stay hidden", async () => {
    const hostel = new Hostel({
        name: "Sawbhagya Hostel",
        address: "Samanalawewa Road",
        city: "Pabahinna"
    });
    await hostel.validate();
    assert.equal(hostel.status, "Pending");
});

test("getAdminOverview aggregates live counts across all core collections", async () => {
    const origUserCount = User.countDocuments;
    const origUserAgg = User.aggregate;
    const origHostelAgg = Hostel.aggregate;
    const origHostelFind = Hostel.find;
    const origResAgg = Reservation.aggregate;
    const origResFind = Reservation.find;
    const origPayAgg = Payment.aggregate;
    const origReportCount = ContentReport.countDocuments;
    const origNotifCount = Notification.countDocuments;

    User.countDocuments = async () => 12;
    User.aggregate = async () => [
        { _id: "Pending", count: 1 },
        { _id: "Approved", count: 3 }
    ];
    Hostel.aggregate = async () => [
        { _id: "Pending", count: 2 },
        { _id: "Approved", count: 4 }
    ];
    Reservation.aggregate = async () => [
        { _id: "Confirmed", count: 5 },
        { _id: "Pending", count: 2 }
    ];
    Payment.aggregate = async () => [{ totalCollected: 45000, paidCount: 3, failedCount: 1, refundedCount: 0 }];
    ContentReport.countDocuments = async () => 1;
    Notification.countDocuments = async () => 4;
    Hostel.find = () => ({ sort: () => ({ limit: () => ({ select: async () => [] }) }) });
    Reservation.find = () => ({ sort: () => ({ limit: () => ({ select: async () => [] }) }) });

    try {
        const res = mockRes();
        await getAdminOverview({}, res);
        assert.equal(res.statusCode, 200);
        assert.equal(res.body.stats.students, 12);
        assert.equal(res.body.stats.providers.Pending, 1);
        assert.equal(res.body.stats.hostels.Approved, 4);
        assert.equal(res.body.stats.reservations.Confirmed, 5);
        assert.equal(res.body.stats.payments.totalCollected, 45000);
    } finally {
        User.countDocuments = origUserCount;
        User.aggregate = origUserAgg;
        Hostel.aggregate = origHostelAgg;
        Hostel.find = origHostelFind;
        Reservation.aggregate = origResAgg;
        Reservation.find = origResFind;
        Payment.aggregate = origPayAgg;
        ContentReport.countDocuments = origReportCount;
        Notification.countDocuments = origNotifCount;
    }
});

test("getAllUsers excludes password and supports role filtering", async () => {
    const origFind = User.find;
    const origCount = User.countDocuments;
    const origAgg = User.aggregate;
    let selectedFields = "";

    User.find = () => ({
        select(fields) {
            selectedFields = fields;
            return {
                sort: () => ({
                    skip: () => ({
                        limit: async () => [{ _id: "u1", name: "Nethmi", role: "Student", status: "Approved" }]
                    })
                })
            };
        }
    });
    User.countDocuments = async () => 1;
    User.aggregate = async () => [{ _id: "Student", count: 1 }];

    try {
        const res = mockRes();
        await getAllUsers({ query: { role: "Student" } }, res);
        assert.equal(res.statusCode, 200);
        assert.equal(selectedFields, "-password");
        assert.equal(res.body.users.length, 1);
    } finally {
        User.find = origFind;
        User.countDocuments = origCount;
        User.aggregate = origAgg;
    }
});

test("approveOrRejectProvider updates provider status and sends notification", async () => {
    const origFindOne = User.findOne;
    const origNotifCreate = Notification.create;
    const sent = [];

    const mockProvider = {
        _id: new mongoose.Types.ObjectId(),
        name: "P.H. Rupawathi",
        role: "Provider",
        status: "Pending",
        async save() {
            return this;
        }
    };

    User.findOne = () => ({
        select: async () => mockProvider
    });
    Notification.create = async (doc) => {
        sent.push(doc);
        return doc;
    };

    try {
        const res = mockRes();
        await approveOrRejectProvider(
            {
                params: { id: mockProvider._id.toString() },
                body: { status: "Approved", approvalNote: "Verified NIC and address." }
            },
            res
        );
        assert.equal(res.statusCode, 200);
        assert.equal(mockProvider.status, "Approved");
        assert.equal(sent.length, 1);
        assert.equal(sent[0].recipientRole, "Provider");
        assert.equal(sent[0].type, "listing_approval");
    } finally {
        User.findOne = origFindOne;
        Notification.create = origNotifCreate;
    }
});

test("approveOrRejectHostel updates listing status and dispatches listing_approval alert", async () => {
    const origFindById = Hostel.findById;
    const origNotifCreate = Notification.create;
    const sent = [];

    const mockHostel = {
        _id: new mongoose.Types.ObjectId(),
        provider: new mongoose.Types.ObjectId(),
        name: "Sawbhagya Hostel",
        status: "Pending",
        async save() {
            return this;
        }
    };

    Hostel.findById = async () => mockHostel;
    Notification.create = async (doc) => {
        sent.push(doc);
        return doc;
    };

    try {
        const res = mockRes();
        await approveOrRejectHostel(
            {
                params: { id: mockHostel._id.toString() },
                body: { status: "Approved", approvalNote: "Approved for live student search." }
            },
            res
        );
        assert.equal(res.statusCode, 200);
        assert.equal(mockHostel.status, "Approved");
        assert.equal(sent.length, 1);
        assert.equal(sent[0].type, "listing_approval");
        assert.match(sent[0].title, /Listing approved: Sawbhagya Hostel/);
    } finally {
        Hostel.findById = origFindById;
        Notification.create = origNotifCreate;
    }
});

test("updateUserStatus and updateAdminReservationStatus dispatch notifications", async () => {
    const origUserFind = User.findById;
    const origResFind = Reservation.findById;
    const origNotifCreate = Notification.create;
    const sent = [];

    const mockUser = {
        _id: new mongoose.Types.ObjectId(),
        name: "Student A",
        role: "Student",
        status: "Approved",
        async save() {
            return this;
        }
    };
    User.findById = () => ({ select: async () => mockUser });

    const mockReservation = {
        _id: new mongoose.Types.ObjectId(),
        student: mockUser._id,
        studentName: "Student A",
        hostelName: "Sawbhagya Hostel",
        roomType: "Twin sharing",
        status: "Pending",
        async save() {
            return this;
        }
    };
    Reservation.findById = async () => mockReservation;
    Notification.create = async (doc) => {
        sent.push(doc);
        return doc;
    };

    try {
        const uRes = mockRes();
        await updateUserStatus(
            { params: { id: mockUser._id.toString() }, body: { status: "Suspended", approvalNote: "Policy review" } },
            uRes
        );
        assert.equal(uRes.statusCode, 200);
        assert.equal(mockUser.status, "Suspended");

        const rRes = mockRes();
        await updateAdminReservationStatus(
            { params: { id: mockReservation._id.toString() }, body: { status: "Confirmed" } },
            rRes
        );
        assert.equal(rRes.statusCode, 200);
        assert.equal(mockReservation.status, "Confirmed");
        assert.equal(sent.length, 2);
        assert.equal(sent[1].type, "reservation");
    } finally {
        User.findById = origUserFind;
        Reservation.findById = origResFind;
        Notification.create = origNotifCreate;
    }
});
