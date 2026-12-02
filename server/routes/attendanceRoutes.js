import {
    Router,
} from "express";

import {
    protect,
    protectAdmin,
} from "../middleware/auth.js";

import {
    clockInOut,
    getAttendance,
    correctMissedAttendance,
    getAttendanceCorrectionRequests,
    reviewAttendanceCorrection,

    getAdminDailyAttendanceOverview,
} from "../controllers/attendanceController.js";

const attendanceRouter =
    Router();

// ============================================================
// EMPLOYEE ATTENDANCE
// ============================================================

// Normal Clock In / Clock Out
attendanceRouter.post(
    "/",
    protect,
    clockInOut
);

// Employee missed punch request
attendanceRouter.post(
    "/correction",
    protect,
    correctMissedAttendance
);

// Get logged-in employee attendance
attendanceRouter.get(
    "/",
    protect,
    getAttendance
);

// ============================================================
// ADMIN ATTENDANCE
// ============================================================

// Admin daily attendance overview
attendanceRouter.get(
    "/admin/daily-overview",
    protect,
    protectAdmin,
    getAdminDailyAttendanceOverview
);

attendanceRouter.get("/admin/correction-requests", protect, protectAdmin, getAttendanceCorrectionRequests);
attendanceRouter.patch("/admin/correction-requests/:id", protect, protectAdmin, reviewAttendanceCorrection);

export default attendanceRouter;