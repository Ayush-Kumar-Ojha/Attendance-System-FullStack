import { inngest } from "../inngest/index.js";
import Attendance from "../models/Attendance.js";
import Employee from "../models/Employee.js";
import CorrectionRequest from "../models/AttendanceCorrectionRequest.js";

const MILLISECONDS_IN_DAY =
    24 * 60 * 60 * 1000;

// ============================================================
// HELPERS
// ============================================================

const getWorkingHours = (
    checkIn,
    checkOut
) => {
    const diffMs =
        new Date(checkOut).getTime() -
        new Date(checkIn).getTime();

    const diffHours =
        diffMs /
        (1000 * 60 * 60);

    return parseFloat(
        Math.max(
            diffHours,
            0
        ).toFixed(2)
    );
};

const getDayType = (
    workingHours,
    isWeekendOrHoliday = false
) => {
    if (
        isWeekendOrHoliday
    ) {
        return "Weekend Work";
    }

    if (
        Number(workingHours) >= 6
    ) {
        return "Full Day";
    }

    return "Short Day";
};

// ============================================================
// GET CURRENT IST DATE STRING
// ============================================================

const getTodayISTString = () => {
    return new Date().toLocaleDateString(
        "en-CA",
        {
            timeZone: "Asia/Kolkata",
        }
    );
};

// ============================================================
// GET IST DAY RANGE
// ============================================================

const getISTDayRange = (
    dateString
) => {
    const start =
        new Date(
            `${dateString}T00:00:00+05:30`
        );

    const end =
        new Date(
            start.getTime() +
            MILLISECONDS_IN_DAY
        );

    return {
        start,
        end,
    };
};

// ============================================================
// CLOCK IN / CLOCK OUT
// ============================================================

export const clockInOut =
    async (
        req,
        res
    ) => {
        try {
            const session =
                req.session;

            const userId =
                req.user?._id ||
                req.user?.id ||
                session?.userId;

            if (!userId) {
                return res
                    .status(401)
                    .json({
                        error:
                            "Unauthorized",
                    });
            }

            const employee =
                await Employee.findOne({
                    userId,
                });

            if (!employee) {
                return res
                    .status(404)
                    .json({
                        error:
                            "Employee not found",
                    });
            }

            if (
                employee.isDeleted
            ) {
                return res
                    .status(403)
                    .json({
                        error:
                            "Your account is deactivated. You cannot clock in/out.",
                    });
            }

            const now = new Date();
            const dateString = now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
            const { start, end } = getISTDayRange(dateString);
            const today = new Date(dateString + "T00:00:00Z");

            const existing =
                await Attendance.findOne(
                    {
                        employeeId:
                            employee._id,

                        date: { $gte: start, $lt: end },
                    }
                );

            if (req.body?.date && req.body.date !== dateString) {
                return res.status(409).json({ error: "The attendance day changed. Refresh and try again." });
            }
            const action = req.body?.action;
            if ((action === "CHECK_OUT" && !existing?.checkIn) ||
                (action === "CHECK_IN" && existing)) {
                return res.status(409).json({ error: "Your attendance changed. Refresh and try again." });
            }
            const dayOfWeek = today.getUTCDay();

            const isWeekend =
                dayOfWeek === 0 ||
                dayOfWeek === 6;

            // ====================================================
            // CLOCK IN
            // ====================================================

            if (!existing) {
                const isLate = now.toLocaleTimeString("en-GB", {
                    timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit",
                }) > "09:00";

                const attendance =
                    await Attendance.create(
                        {
                            employeeId:
                                employee._id,

                            date:
                                today,

                            checkIn:
                                now,

                            status:
                                isLate
                                    ? "LATE"
                                    : "PRESENT",

                            isWeekendOrHoliday:
                                isWeekend,

                            // While ongoing, frontend shows In Progress
                            dayType:
                                null,

                            source:
                                "NORMAL",

                            autoCheckedOut:
                                false,

                            correctionReason:
                                "",

                            correctedAt:
                                null,
                        }
                    );

                await inngest
                    .send({
                        name:
                            "employee/check-out",

                        data: {
                            employeeId:
                                employee._id,

                            attendanceId:
                                attendance._id,
                        },
                    })
                    .catch(
                        () => { }
                    );

                return res.json(
                    {
                        success:
                            true,

                        type:
                            "CHECK_IN",

                        data:
                            attendance,
                    }
                );
            }

            // ====================================================
            // CLOCK OUT
            // ====================================================

            if (
                !existing.checkOut
            ) {
                const workingHours =
                    getWorkingHours(
                        existing.checkIn,
                        now
                    );

                const dayType =
                    getDayType(
                        workingHours,
                        existing.isWeekendOrHoliday
                    );

                existing.checkOut =
                    now;

                existing.workingHours =
                    workingHours;

                existing.dayType =
                    dayType;

                existing.autoCheckedOut =
                    false;

                if (
                    !existing.source ||
                    existing.source ===
                    "AUTO_CHECKOUT"
                ) {
                    existing.source =
                        "NORMAL";
                }

                await existing.save();

                return res.json(
                    {
                        success:
                            true,

                        type:
                            "CHECK_OUT",

                        data:
                            existing,
                    }
                );
            }

            return res.json(
                {
                    success:
                        true,

                    type:
                        "CHECK_OUT",

                    data:
                        existing,
                }
            );

        } catch (error) {
            console.error(
                "Attendance Error:",
                error
            );

            return res
                .status(500)
                .json({
                    error:
                        "Operation failed",
                });
        }
    };

