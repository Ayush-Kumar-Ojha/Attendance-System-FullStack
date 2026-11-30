export const MONTHLY_PAID_LEAVE_LIMIT = 3;
const CARRYOVER_START = "2026-11";
const DAY = 24 * 60 * 60 * 1000;

export const indiaDate = (date = new Date()) => new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
}).format(date);

const calendarDate = (value) => {
  if (!value) return "";
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : indiaDate(date);
};

const monthStart = (month) => Date.parse(month + "-01T00:00:00.000Z");
const nextMonth = (month) => {
  const date = new Date(monthStart(month));
  date.setUTCMonth(date.getUTCMonth() + 1);
  return date.toISOString().slice(0, 7);
};

export const daysInMonth = (leave, month) => {
  const start = calendarDate(leave.startDate);
  const end = calendarDate(leave.endDate || leave.startDate);
  if (!start || !end || start > end) return 0;
  if (leave.type === "HALF_DAY") return start.startsWith(month) ? 0.5 : 0;
  const first = Math.max(Date.parse(start), monthStart(month));
  const last = Math.min(Date.parse(end), monthStart(nextMonth(month)) - DAY);
  return Math.max(0, (last - first) / DAY + 1);
};

export const usesPaidBalance = (leave) =>
  leave.type !== "COMPENSATORY" && !leave.isLop && leave.paymentType !== "UNPAID";

export const getPaidAllowance = (leaves, month, joinDate) => {
  const joiningMonth = calendarDate(joinDate).slice(0, 7);
  if (joiningMonth && month < joiningMonth) return { allowance: 0, carriedIn: 0 };
  const firstMonth = joiningMonth > CARRYOVER_START ? joiningMonth : CARRYOVER_START;
  const approved = leaves.filter(leave => leave.status === "APPROVED" && usesPaidBalance(leave));
  let carriedIn = 0;
  for (let previous = firstMonth; previous < month; previous = nextMonth(previous)) {
    const used = approved.reduce((total, leave) => total + daysInMonth(leave, previous), 0);
    carriedIn = Math.max(0, carriedIn + MONTHLY_PAID_LEAVE_LIMIT - used);
  }
  return { allowance: MONTHLY_PAID_LEAVE_LIMIT + carriedIn, carriedIn };
};

export const exceedsPaidAllowance = (leaves, request, joinDate) => {
  const firstMonth = calendarDate(request.startDate).slice(0, 7);
  const lastMonth = calendarDate(request.endDate || request.startDate).slice(0, 7);
  if (!firstMonth || !lastMonth) return false;
  const potential = leaves.filter(leave =>
    usesPaidBalance(leave) && ["PENDING", "APPROVED"].includes(leave.status)
  );
  const projected = [...leaves, { ...request, status: "APPROVED" }];
  for (let month = firstMonth; month <= lastMonth; month = nextMonth(month)) {
    const used = potential.reduce((total, leave) => total + daysInMonth(leave, month), 0);
    if (used + daysInMonth(request, month) > getPaidAllowance(projected, month, joinDate).allowance) {
      return true;
    }
  }
  return false;
};
