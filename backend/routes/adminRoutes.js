import express from "express";
import {
    approveOrRejectHostel,
    approveOrRejectProvider,
    deleteUser,
    getAdminHostels,
    getAdminOverview,
    getAdminReservations,
    getAllUsers,
    getProviders,
    seedAdminDemo,
    updateAdminReservationStatus,
    updateUserStatus
} from "../controllers/adminController.js";

const router = express.Router();

router.get("/overview", getAdminOverview);
router.post("/seed-demo", seedAdminDemo);

// FR20: Manage registered users
router.get("/users", getAllUsers);
router.patch("/users/:id/status", updateUserStatus);
router.delete("/users/:id", deleteUser);

// FR21: Approve or reject hostel providers
router.get("/providers", getProviders);
router.patch("/providers/:id/approval", approveOrRejectProvider);

// FR22: Approve or reject hostel listings
router.get("/hostels", getAdminHostels);
router.patch("/hostels/:id/approval", approveOrRejectHostel);

// FR23: Monitor reservations
router.get("/reservations", getAdminReservations);
router.patch("/reservations/:id/status", updateAdminReservationStatus);

export default router;