// ============================================================
// GET ATTENDANCE
// ============================================================

export const getAttendance =
    async (
        req,
        res
    ) => {
        try {
            const session =
                req.session;

            const userId =
                req.user?._id ||
                req.user?.id ||
                session?.userId;

            if (!userId) {
                return res
                    .status(401)
                    .json({
                        error:
                            "Unauthorized",
                    });
            }

            const employee =
                await Employee.findOne({
                    userId,
                });

            if (!employee) {
                return res
                    .status(404)
                    .json({
                        error:
                            "Employee not found",
                    });
            }

            const limit =
                parseInt(
                    req.query
                        .limit ||
                    30,
                    10
                );

            const history =
                await Attendance.find({
                    employeeId:
                        employee._id,
                })
                    .sort({
                        date:
                            -1,
                    })
                    .limit(
                        limit
                    );

            const correctionRequests = await CorrectionRequest.find({ employeeId: employee._id })
                .sort({ createdAt: -1 }).lean();

            return res.json(
                {
                    data:
                        history,

                    employee: {
                        isDeleted:
                            employee.isDeleted,
                    },

                    correctionRequests,
                }
            );

        } catch (error) {
            console.error(
                "Get Attendance Error:",
                error
            );

            return res
                .status(500)
                .json({
                    error:
                        "Failed to fetch attendance",
                });
        }
    };

// ============================================================
// EMPLOYEE ATTENDANCE CORRECTION
// ============================================================

const attendanceForDate = (employeeId, date) => {
    const { start, end } = getISTDayRange(date);
    return Attendance.findOne({ employeeId, date: { $gte: start, $lt: end } });
};

const punchTime = (date, time) => {
    if (typeof time !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return null;
    return new Date(`${date}T${time}:00+05:30`);
};

const checkRequestedPunches = (record, requested) => {
    if ((requested.checkIn && record?.checkIn) || (requested.checkOut && record?.checkOut)) {
        return "A requested punch already exists. Contact HR to change recorded punches.";
    }
    const checkIn = requested.checkIn || record?.checkIn;
    const checkOut = requested.checkOut || record?.checkOut;
    if (!checkIn || !checkOut) return "Request both times when both punches are missing.";
    if (checkOut <= checkIn) return "Clock out must be after clock in.";
    return "";
};

export const correctMissedAttendance = async (req, res) => {
    try {
        const userId = req.user?._id || req.user?.id || req.session?.userId;
        const employee = await Employee.findOne({ userId });
        if (!employee || employee.isDeleted || employee.isPermanentlyHidden) {
            return res.status(403).json({ error: "An active employee account is required." });
        }
        const { date, checkInTime, checkOutTime } = req.body;
        const reason = typeof req.body.reason === "string" ? req.body.reason.trim() : "";
        const calendarDate = typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date)
            ? new Date(date + "T00:00:00Z")
            : null;
        const today = getTodayISTString();
        if (!calendarDate || Number.isNaN(calendarDate.getTime()) ||
            calendarDate.toISOString().slice(0, 10) !== date || date >= today ||
            !reason || reason.length > 500 || (!checkInTime && !checkOutTime)) {
            return res.status(400).json({ error: "Select a past date, enter the missing punch times, and provide a reason." });
        }
        const requested = { checkIn: punchTime(date, checkInTime), checkOut: punchTime(date, checkOutTime) };
        if ((checkInTime && !requested.checkIn) || (checkOutTime && !requested.checkOut)) {
            return res.status(400).json({ error: "Enter valid punch times." });
        }
        const record = await attendanceForDate(employee._id, date);
        const invalid = checkRequestedPunches(record, requested);
        if (invalid) return res.status(409).json({ error: invalid });
        const month = today.slice(0, 7);
        await CorrectionRequest.init();
        const request = await CorrectionRequest.create({
            employeeId: employee._id, date, month, reason, requested,
            original: { checkIn: record?.checkIn || null, checkOut: record?.checkOut || null },
        });
        return res.status(201).json({ request, message: "Attendance request sent for approval." });
    } catch (error) {
        if (error.code === 11000 && error.keyPattern?.date) {
            return res.status(409).json({ error: "A request for this date is already pending." });
        }
        console.error("Attendance request failed:", error);
        return res.status(500).json({ error: "Could not submit the attendance request." });
    }
};

