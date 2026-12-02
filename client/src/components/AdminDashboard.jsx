import CorrectionRequests from "./attendance/CorrectionRequests";

import {
    useState,
    useEffect,
    useMemo,
    useRef,
} from "react";

import {
    createPortal,
} from "react-dom";

import {
    useNavigate,
} from "react-router-dom";

import {
    UsersIcon,
    CalendarIcon,
    Building2Icon,
    FileTextIcon,
    FileText,
    FileX,
    ClockIcon,
    LogOutIcon,
    UserXIcon,
    X,
    Search,
    ChevronRight,
    FolderOpen,
    Download,
    Loader2,
    UserRoundCheck,
    CalendarDays,
    Clock3,
} from "lucide-react";

import {
    useDepartments,
} from "../hooks/useDepartments";

import api from "../api/axios";

import toast from "react-hot-toast";

// ============================================================
// ATTENDANCE DONUT
// ============================================================

const AttendanceDonut = ({
    percent,
}) => {
    const radius =
        45;

    const circumference =
        2 *
        Math.PI *
        radius;

    const offset =
        circumference -
        (percent / 100) *
            circumference;

    return (
        <div className="relative h-28 w-28 shrink-0">

            <svg
                viewBox="0 0 100 100"
                className="h-full w-full -rotate-90"
            >

                <circle
                    cx="50"
                    cy="50"
                    r={radius}
                    fill="none"
                    stroke="#e2e8f0"
                    strokeWidth="10"
                />

                <circle
                    cx="50"
                    cy="50"
                    r={radius}
                    fill="none"
                    stroke="#4f46e5"
                    strokeWidth="10"
                    strokeDasharray={
                        circumference
                    }
                    strokeDashoffset={
                        offset
                    }
                    strokeLinecap="round"
                />

            </svg>

            <div className="absolute inset-0 flex items-center justify-center">

                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-indigo-600 text-lg font-bold text-white shadow-md">
                    {percent}%
                </span>

            </div>

        </div>
    );
};

// ============================================================
// ADMIN DASHBOARD
// ============================================================

