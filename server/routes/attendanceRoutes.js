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

    getAdminAttendanceRecord,
    adminOverrideAttendance,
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

// Employee self correction
// Maximum 2 per month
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
// ADMIN ATTENDANCE OVERRIDE
// ============================================================

// Get one employee's attendance for selected date
// Admin daily attendance overview
attendanceRouter.get(
    "/admin/daily-overview",
    protect,
    protectAdmin,
    getAdminDailyAttendanceOverview
);

// Unlimited admin attendance override
attendanceRouter.put(
    "/admin/override",
    protect,
    protectAdmin,
    adminOverrideAttendance
);

export default attendanceRouter;