export const getAttendanceCorrectionRequests = async (req, res) => {
    try {
        const requests = await CorrectionRequest.find({ status: "PENDING" })
            .populate("employeeId", "name firstName lastName").sort({ createdAt: 1 }).lean();
        return res.json({ data: requests });
    } catch (error) {
        console.error("Attendance request lookup failed:", error);
        return res.status(500).json({ error: "Could not load attendance requests." });
    }
};

export const reviewAttendanceCorrection = async (req, res) => {
    const { decision } = req.body;
    const reason = typeof req.body.reason === "string" ? req.body.reason.trim() : "";
    const reviewedBy = req.user?._id || req.user?.id || req.session?.userId;
    if (!["APPROVED", "REJECTED"].includes(decision) || reason.length > 500 ||
        (decision === "REJECTED" && !reason) || !/^[a-f\d]{24}$/i.test(req.params.id)) {
        return res.status(400).json({ error: "Choose a valid request and provide a reason when rejecting it." });
    }
    try {
        await Attendance.db.transaction(async session => {
            const request = await CorrectionRequest.findOne({ _id: req.params.id, status: "PENDING" }).session(session);
            if (!request) throw Object.assign(new Error("This request has already been reviewed or no longer exists."), { status: 409 });
            if (decision === "APPROVED") {
                let record = await attendanceForDate(request.employeeId, request.date).session(session);
                if (["checkIn", "checkOut"].some(key =>
                    (record?.[key]?.getTime() ?? null) !== (request.original?.[key]?.getTime() ?? null)
                )) {
                    throw Object.assign(new Error("The recorded punches changed after this request was submitted."), { status: 409 });
                }
                const invalid = checkRequestedPunches(record, request.requested);
                if (invalid) throw Object.assign(new Error(invalid), { status: 409 });
                const date = new Date(request.date + "T00:00:00Z");
                const weekend = [0, 6].includes(date.getUTCDay());
                if (!record) record = new Attendance({ employeeId: request.employeeId, date, isWeekendOrHoliday: weekend });
                record.checkIn = request.requested.checkIn || record.checkIn;
                record.checkOut = request.requested.checkOut || record.checkOut;
                record.workingHours = getWorkingHours(record.checkIn, record.checkOut);
                record.dayType = getDayType(record.workingHours, record.isWeekendOrHoliday);
                if (request.requested.checkIn) {
                    const arrival = record.checkIn.toLocaleTimeString("en-GB", {
                        timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit",
                    });
                    record.status = arrival > "09:00" ? "LATE" : "PRESENT";
                }
                record.source = "ADMIN_OVERRIDE";
                record.autoCheckedOut = false;
                record.correctionReason = request.reason;
                record.correctedAt = new Date();
                await record.save({ session });
            }
            request.status = decision;
            request.reviewedBy = reviewedBy;
            request.reviewedAt = new Date();
            request.reviewReason = reason;
            await request.save({ session });
        });
        return res.json({ message: decision === "APPROVED" ? "Attendance corrected." : "Attendance request rejected." });
    } catch (error) {
        if (error.status) return res.status(error.status).json({ error: error.message });
        if (error.code === 11000) return res.status(409).json({ error: "Attendance changed. Refresh and review again." });
        console.error("Attendance request review failed:", error);
        return res.status(500).json({ error: "Could not review the attendance request." });
    }
};

export const getAdminDailyAttendanceOverview = async (req, res) => {
    try {
        const date =
            req.query.date ||
            getTodayISTString();

        const { start, end } =
            getISTDayRange(date);

        const attendanceRecords =
            await Attendance.find({
                date: {
                    $gte: start,
                    $lt: end,
                },

                // PRESENT + LATE both mean the employee attended
                status: {
                    $in: [
                        "PRESENT",
                        "LATE",
                    ],
                },
            })
                .populate(
                    "employeeId",
                    "firstName lastName"
                )
                .sort({
                    checkIn: 1,
                });

        const now =
            new Date();

        const employees =
            attendanceRecords
                .filter(
                    (record) =>
                        record.employeeId &&
                        !record.employeeId
                            .isDeleted
                )
                .map((record) => {
                    let workingHours =
                        record.workingHours;

                    // For an employee who is currently
                    // checked in but has not checked out,
                    // calculate live working hours.
                    if (
                        record.checkIn &&
                        !record.checkOut &&
                        date ===
                        getTodayISTString()
                    ) {
                        workingHours =
                            getWorkingHours(
                                record.checkIn,
                                now
                            );
                    }

                    return {
                        employeeId:
                            record.employeeId
                                ._id,

                        name:
                            `${record.employeeId.firstName || ""} ${record.employeeId.lastName || ""}`.trim() ||
                            "Employee",

                        checkIn:
                            record.checkIn ||
                            null,

                        checkOut:
                            record.checkOut ||
                            null,

                        workingHours:
                            workingHours ??
                            0,
                    };
                });

        return res.json({
            success: true,

            date,

            presentCount:
                employees.length,

            employees,
        });
    } catch (error) {
        console.error(
            "Admin Daily Attendance Overview Error:",
            error
        );

        return res
            .status(500)
            .json({
                error:
                    "Failed to fetch daily attendance overview.",
            });
    }
};