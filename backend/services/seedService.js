import User from "../models/User.js";
import Hostel from "../models/Hostel.js";
import Reservation from "../models/Reservation.js";
import Payment from "../models/Payment.js";
import Notification from "../models/Notification.js";
import ContentReport from "../models/ContentReport.js";
import {
    dispatchMonthlyPaymentReminders,
    notifyListingApprovalEvent,
    notifyPaymentEvent,
    notifyReservationEvent,
    sendNotification
} from "./notificationService.js";

/**
 * Idempotent demo dataset for StayMate Day 5 presentation and Admin dashboard testing.
 * Creates sample Student, Provider, and Admin accounts, hostels (Approved/Pending/Rejected),
 * rooms, reservations, payments, notifications, and reported content.
 */
export async function seedStayMateDemoData() {
    const summary = {
        usersCreated: 0,
        hostelsCreated: 0,
        reservationsCreated: 0,
        paymentsCreated: 0,
        notificationsCreated: 0,
        reportsCreated: 0
    };

    const ensureUser = async (data) => {
        let user = await User.findOne({ email: data.email });
        if (!user) {
            user = await User.create(data);
            summary.usersCreated += 1;
        }
        return user;
    };

    const admin = await ensureUser({
        name: "StayMate Administrator",
        email: "admin@staymate.lk",
        password: "Admin@StayMate2026",
        phone: "0766838553",
        role: "Admin",
        status: "Approved"
    });

    const student1 = await ensureUser({
        name: "Nethmi Perera",
        email: "nethmi.perera@ms.sab.ac.lk",
        password: "Student@2026",
        phone: "0772345678",
        role: "Student",
        status: "Approved",
        university: "Sabaragamuwa University of Sri Lanka",
        studentId: "22FIS0463"
    });

    const student2 = await ensureUser({
        name: "Kavindi Silva",
        email: "kavindi.silva@ms.sab.ac.lk",
        password: "Student@2026",
        phone: "0715440334",
        role: "Student",
        status: "Approved",
        university: "Sabaragamuwa University of Sri Lanka",
        studentId: "22FIS0465"
    });

    const provider1 = await ensureUser({
        name: "P.H. Rupawathi",
        email: "sawbhagya.hostel@staymate.lk",
        password: "Provider@2026",
        phone: "0741696071",
        role: "Provider",
        status: "Approved",
        businessName: "Sawbhagya Girls Hostel"
    });

    const provider2 = await ensureUser({
        name: "Saman Fernando",
        email: "palmgrove@staymate.lk",
        password: "Provider@2026",
        phone: "0770793115",
        role: "Provider",
        status: "Approved",
        businessName: "Palm Grove Student Residence"
    });

    const providerPending = await ensureUser({
        name: "Kasun Jayasinghe",
        email: "samanala.lodge@staymate.lk",
        password: "Provider@2026",
        phone: "0750807055",
        role: "Provider",
        status: "Pending",
        businessName: "Samanala Lodge"
    });

    const ensureHostel = async (data) => {
        let hostel = await Hostel.findOne({ name: data.name });
        if (!hostel) {
            hostel = await Hostel.create(data);
            summary.hostelsCreated += 1;
        }
        return hostel;
    };

    const sawbhagya = await ensureHostel({
        provider: provider1._id,
        providerName: provider1.name,
        name: "Sawbhagya Hostel",
        description: "Community partner girls hostel along Samanalawewa Road, Pabahinna. Quiet study environment and walkable to university gate.",
        address: "Samanalawewa Road, Pabahinna",
        city: "Pabahinna, Belihuloya",
        distanceLabel: "8 min to University of Sabaragamuwa",
        distanceKm: 1.2,
        genderType: "Female students",
        facilities: { wifi: true, bath: true, kitchen: true, security: true },
        images: ["photo-1600585154340-be6161a56a0c"],
        startingPrice: 10000,
        rating: 4.9,
        status: "Approved",
        rooms: [
            { roomNumber: "A1", roomType: "Twin sharing", capacity: 2, availableBeds: 1, monthlyPrice: 10000, status: "Available" },
            { roomNumber: "B1", roomType: "Single room", capacity: 1, availableBeds: 1, monthlyPrice: 16000, status: "Available" }
        ]
    });

    const palmGrove = await ensureHostel({
        provider: provider2._id,
        providerName: provider2.name,
        name: "Palm Grove Student Residence",
        description: "Bright, thoughtfully furnished residence with high-speed Wi-Fi, shared kitchen, and 24/7 security.",
        address: "24 Campus Lane, Belihuloya",
        city: "Belihuloya, Ratnapura",
        distanceLabel: "10 min to University of Sabaragamuwa",
        distanceKm: 1.8,
        genderType: "Female students",
        facilities: { wifi: true, bath: true, kitchen: true, security: true },
        images: ["photo-1600607687939-ce8a6c25118c"],
        startingPrice: 8000,
        rating: 4.8,
        status: "Approved",
        rooms: [
            { roomNumber: "101", roomType: "Twin sharing", capacity: 2, availableBeds: 2, monthlyPrice: 8000, status: "Available" },
            { roomNumber: "102", roomType: "Triple sharing", capacity: 3, availableBeds: 1, monthlyPrice: 6500, status: "Available" }
        ]
    });

    await ensureHostel({
        provider: providerPending._id,
        providerName: providerPending.name,
        name: "Samanala Lodge",
        description: "Newly listed student boarding house near Pabahinna junction awaiting administrator verification.",
        address: "12 Temple Road, Pabahinna",
        city: "Pabahinna, Belihuloya",
        distanceLabel: "12 min to University of Sabaragamuwa",
        distanceKm: 2.1,
        genderType: "Mixed residence",
        facilities: { wifi: true, bath: true, kitchen: false, security: true },
        images: ["photo-1600047550580-0d1d2db913b9"],
        startingPrice: 9000,
        rating: 4.7,
        status: "Pending",
        rooms: [
            { roomNumber: "S1", roomType: "Twin sharing", capacity: 2, availableBeds: 2, monthlyPrice: 9000, status: "Available" }
        ]
    });

    await ensureHostel({
        provider: provider2._id,
        providerName: provider2.name,
        name: "Lakeview Annex",
        description: "Pending photo clarity check before listing goes live.",
        address: "44 Lake Road, Belihuloya",
        city: "Belihuloya, Ratnapura",
        distanceLabel: "15 min to University of Sabaragamuwa",
        distanceKm: 3.4,
        genderType: "Male students",
        facilities: { wifi: true, bath: false, kitchen: true, security: false },
        images: ["photo-1600566753086-00f18fb6b3ea"],
        startingPrice: 7500,
        rating: 4.3,
        status: "Rejected",
        approvalNote: "Please upload clear exterior and bathroom photos before resubmitting.",
        rooms: [
            { roomNumber: "L1", roomType: "Triple sharing", capacity: 3, availableBeds: 3, monthlyPrice: 7500, status: "Available" }
        ]
    });

    const existingRes = await Reservation.countDocuments();
    let res1 = null;
    if (existingRes === 0) {
        res1 = await Reservation.create({
            student: student1._id,
            studentName: student1.name,
            studentEmail: student1.email,
            studentIdNumber: student1.studentId,
            hostel: sawbhagya._id,
            hostelName: sawbhagya.name,
            roomType: "Twin sharing",
            moveInDate: new Date("2026-12-01"),
            durationMonths: 6,
            monthlyRent: 10000,
            advanceAmount: 15000,
            status: "Confirmed",
            note: "Arriving around 10 AM on move-in day."
        });

        await Reservation.create([
            {
                student: student2._id,
                studentName: student2.name,
                studentEmail: student2.email,
                studentIdNumber: student2.studentId,
                hostel: palmGrove._id,
                hostelName: palmGrove.name,
                roomType: "Twin sharing",
                moveInDate: new Date("2027-01-05"),
                durationMonths: 9,
                monthlyRent: 8000,
                advanceAmount: 16000,
                status: "Pending",
                note: "Requested ground floor room if available."
            },
            {
                student: student2._id,
                studentName: student2.name,
                studentEmail: student2.email,
                studentIdNumber: student2.studentId,
                hostel: sawbhagya._id,
                hostelName: sawbhagya.name,
                roomType: "Single room",
                moveInDate: new Date("2026-11-15"),
                durationMonths: 3,
                monthlyRent: 16000,
                advanceAmount: 15000,
                status: "Cancelled",
                note: "Changed semester schedule."
            }
        ]);
        summary.reservationsCreated = 3;
    }

    const existingPayments = await Payment.countDocuments();
    if (existingPayments === 0) {
        const currentMonth = new Date().toISOString().slice(0, 7);
        await Payment.insertMany([
            {
                student: student1._id,
                reservation: res1?._id,
                hostelName: "Sawbhagya Hostel",
                roomType: "Twin sharing",
                paymentType: "Advance",
                amount: 15000,
                cardLast4: "4242",
                status: "Paid",
                transactionId: "SM-20261201-ADV101",
                paidAt: new Date()
            },
            {
                student: student1._id,
                reservation: res1?._id,
                hostelName: "Sawbhagya Hostel",
                roomType: "Twin sharing",
                paymentType: "Monthly",
                month: currentMonth,
                amount: 10000,
                cardLast4: "4242",
                status: "Paid",
                transactionId: "SM-20261205-MNT202",
                paidAt: new Date()
            },
            {
                student: student2._id,
                hostelName: "Palm Grove Student Residence",
                roomType: "Twin sharing",
                paymentType: "Advance",
                amount: 16000,
                cardLast4: "0002",
                status: "Failed",
                transactionId: "SM-20261210-FLD303",
                note: "Card was declined by the bank"
            }
        ]);
        summary.paymentsCreated = 3;
    }

    const existingNotifs = await Notification.countDocuments();
    if (existingNotifs === 0) {
        const currentMonth = new Date().toISOString().slice(0, 7);
        const batch = [
            ...(await notifyReservationEvent({
                studentId: String(student1._id),
                providerId: String(provider1._id),
                studentName: student1.name,
                hostelName: "Sawbhagya Hostel",
                roomType: "Twin sharing",
                status: "Confirmed",
                moveInDate: "2026-12-01"
            })),
            ...(await notifyReservationEvent({
                studentId: String(student2._id),
                providerId: String(provider2._id),
                studentName: student2.name,
                hostelName: "Palm Grove Student Residence",
                roomType: "Twin sharing",
                status: "Pending",
                moveInDate: "2027-01-05"
            })),
            ...(await notifyPaymentEvent({
                studentId: String(student1._id),
                providerId: String(provider1._id),
                hostelName: "Sawbhagya Hostel",
                paymentType: "Advance",
                amount: 15000,
                status: "Paid",
                transactionId: "SM-20261201-ADV101"
            })),
            ...(await notifyListingApprovalEvent({
                providerId: String(providerPending._id),
                hostelName: "Samanala Lodge",
                status: "Pending"
            })),
            ...(await dispatchMonthlyPaymentReminders({
                month: currentMonth,
                dueDay: 5,
                targets: [
                    {
                        studentId: String(student2._id),
                        hostelName: "Palm Grove Student Residence",
                        roomType: "Twin sharing",
                        amount: 8000
                    }
                ]
            })).created
        ];
        summary.notificationsCreated = batch.length;
    }

    const existingReports = await ContentReport.countDocuments();
    if (existingReports === 0) {
        await ContentReport.insertMany([
            {
                reporter: student2._id,
                reporterName: student2.name,
                targetType: "Hostel",
                targetName: "Lakeview Annex",
                reason: "Fake or misleading photos",
                description: "Interior photos did not match the available triple-sharing room.",
                status: "Pending"
            },
            {
                reporter: student1._id,
                reporterName: student1.name,
                targetType: "Hostel",
                targetName: "Palm Grove Student Residence",
                reason: "Pricing discrepancy",
                description: "Asked for confirmation on whether electricity is included in LKR 8,000 rent.",
                status: "Resolved",
                adminNote: "Confirmed with provider that standard Wi-Fi and water are included; clarified electricity."
            }
        ]);

        await sendNotification({
            recipient: admin._id,
            recipientRole: "Admin",
            title: "Pending content report: Lakeview Annex",
            message: "Kavindi Silva flagged Lakeview Annex for photo verification.",
            type: "report",
            priority: "high",
            actionUrl: "/reports"
        });
        summary.reportsCreated = 2;
    }

    return summary;
}