const AdminDashboard = ({
    data,
}) => {
    const navigate =
        useNavigate();

    const {
        departments,
    } =
        useDepartments();

    const [
        activeModal,
        setActiveModal,
    ] =
        useState(
            null
        );

    // ============================================================
    // EMPLOYEE DOCUMENTS
    // ============================================================

    const [
        showDocsModal,
        setShowDocsModal,
    ] =
        useState(
            false
        );

    const [
        selectedEmpId,
        setSelectedEmpId,
    ] =
        useState(
            ""
        );

    const [
        selectedEmpDocs,
        setSelectedEmpDocs,
    ] =
        useState(
            []
        );

    const [
        loadingDocs,
        setLoadingDocs,
    ] =
        useState(
            false
        );

    // ============================================================
    // QUICK EMPLOYEE SEARCH
    // ============================================================

    const [
        searchTerm,
        setSearchTerm,
    ] =
        useState(
            ""
        );

    const [
        employees,
        setEmployees,
    ] =
        useState(
            []
        );

    const [
        isSearching,
        setIsSearching,
    ] =
        useState(
            false
        );

    const searchRef =
        useRef(
            null
        );

    // ============================================================
    // ATTENDANCE OVERVIEW
    // NEW FUNCTIONALITY
    // ============================================================

    const getTodayIST =
        () => {
            return new Date().toLocaleDateString(
                "en-CA",
                {
                    timeZone:
                        "Asia/Kolkata",
                }
            );
        };

    const [
        attendanceOverviewDate,
        setAttendanceOverviewDate,
    ] =
        useState(
            getTodayIST()
        );

    const [
        attendanceOverview,
        setAttendanceOverview,
    ] =
        useState({
            presentCount:
                0,

            employees:
                [],
        });

    const [
        attendanceOverviewLoading,
        setAttendanceOverviewLoading,
    ] =
        useState(
            false
        );

    // ============================================================
    // FETCH ATTENDANCE OVERVIEW
    // NEW FUNCTIONALITY
    // ============================================================

    useEffect(
        () => {
            const fetchAttendanceOverview =
                async () => {
                    try {
                        setAttendanceOverviewLoading(
                            true
                        );

                        const response =
                            await api.get(
                                "/attendance/admin/daily-overview",
                                {
                                    params: {
                                        date:
                                            attendanceOverviewDate,
                                    },
                                }
                            );

                        setAttendanceOverview({
                            presentCount:
                                response.data
                                    ?.presentCount ??
                                0,

                            employees:
                                response.data
                                    ?.employees ||
                                [],
                        });

                    } catch (
                        error
                    ) {
                        console.error(
                            "Failed to load attendance overview:",
                            error
                        );

                        setAttendanceOverview({
                            presentCount:
                                0,

                            employees:
                                [],
                        });

                        toast.error(
                            error.response
                                ?.data
                                ?.error ||
                                "Failed to load attendance overview"
                        );

                    } finally {
                        setAttendanceOverviewLoading(
                            false
                        );
                    }
                };

            if (
                attendanceOverviewDate
            ) {
                fetchAttendanceOverview();
            }

        },
        [
            attendanceOverviewDate,
        ]
    );

    // ============================================================
    // ATTENDANCE OVERVIEW FORMATTERS
    // NEW FUNCTIONALITY
    // ============================================================

    const formatAttendanceTime =
        (
            value
        ) => {
            if (
                !value
            ) {
                return "-";
            }

            try {
                return new Date(
                    value
                ).toLocaleTimeString(
                    "en-IN",
                    {
                        timeZone:
                            "Asia/Kolkata",

                        hour:
                            "2-digit",

                        minute:
                            "2-digit",

                        hour12:
                            true,
                    }
                );

            } catch {
                return "-";
            }
        };

    const formatWorkingHours =
        (
            hours
        ) => {
            if (
                hours ===
                    null ||
                hours ===
                    undefined ||
                Number.isNaN(
                    Number(
                        hours
                    )
                )
            ) {
                return "-";
            }

            const totalMinutes =
                Math.max(
                    0,
                    Math.round(
                        Number(
                            hours
                        ) *
                            60
                    )
                );

            const hourPart =
                Math.floor(
                    totalMinutes /
                        60
                );

            const minutePart =
                totalMinutes %
                60;

            return `${hourPart}h ${minutePart}m`;
        };

    const formatAttendanceDate =
        (
            date
        ) => {
            if (
                !date
            ) {
                return "";
            }

            try {
                return new Date(
                    `${date}T12:00:00+05:30`
                ).toLocaleDateString(
                    "en-GB",
                    {
                        timeZone:
                            "Asia/Kolkata",

                        day:
                            "2-digit",

                        month:
                            "short",

                        year:
                            "numeric",
                    }
                );

            } catch {
                return date;
            }
        };

    // ============================================================
    // FETCH EMPLOYEES
    // ============================================================

    useEffect(
        () => {
            const fetchEmployees =
                async () => {
                    try {
                        const res =
                            await api.get(
                                "/employees"
                            );

                        const list =
                            Array.isArray(
                                res.data
                            )
                                ? res.data
                                : res.data
                                      ?.employees ||
                                  [];

                        setEmployees(
                            list.filter(
                                (
                                    employee
                                ) =>
                                    !employee.isDeleted
                            )
                        );

                    } catch (
                        error
                    ) {
                        console.error(
                            "Failed to load employees for search",
                            error
                        );
                    }
                };

            fetchEmployees();

        },
        []
    );

    // ============================================================
    // EMPLOYEE DOCUMENTS
    // ============================================================

    const fetchEmployeeDocs =
        async (
            empId
        ) => {
            if (
                !empId
            ) {
                setSelectedEmpDocs(
                    []
                );

                return;
            }

            setLoadingDocs(
                true
            );

            try {
                const res =
                    await api.get(
                        `/employees/${empId}/documents`
                    );

                setSelectedEmpDocs(
                    res.data
                        ?.documents ||
                        []
                );

            } catch (
                error
            ) {
                console.error(
                    "Failed to load employee documents",
                    error
                );

                setSelectedEmpDocs(
                    []
                );

            } finally {
                setLoadingDocs(
                    false
                );
            }
        };

    // ============================================================
    // DOWNLOAD EMPLOYEE DOCUMENT
    // ============================================================

    const handleDownloadDocument =
        async (
            employeeId,
            documentId,
            fileName
        ) => {
            if (
                !employeeId ||
                !documentId
            ) {
                alert(
                    "Document information is missing."
                );

                return;
            }

            try {
                const response =
                    await api.get(
                        `/employees/${employeeId}/documents/${documentId}/download`,
                        {
                            responseType:
                                "blob",
                        }
                    );

                const contentType =
                    response.headers[
                        "content-type"
                    ] ||
                    "application/octet-stream";

                const blob =
                    new Blob(
                        [
                            response.data,
                        ],
                        {
                            type:
                                contentType,
                        }
                    );

                const url =
                    window.URL.createObjectURL(
                        blob
                    );

                const link =
                    document.createElement(
                        "a"
                    );

                link.href =
                    url;

                link.download =
                    fileName ||
                    "employee-document";

                document.body.appendChild(
                    link
                );

                link.click();

                link.remove();

                setTimeout(
                    () => {
                        window.URL.revokeObjectURL(
                            url
                        );
                    },
                    1000
                );

            } catch (
                error
            ) {
                console.error(
                    "Employee document download failed:",
                    error
                );

                let message =
                    "Failed to download employee document.";

                if (
                    error.response
                        ?.data instanceof
                    Blob
                ) {
                    try {
                        const text =
                            await error.response.data.text();

                        const parsed =
                            JSON.parse(
                                text
                            );

                        message =
                            parsed.error ||
                            message;

                        console.error(
                            "Backend download error:",
                            parsed
                        );

                    } catch {
                        // Ignore JSON parsing error
                    }
                }

                alert(
                    message
                );
            }
        };

    // ============================================================
    // QUICK SEARCH
    // ============================================================

    const searchResults =
        useMemo(
            () => {
                if (
                    !searchTerm.trim()
                ) {
                    return [];
                }

                const term =
                    searchTerm.toLowerCase();

                return employees.filter(
                    (
                        employee
                    ) => {
                        const name =
                            `${employee.firstName || ""} ${employee.lastName || ""}`.toLowerCase();

                        const code =
                            (
                                employee.employeeCode ||
                                ""
                            ).toLowerCase();

                        const dept =
                            (
                                employee.department ||
                                ""
                            ).toLowerCase();

                        return (
                            name.includes(
                                term
                            ) ||
                            code.includes(
                                term
                            ) ||
                            dept.includes(
                                term
                            )
                        );
                    }
                );
            },
            [
                searchTerm,
                employees,
            ]
        );

    // ============================================================
    // CLOSE SEARCH ON OUTSIDE CLICK
    // ============================================================

    useEffect(
        () => {
            const handleClickOutside =
                (
                    event
                ) => {
                    if (
                        searchRef.current &&
                        !searchRef.current.contains(
                            event.target
                        )
                    ) {
                        setIsSearching(
                            false
                        );
                    }
                };

            document.addEventListener(
                "mousedown",
                handleClickOutside
            );

            return () =>
                document.removeEventListener(
                    "mousedown",
                    handleClickOutside
                );
        },
        []
    );

    const handleSelectEmployee =
        (
            empId
        ) => {
            setSearchTerm(
                ""
            );

            setIsSearching(
                false
            );

            navigate(
                `/employees/${empId}`
            );
        };

    // ============================================================
    // DASHBOARD STATISTICS
    // ============================================================

    const stats = [
        {
            icon:
                UsersIcon,

            value:
                data.totalEmployees,

            label:
                "Total Employees",

            description:
                "Active workforce",
        },

        {
            icon:
                Building2Icon,

            value:
                departments.length,

            label:
                "Departments",

            description:
                "Organization units",
        },

        {
            icon:
                CalendarIcon,

            value:
                data.todayAttendance,

            label:
                "Today's Attendance",

            description:
                "Checked in today",
        },

        {
            icon:
                FileTextIcon,

            value:
                data.pendingLeaves,

            label:
                "Pending Leaves",

            description:
                "Awaiting approval",
        },
    ];

    const todayStats = [
        {
            key:
                "lateCheckIns",

            icon:
                ClockIcon,

            value:
                data.lateCheckIns ??
                0,

            names:
                data.lateCheckInEmployees,

            label:
                "Late Check-ins",

            description:
                "Checked in late today",

            color:
                "amber",
        },

        {
            key:
                "earlyCheckOuts",

            icon:
                LogOutIcon,

            value:
                data.earlyCheckOuts ??
                0,

            names:
                data.earlyCheckOutEmployees,

            label:
                "Early Check-outs",

            description:
                "Left before full hours",

            color:
                "rose",
        },

        {
            key:
                "notCheckedIn",

            icon:
                UserXIcon,

            value:
                data.notCheckedInYet ??
                0,

            names:
                data.notCheckedInEmployees,

            label:
                "Not Checked In Yet",

            description:
                "No activity today",

            color:
                "slate",
        },

        {
            key:
                "weekendHolidayWork",

            icon:
                CalendarIcon,

            value:
                data.weekendHolidayWorkCount ??
                0,

            names:
                data.weekendHolidayWorkEmployees,

            label:
                "Weekend / Holiday Work",

            description:
                "Worked extra / comp off",

            color:
                "amber",
        },
    ];

    const colorMap = {
        amber:
            "bg-amber-50 text-amber-600 group-hover:bg-amber-100",

        rose:
            "bg-rose-50 text-rose-600 group-hover:bg-rose-100",

        slate:
            "bg-slate-100 text-slate-600 group-hover:bg-slate-200",
    };

    const activeStat =
        todayStats.find(
            (
                stat
            ) =>
                stat.key ===
                activeModal
        );

    // ============================================================
    // UI
    // ============================================================

    const [showCorrectionRequests, setShowCorrectionRequests] = useState(false);

    return (
        <div className="animate-fade-in-up space-y-6">
            {showCorrectionRequests && <CorrectionRequests onClose={() => setShowCorrectionRequests(false)} />}

            {/* =====================================================
                HEADER
            ===================================================== */}

            <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">

                <div className="page-header">

                    <h1 className="page-title animate-title-slide">
                        Dashboard
                    </h1>

                    <p className="page-subtitle">
                        Welcome back, Admin -
                        here's your overview
                    </p>

                </div>

                {/* DASHBOARD ACTIONS */}
                <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap sm:gap-2.5">

                    <button type="button" className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-100" onClick={() => setShowCorrectionRequests(true)}>
                        <Clock3 size={16} aria-hidden="true" />
                        Attendance Correction Requests
                    </button>
                    {/* EMPLOYEE DOCUMENTS BUTTON */}
                    <button
                        type="button"
                        onClick={() =>
                            setShowDocsModal(
                                true
                            )
                        }
                        className="flex shrink-0 cursor-pointer items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
                    >
                        <FolderOpen
                            size={
                                15
                            }
                        />

                        Employee Documents
                    </button>

                    {/* EMPLOYEE SEARCH BAR */}

                    <div
                        ref={
                            searchRef
                        }
                        className="relative w-full sm:w-80"
                    >

                        <div className="relative">

                            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                            <input
                                type="text"
                                value={
                                    searchTerm
                                }
                                onFocus={() =>
                                    setIsSearching(
                                        true
                                    )
                                }
                                onChange={(
                                    event
                                ) => {
                                    setSearchTerm(
                                        event.target.value
                                    );

                                    setIsSearching(
                                        true
                                    );
                                }}
                                placeholder="Search employee by name..."
                                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm shadow-xs outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                            />

                            {searchTerm && (

                                <button
                                    onClick={() =>
                                        setSearchTerm(
                                            ""
                                        )
                                    }
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                                >
                                    <X
                                        size={
                                            15
                                        }
                                    />
                                </button>

                            )}

                        </div>

                        {/* AUTOCOMPLETE */}

                        {isSearching &&
                            searchTerm.trim() && (

                                <div className="animate-modal-in absolute left-0 right-0 top-full z-40 mt-2 max-h-72 overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 shadow-xl">

                                    {searchResults.length ===
                                    0 ? (

                                        <div className="p-4 text-center text-xs text-slate-400">
                                            No employee
                                            found matching
                                            "
                                            {
                                                searchTerm
                                            }
                                            "
                                        </div>

                                    ) : (

                                        searchResults.map(
                                            (
                                                employee
                                            ) => {
                                                const empId =
                                                    employee._id ||
                                                    employee.id;

                                                const name =
                                                    `${employee.firstName || ""} ${employee.lastName || ""}`.trim();

                                                return (

                                                    <div
                                                        key={
                                                            empId
                                                        }
                                                        onClick={() =>
                                                            handleSelectEmployee(
                                                                empId
                                                            )
                                                        }
                                                        className="flex cursor-pointer items-center justify-between rounded-lg p-2.5 transition hover:bg-slate-50"
                                                    >

                                                        <div className="flex items-center gap-3">

                                                            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
                                                                {employee
                                                                    .firstName
                                                                    ?.[0] ||
                                                                    "E"}
                                                            </div>

                                                            <div>

                                                                <p className="text-sm font-semibold text-slate-800">
                                                                    {
                                                                        name
                                                                    }
                                                                </p>

                                                                <p className="text-xs text-slate-500">
                                                                    {employee.position ||
                                                                        "Employee"}{" "}
                                                                    •{" "}
                                                                    {employee.department ||
                                                                        "Dept"}
                                                                </p>

                                                            </div>

                                                        </div>

                                                        <ChevronRight
                                                            size={
                                                                16
                                                            }
                                                            className="text-slate-400"
                                                        />

                                                    </div>

                                                );
                                            }
                                        )

                                    )}

                                </div>

                            )}

                    </div>

                </div>

            </div>

            {/* =====================================================
                STAT CARDS
            ===================================================== */}

            <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">

                {stats.map(
                    (
                        stat
                    ) => {
                        const Icon =
                            stat.icon;

                        return (

                            <div
                                key={
                                    stat.label
                                }
                                className="card card-hover group relative flex items-center justify-between overflow-hidden p-5 sm:p-6"
                            >

                                <div>

                                    <div className="absolute bottom-0 left-0 top-0 w-1 rounded-r-full bg-slate-500/70 transition-colors group-hover:bg-indigo-500/70" />

                                    <p className="text-sm font-medium text-slate-700">
                                        {
                                            stat.label
                                        }
                                    </p>

                                    <p className="mt-1 text-2xl font-bold text-slate-900">
                                        {
                                            stat.value
                                        }
                                    </p>

                                    <p className="mt-1 text-xs text-slate-500">
                                        {
                                            stat.description
                                        }
                                    </p>

                                </div>

                                <Icon className="size-10 rounded-lg bg-slate-100 p-2.5 text-slate-600 transition-colors duration-200 group-hover:bg-indigo-50 group-hover:text-indigo-600" />

                            </div>

                        );
                    }
                )}

            </div>

            {/* =====================================================
                TODAY SNAPSHOT
            ===================================================== */}

            <div className="flex items-center justify-between mb-3">

                <h2 className="text-sm font-semibold text-slate-700">
                    Today's Snapshot
                </h2>

            </div>

            {/* =====================================================
                TODAY SNAPSHOT CARDS
            ===================================================== */}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">

                <div className="card card-hover relative flex items-center gap-5 overflow-hidden p-5 sm:p-6">

                    <div className="absolute bottom-0 left-0 top-0 w-1 rounded-r-full bg-indigo-500/70" />

                    <AttendanceDonut
                        percent={
                            data.attendancePercent ??
                            0
                        }
                    />

                    <div>

                        <p className="text-sm font-medium text-slate-700">
                            Attendance %
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                            of active employees
                            today
                        </p>

                    </div>

                </div>

                {todayStats.map(
                    (
                        stat
                    ) => {
                        const Icon =
                            stat.icon;

                        const isClickable =
                            stat.value >
                            0;

                        return (

                            <div
                                key={
                                    stat.key
                                }
                                onClick={() =>
                                    isClickable &&
                                    setActiveModal(
                                        stat.key
                                    )
                                }
                                className={`card card-hover group relative flex items-center justify-between overflow-hidden p-5 sm:p-6 ${
                                    isClickable
                                        ? "cursor-pointer"
                                        : ""
                                }`}
                            >

                                <div>

                                    <div className="absolute bottom-0 left-0 top-0 w-1 rounded-r-full bg-slate-500/70 transition-colors group-hover:bg-indigo-500/70" />

                                    <p className="text-sm font-medium text-slate-700">
                                        {
                                            stat.label
                                        }
                                    </p>

                                    <p className="mt-1 text-2xl font-bold text-slate-900">
                                        {
                                            stat.value
                                        }
                                    </p>

                                    <p className="mt-1 text-xs text-slate-500">

                                        {isClickable
                                            ? "Click to view names"
                                            : stat.description}

                                    </p>

                                </div>

                                <Icon
                                    className={`size-10 rounded-lg p-2.5 transition-colors duration-200 ${colorMap[stat.color]}`}
                                />

                            </div>

                        );
                    }
                )}

            </div>
                        {/* =====================================================
                ATTENDANCE OVERVIEW
                NEW FUNCTIONALITY
            ===================================================== */}

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

                {/* HEADER */}

                <div className="flex flex-col gap-4 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">

                    <div className="flex items-center gap-3">

                        <div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600">

                            <UserRoundCheck
                                size={
                                    20
                                }
                            />

                        </div>

                        <div>

                            <h2 className="text-base font-bold text-slate-900">
                                Attendance Overview
                            </h2>

                            <p className="mt-0.5 text-xs text-slate-500">
                                View employee attendance for any selected date
                            </p>

                        </div>

                    </div>

                    {/* DATE SELECTOR */}

                    <div className="relative">

                        <CalendarDays
                            size={
                                16
                            }
                            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                        />

                        <input
                            type="date"
                            value={
                                attendanceOverviewDate
                            }
                            max={
                                getTodayIST()
                            }
                            onChange={(
                                event
                            ) =>
                                setAttendanceOverviewDate(
                                    event.target.value
                                )
                            }
                            className="cursor-pointer rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm font-medium text-slate-700 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                        />

                    </div>

                </div>

                {/* ATTENDANCE SUMMARY */}

                <div className="border-b border-slate-100 bg-slate-50/50 px-5 py-5 sm:px-6">

                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

                        <div>

                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                Present Employees
                            </p>

                            <div className="mt-1 flex items-end gap-2">

                                <p className="text-3xl font-bold text-slate-900">

                                    {attendanceOverviewLoading
                                        ? "-"
                                        : attendanceOverview.presentCount}

                                </p>

                                <p className="mb-1 text-xs text-slate-500">
                                    employees
                                </p>

                            </div>

                        </div>

                        {!attendanceOverviewLoading && (

                            <p className="text-sm text-slate-500">

                                <span className="font-semibold text-slate-700">
                                    {
                                        attendanceOverview.presentCount
                                    }
                                </span>{" "}
                                employees present on{" "}

                                <span className="font-semibold text-slate-700">
                                    {
                                        formatAttendanceDate(
                                            attendanceOverviewDate
                                        )
                                    }
                                </span>

                            </p>

                        )}

                    </div>

                </div>

                {/* LOADING */}

                {attendanceOverviewLoading ? (

                    <div className="flex items-center justify-center gap-2 py-14 text-sm text-slate-500">

                        <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />

                        <span>
                            Loading attendance...
                        </span>

                    </div>

                ) : attendanceOverview.employees.length ===
                  0 ? (

                    /* EMPTY STATE */

                    <div className="px-6 py-14 text-center">

                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100">

                            <UserRoundCheck className="h-5 w-5 text-slate-400" />

                        </div>

                        <p className="mt-3 text-sm font-semibold text-slate-700">
                            No employees present
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                            No attendance records were found for{" "}
                            {
                                formatAttendanceDate(
                                    attendanceOverviewDate
                                )
                            }.
                        </p>

                    </div>

                ) : (

                    /* ATTENDANCE TABLE */

                    <div className="overflow-x-auto">

                        <table className="w-full">

                            <thead>

                                <tr className="border-b border-slate-200 bg-slate-50">

                                    <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                                        Employee
                                    </th>

                                    <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                                        Check In
                                    </th>

                                    <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                                        Check Out
                                    </th>

                                    <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                                        Working Hours
                                    </th>

                                </tr>

                            </thead>

                            <tbody className="divide-y divide-slate-100">

                                {attendanceOverview.employees.map(
                                    (
                                        employee
                                    ) => (

                                        <tr
                                            key={
                                                employee.attendanceId ||
                                                employee.employeeId
                                            }
                                            className="transition-colors hover:bg-slate-50/80"
                                        >

                                            {/* EMPLOYEE NAME */}

                                            <td className="px-6 py-4">

                                                <div className="flex items-center gap-3">

                                                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-xs font-bold uppercase text-indigo-600">

                                                        {employee.name
                                                            ?.[0] ||
                                                            "E"}

                                                    </div>

                                                    <p className="whitespace-nowrap text-sm font-semibold text-slate-800">
                                                        {
                                                            employee.name
                                                        }
                                                    </p>

                                                </div>

                                            </td>

                                            {/* CHECK IN */}

                                            <td className="px-6 py-4">

                                                <span className="whitespace-nowrap text-sm font-medium text-slate-700">

                                                    {
                                                        formatAttendanceTime(
                                                            employee.checkIn
                                                        )
                                                    }

                                                </span>

                                            </td>

                                            {/* CHECK OUT */}

                                            <td className="px-6 py-4">

                                                {employee.checkOut ? (

                                                    <span className="whitespace-nowrap text-sm font-medium text-slate-700">

                                                        {
                                                            formatAttendanceTime(
                                                                employee.checkOut
                                                            )
                                                        }

                                                    </span>

                                                ) : attendanceOverviewDate ===
                                                  getTodayIST() ? (

                                                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">

                                                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />

                                                        Working

                                                    </span>

                                                ) : (

                                                    <span className="text-sm text-slate-400">
                                                        -
                                                    </span>

                                                )}

                                            </td>

                                            {/* WORKING HOURS */}

                                            <td className="px-6 py-4">

                                                <span className="inline-flex whitespace-nowrap rounded-lg bg-slate-100 px-2.5 py-1 text-sm font-semibold text-slate-700">

                                                    {
                                                        formatWorkingHours(
                                                            employee.workingHours
                                                        )
                                                    }

                                                </span>

                                            </td>

                                        </tr>

                                    )
                                )}

                            </tbody>

                        </table>

                    </div>

                )}

            </div>

            {/* =====================================================
                SNAPSHOT MODAL
            ===================================================== */}

            {activeStat &&
                createPortal(

                    <div
                        className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/40 p-4 backdrop-blur-md"
                        onClick={() =>
                            setActiveModal(
                                null
                            )
                        }
                    >

                        <div
                            className="animate-modal-in relative w-full max-w-md rounded-2xl bg-white shadow-2xl"
                            onClick={(
                                event
                            ) =>
                                event.stopPropagation()
                            }
                        >

                            <div className="flex items-center justify-between p-6 pb-0">

                                <h2 className="text-lg font-semibold text-slate-800">
                                    {
                                        activeStat.label
                                    }
                                </h2>

                                <button
                                    onClick={() =>
                                        setActiveModal(
                                            null
                                        )
                                    }
                                    className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
                                >

                                    <X className="h-5 w-5" />

                                </button>

                            </div>

                            <div className="p-6">

                                {!activeStat.names ||
                                activeStat.names.length ===
                                    0 ? (

                                    <p className="py-6 text-center text-slate-400">
                                        No one to show
                                    </p>

                                ) : (

                                    <ul className="max-h-80 divide-y divide-slate-100 overflow-y-auto">

                                        {activeStat.names.map(
                                            (
                                                name,
                                                index
                                            ) => (

                                                <li
                                                    key={
                                                        index
                                                    }
                                                    className="py-3 text-sm font-medium text-slate-900"
                                                >
                                                    {
                                                        name
                                                    }
                                                </li>

                                            )
                                        )}

                                    </ul>

                                )}

                            </div>

                        </div>

                    </div>,

                    document.body

                )}
                            {/* =====================================================
                EMPLOYEE DOCUMENT MODAL
                EXISTING FUNCTIONALITY
            ===================================================== */}

            {showDocsModal &&
                createPortal(

                    <div
                        className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/40 p-4 backdrop-blur-md"
                        onClick={() =>
                            setShowDocsModal(
                                false
                            )
                        }
                    >

                        <div
                            className="animate-modal-in relative w-full max-w-lg space-y-4 rounded-2xl bg-white p-6 shadow-2xl"
                            onClick={(
                                event
                            ) =>
                                event.stopPropagation()
                            }
                        >

                            <div className="flex items-center justify-between border-b border-slate-100 pb-3">

                                <div className="flex items-center gap-2.5">

                                    <div className="rounded-lg bg-indigo-100 p-2 text-indigo-700">

                                        <FolderOpen
                                            size={
                                                20
                                            }
                                        />

                                    </div>

                                    <div>

                                        <h2 className="text-base font-bold text-slate-900">
                                            Employee
                                            Documents
                                        </h2>

                                        <p className="text-xs text-slate-500">
                                            Select an
                                            employee to
                                            download their
                                            uploaded files
                                        </p>

                                    </div>

                                </div>

                                <button
                                    onClick={() =>
                                        setShowDocsModal(
                                            false
                                        )
                                    }
                                    className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                                >

                                    <X className="h-5 w-5" />

                                </button>

                            </div>

                            {/* SELECT EMPLOYEE */}

                            <div>

                                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                                    Select
                                    Employee *
                                </label>

                                <select
                                    value={
                                        selectedEmpId
                                    }
                                    onChange={(
                                        event
                                    ) => {
                                        setSelectedEmpId(
                                            event.target.value
                                        );

                                        fetchEmployeeDocs(
                                            event.target.value
                                        );
                                    }}
                                    className="w-full cursor-pointer rounded-xl border border-slate-200 bg-white p-2.5 text-sm outline-none focus:border-indigo-500"
                                >

                                    <option value="">
                                        -- Choose an
                                        Employee --
                                    </option>

                                    {employees.map(
                                        (
                                            employee
                                        ) => (

                                            <option
                                                key={
                                                    employee._id ||
                                                    employee.id
                                                }
                                                value={
                                                    employee._id ||
                                                    employee.id
                                                }
                                            >
                                                {
                                                    employee.firstName
                                                }{" "}
                                                {
                                                    employee.lastName
                                                }{" "}
                                                (
                                                {
                                                    employee.employeeCode
                                                }
                                                )
                                            </option>

                                        )
                                    )}

                                </select>

                            </div>

                            {/* DOCUMENTS LIST */}

                            {selectedEmpId ? (

                                <div className="pt-2">

                                    {loadingDocs ? (

                                        <div className="flex items-center justify-center gap-2 py-8 text-xs text-slate-500">

                                            <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />

                                            <span>
                                                Fetching employee
                                                documents...
                                            </span>

                                        </div>

                                    ) : !selectedEmpDocs ||
                                      selectedEmpDocs.length ===
                                          0 ? (

                                        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-8 text-center">

                                            <FileX
                                                size={
                                                    32
                                                }
                                                className="mx-auto mb-2 text-slate-300"
                                            />

                                            <p className="text-sm font-semibold text-slate-700">
                                                No attachments
                                                found
                                            </p>

                                            <p className="mt-1 text-xs text-slate-400">
                                                This employee
                                                has not uploaded
                                                or attached any
                                                documents yet.
                                            </p>

                                        </div>

                                    ) : (

                                        <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">

                                            {selectedEmpDocs.map(
                                                (
                                                    doc
                                                ) => (

                                                    <div
                                                        key={
                                                            doc._id ||
                                                            doc.name
                                                        }
                                                        className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3"
                                                    >

                                                        <div className="flex min-w-0 items-center gap-3">

                                                            <div className="shrink-0 rounded-lg bg-indigo-100 p-2 text-indigo-700">

                                                                <FileText
                                                                    size={
                                                                        16
                                                                    }
                                                                />

                                                            </div>

                                                            <div className="min-w-0">

                                                                <p className="truncate text-sm font-semibold text-slate-800">
                                                                    {
                                                                        doc.name
                                                                    }
                                                                </p>

                                                                <p className="truncate text-[11px] text-slate-400">
                                                                    {
                                                                        doc.fileName
                                                                    }
                                                                </p>

                                                            </div>

                                                        </div>

                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleDownloadDocument(
                                                                    selectedEmpId,
                                                                    doc._id,
                                                                    doc.fileName ||
                                                                        doc.name
                                                                )
                                                            }
                                                            className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
                                                        >

                                                            <Download
                                                                size={
                                                                    14
                                                                }
                                                            />

                                                            Download

                                                        </button>

                                                    </div>

                                                )
                                            )}

                                        </div>

                                    )}

                                </div>

                            ) : (

                                <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 py-8 text-center text-xs text-slate-400">
                                    Pick an employee
                                    from the dropdown
                                    above to view
                                    their documents.
                                </div>

                            )}

                        </div>

                    </div>,

                    document.body

                )}

        </div>
    );
};

export default AdminDashboard;