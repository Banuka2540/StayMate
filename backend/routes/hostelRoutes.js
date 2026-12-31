import express from "express";
import Hostel from "../models/Hostel.js";

const router = express.Router();

// Public student hostel discovery endpoint:
// Strictly returns ONLY Approved listings (Day 2: approval status controls visibility)
router.get("/", async (req, res) => {
    try {
        const { location, minPrice, maxPrice, roomType, genderType, search } = req.query;
        const filter = { status: "Approved" };

        if (genderType) filter.genderType = genderType;
        if (minPrice || maxPrice) {
            filter.startingPrice = {};
            if (minPrice) filter.startingPrice.$gte = Number(minPrice);
            if (maxPrice) filter.startingPrice.$lte = Number(maxPrice);
        }
        if (roomType) {
            filter["rooms.roomType"] = roomType;
        }
        if (location || search) {
            const term = (location || search).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            filter.$or = [
                { name: { $regex: term, $options: "i" } },
                { city: { $regex: term, $options: "i" } },
                { address: { $regex: term, $options: "i" } }
            ];
        }

        const hostels = await Hostel.find(filter).sort({ createdAt: -1 });
        res.status(200).json({ success: true, count: hostels.length, hostels });
    } catch (error) {
        console.error("PUBLIC HOSTELS ERROR:", error);
        res.status(500).json({ success: false, message: "Could not load approved hostels" });
    }
});

export default router;
