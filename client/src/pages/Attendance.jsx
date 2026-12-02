import { createPortal } from "react-dom";
import {
    useCallback,
    useEffect,
    useState,
} from "react";

import {
    CalendarDays,
    CheckCircle2,
    Clock3,
    PencilLine,
    X,
} from "lucide-react";

import CheckInButton from "../components/attendance/CheckInButton";

import AttendanceStats from "../components/attendance/AttendanceStats";

import AttendanceHistory from "../components/attendance/AttendanceHistory";

import api from "../api/axios";

import toast from "react-hot-toast";

import Loading from "../components/Loading";

const attendanceDate = (date) => new Date(date).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

const Attendance = () => {
    const [
        history,
        setHistory,
    ] = useState(
        []
    );

    const [
        loading,
        setLoading,
    ] = useState(
        true
    );

    const [
        isDeleted,
        setIsDeleted,
    ] = useState(
        false
    );

    // ============================================================
    // CORRECTION MODAL
    // ============================================================

    const [
        showCorrectionModal,
        setShowCorrectionModal,
    ] = useState(
        false
    );

    const [
        correctionSubmitting,
        setCorrectionSubmitting,
    ] = useState(
        false
    );

    const [
        correctionForm,
        setCorrectionForm,
    ] = useState(
        {
            date:
                "",

            checkInTime:
                "",

            checkOutTime:
                "",

            reason:
                "",
        }
    );

    // ============================================================
    // FETCH ATTENDANCE
    // ============================================================

    const [correctionRequests, setCorrectionRequests] = useState([]);
    const [punchType, setPunchType] = useState("both");
    const [requestError, setRequestError] = useState("");
    const [requestSent, setRequestSent] = useState(false);
    const [now, setNow] = useState(() => new Date());
    const [dismissedReminderDate, setDismissedReminderDate] = useState("");

    const fetchData =
        useCallback(
            async () => {
                try {
                    const res =
                        await api.get(
                            "/attendance"
                        );

                    const json = res.data;
                    setCorrectionRequests(json.correctionRequests || []);

                    setHistory(
                        json.data ||
                            []
                    );

                    setIsDeleted(
                        Boolean(
                            json.employee
                                ?.isDeleted
                        )
                    );

                } catch (
                    error
                ) {
                    toast.error(
                        error
                            ?.response
                            ?.data
                            ?.error ||
                            error
                                ?.message ||
                            "Failed to fetch attendance"
                    );

                } finally {
                    setLoading(
                        false
                    );
                }
            },
            []
        );

    const today = attendanceDate(now);
    const maxCorrectionDate = attendanceDate(new Date(now.getTime() - 86400000));
    useEffect(() => {
        fetchData();
    }, [fetchData, today]);

    useEffect(() => {
        const syncClock = () => setNow(new Date());
        const clock = window.setInterval(syncClock, 1000);
        const refresh = window.setInterval(() => {
            if (!document.hidden) fetchData();
        }, 30000);
        const onVisibility = () => {
            syncClock();
            if (!document.hidden) fetchData();
        };
        document.addEventListener("visibilitychange", onVisibility);
        return () => {
            window.clearInterval(clock);
            window.clearInterval(refresh);
            document.removeEventListener("visibilitychange", onVisibility);
        };
    }, [fetchData]);

    const todayRecord = history.find(record => attendanceDate(record.date) === today);
    const missingYesterday = history.some(record =>
        attendanceDate(record.date) === maxCorrectionDate && record.checkIn && !record.checkOut
    );
    const reminderTimeReached = now.toLocaleTimeString("en-GB", {
        timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit",
    }) >= "19:15";
    const showCheckoutReminder = reminderTimeReached && todayRecord?.checkIn &&
        !todayRecord?.checkOut && dismissedReminderDate !== today;

    // ============================================================
    // FORM CHANGE
    // ============================================================

    const handleCorrectionChange =
        (
            event
        ) => {
            const {
                name,
                value,
            } =
                event.target;

            setCorrectionForm(
                (
                    previous
                ) => ({
                    ...previous,

                    [name]:
                        value,
                })
            );
        };

    // ============================================================
    // OPEN MODAL
    // ============================================================

    const openCorrectionModal =
        () => {
            if (
                isDeleted
            ) {
                toast.error(
                    "Your employee account is deactivated."
                );

                return;
            }

            setCorrectionForm(
                {
                    date:
                        "",

                    checkInTime:
                        "",

                    checkOutTime:
                        "",

                    reason:
                        "",
                }
            );

            setRequestError("");
            setRequestSent(false);
            setPunchType("both");
            setShowCorrectionModal(
                true
            );
        };

    // ============================================================
    // SUBMIT CORRECTION
    // ============================================================

    const submitCorrection = async (event) => {
        event.preventDefault();
        if (correctionSubmitting) return;
        const { date, checkInTime, checkOutTime, reason } = correctionForm;
        const checkIn = punchType === "out" ? undefined : checkInTime;
        const checkOut = punchType === "in" ? undefined : checkOutTime;
        let error = "";
        if (!date) error = "Select the attendance date.";
        else if (date > maxCorrectionDate) error = "Select a past attendance date.";
        else if (punchType !== "out" && !checkIn) error = "Enter the missing check-in time.";
        else if (punchType !== "in" && !checkOut) error = "Enter the missing checkout time.";
        else if (checkIn && checkOut && checkOut <= checkIn) error = "Checkout must be after check-in.";
        else if (!reason.trim()) error = "Enter a reason for the request.";
        setRequestError(error);
        if (error) return;

        setCorrectionSubmitting(true);
        try {
            const { data } = await api.post("/attendance/correction", {
                date, checkInTime: checkIn, checkOutTime: checkOut, reason: reason.trim(),
            });
            if (data?.request) {
                setCorrectionRequests(current => [data.request, ...current.filter(item => item._id !== data.request._id)]);
            }
            setShowCorrectionModal(false);
            setRequestSent(true);
            toast.success("Request sent to HR for approval.");
            await fetchData();
        } catch (error) {
            setRequestError(error.response?.data?.error || error.message || "Could not send the request. Please try again.");
        } finally {
            setCorrectionSubmitting(false);
        }
    };

    if (
        loading
    ) {
        return (
            <Loading />
        );
    }

    return (
        <div className="animate-fade-in">

            {/* =====================================================
                HEADER
            ===================================================== */}

            <div className="page-header">

                <h1 className="page-title">
                    Attendance
                </h1>

                <p className="page-subtitle">
                    Track your work hours
                    and daily check-ins
                </p>

            </div>

            {/* =====================================================
                DEACTIVATED WARNING / NORMAL CLOCK IN
            ===================================================== */}

            {isDeleted ? (

                <div className="mb-8 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center">

                    <p className="text-rose-600">
                        You can no longer
                        clock in or out
                        because your employee
                        records have been
                        marked as deleted.
                    </p>

                </div>

            ) : (

                <div className="mb-8">

                    {missingYesterday && (
                        <p role="status" className="mb-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
                            Yesterday’s checkout is missing. You can clock in today and raise a request for yesterday’s checkout.
                        </p>
                    )}
                    <CheckInButton
                        showCheckoutReminder={showCheckoutReminder}
                        attendanceDate={today}
                        onDismissReminder={() => setDismissedReminderDate(today)}
                        todayRecord={
                            todayRecord
                        }
                        onAction={
                            fetchData
                        }
                    />

                </div>

            )}

            {/* =====================================================
                EXISTING ATTENDANCE STATS
            ===================================================== */}

            <AttendanceStats
                history={
                    history
                }
            />

            {/* =====================================================
                EMPLOYEE ATTENDANCE CORRECTION
            ===================================================== */}

            <div className="mb-8 mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

                <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between">

                    <div className="flex items-start gap-4">

                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">

                            <PencilLine
                                size={
                                    20
                                }
                            />

                        </div>

                        <div>

                            <div className="flex flex-wrap items-center gap-2">

                                <h3 className="font-semibold text-slate-900">
                                    Attendance Requests
                                </h3>

                            </div>

                            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-500">
                                Request a missing check-in or checkout for admin approval.
                            </p>

                            <div className="mt-3 flex flex-wrap gap-4 text-xs">

                                <div className="flex items-center gap-1.5 text-slate-500">

                                    <CalendarDays
                                        size={
                                            14
                                        }
                                    />

                                    Past dates only

                                </div>

                            </div>

                        </div>

                    </div>

                    <button
                        type="button"
                        onClick={
                            openCorrectionModal
                        }
                        disabled={isDeleted}
                        className="btn-primary shrink-0 disabled:opacity-50"
                    >
                        Raise Attendance Request
                    </button>

                </div>

            </div>

            {/* =====================================================
                HISTORY
            ===================================================== */}

            {requestSent && (
                <p role="status" className="mb-4 rounded-xl bg-emerald-50 p-4 text-sm font-medium text-emerald-900">
                    Request sent to HR for approval.
                </p>
            )}
            {correctionRequests.length > 0 && (
                <section className="card mb-6 space-y-3 p-5">
                    <h3 className="font-semibold">My attendance requests</h3>
                    <ul className="space-y-2 text-sm">
                        {correctionRequests.map(request => (
                            <li key={request._id} className="rounded-lg border border-slate-200 p-3">
                                <strong>{request.date}</strong> · {request.status === "PENDING" ? "Pending Approval" : request.status === "APPROVED" ? "Approved" : "Rejected"}
                                {request.reviewReason && <p className="mt-1">{request.reviewReason}</p>}
                            </li>
                        ))}
                    </ul>
                </section>
            )}
            <AttendanceHistory
                today={today}
                correctionRequests={correctionRequests}
                history={
                    history
                }
            />

            {/* =====================================================
                CORRECTION MODAL
            ===================================================== */}

            {showCorrectionModal && createPortal(

                <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm">

                    <div role="dialog" aria-modal="true" aria-labelledby="raise-attendance-title" className="flex max-h-[calc(100dvh-2rem)] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">

                        {/* HEADER */}

                        <div className="flex shrink-0 items-start justify-between border-b border-slate-100 px-6 py-5">

                            <div>

                                <h2 id="raise-attendance-title" className="text-lg font-bold text-slate-900">
                                    Raise Attendance Request
                                </h2>

                                <p className="mt-1 text-xs text-slate-500">
                                    Enter your actual
                                    clock-in and
                                    clock-out details
                                    for a missed date.
                                </p>

                            </div>

                            <button
                                type="button"
                                disabled={
                                    correctionSubmitting
                                }
                                onClick={() =>
                                    setShowCorrectionModal(
                                        false
                                    )
                                }
                                aria-label="Close attendance request"
                                autoFocus
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
                            >

                                <X
                                    size={
                                        18
                                    }
                                />

                            </button>

                        </div>

                        {/* FORM */}

                        <form
                            noValidate
                            onSubmit={
                                submitCorrection
                            }
                            className="min-h-0 space-y-5 overflow-y-auto overscroll-contain p-6"
                        >

                            {/* DATE */}

                            <div>

                                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                                    Attendance Date
                                </label>

                                <input
                                    type="date"
                                    name="date"
                                    value={
                                        correctionForm.date
                                    }
                                    max={
                                        maxCorrectionDate
                                    }
                                    onChange={
                                        handleCorrectionChange
                                    }
                                    required
                                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-700 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                                />

                                <p className="mt-1 text-[11px] text-slate-400">
                                    Only previous
                                    dates can be
                                    selected.
                                </p>

                            </div>

                            <label className="block text-sm font-medium text-slate-700">
                                Missing punch
                                <select className="mt-1 block w-full" value={punchType} onChange={event => setPunchType(event.target.value)}>
                                    <option value="in">Check-in only</option>
                                    <option value="out">Checkout only</option>
                                    <option value="both">Both</option>
                                </select>
                            </label>

                            {/* TIMES */}

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                                <div>

                                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                                        Clock In
                                    </label>

                                    <input
                                        type="time"
                                        name="checkInTime"
                                        disabled={punchType === "out"}
                                        value={
                                            correctionForm.checkInTime
                                        }
                                        onChange={
                                            handleCorrectionChange
                                        }
                                        required
                                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-700 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                                    />

                                </div>

                                <div>

                                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                                        Clock Out
                                    </label>

                                    <input
                                        type="time"
                                        name="checkOutTime"
                                        disabled={punchType === "in"}
                                        value={
                                            correctionForm.checkOutTime
                                        }
                                        onChange={
                                            handleCorrectionChange
                                        }
                                        required
                                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-700 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                                    />

                                </div>

                            </div>

                            {/* REASON */}

                            <div>

                                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                                    Reason
                                </label>

                                <textarea
                                    name="reason"
                                    value={
                                        correctionForm.reason
                                    }
                                    onChange={
                                        handleCorrectionChange
                                    }
                                    required
                                    maxLength={
                                        300
                                    }
                                    rows={
                                        3
                                    }
                                    placeholder="Example: Forgot to mark attendance yesterday"
                                    className="w-full resize-none rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-700 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                                />

                                <p className="mt-1 text-right text-[10px] text-slate-400">
                                    {
                                        correctionForm.reason.length
                                    }
                                    /300
                                </p>

                            </div>

                            {/* IMPORTANT NOTE */}

                            <div className="rounded-xl border border-amber-100 bg-amber-50 p-3 text-xs leading-relaxed text-amber-800">

                                <strong>
                                    Note:
                                </strong>{" "}

                                Use this form for missing punches. Contact HR to change a time that is already recorded.
                            </div>

                            {requestError && (
                                <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{requestError}</p>
                            )}

                            {/* BUTTONS */}

                            <div className="flex gap-3 border-t border-slate-100 pt-4">

                                <button
                                    type="button"
                                    disabled={
                                        correctionSubmitting
                                    }
                                    onClick={() =>
                                        setShowCorrectionModal(
                                            false
                                        )
                                    }
                                    className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    disabled={
                                        correctionSubmitting
                                    }
                                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                                >

                                    {correctionSubmitting ? (

                                        <>
                                            <Clock3
                                                size={
                                                    16
                                                }
                                                className="animate-spin"
                                            />

                                            Saving...
                                        </>

                                    ) : (

                                        <>
                                            <CheckCircle2
                                                size={
                                                    16
                                                }
                                            />

                                            Send Request
                                        </>

                                    )}

                                </button>

                            </div>

                        </form>
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
};

export default Attendance;