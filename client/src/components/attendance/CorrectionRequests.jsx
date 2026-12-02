import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import toast from "react-hot-toast";
import api from "../../api/axios";

const punch = (value) => value ? new Date(value).toLocaleTimeString("en-IN", {
    timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit",
}) : "—";

export default function CorrectionRequests({ onClose }) {
    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        let active = true;
        api.get("/attendance/admin/correction-requests")
            .then(({ data }) => { if (active) setRequests(data.data); })
            .catch(() => { if (active) setError("Could not load attendance requests."); })
            .finally(() => { if (active) setLoading(false); });
        return () => { active = false; };
    }, []);

    const review = async (event, request) => {
        event.preventDefault();
        if (busy) return;
        const decision = event.nativeEvent.submitter?.value;
        if (!decision) return;
        const reason = new FormData(event.currentTarget).get("reason").trim();
        if (decision === "REJECTED" && !reason) {
            toast.error("Enter a reason for rejecting the request.");
            return;
        }
        setBusy(true);
        try {
            const response = await api.patch("/attendance/admin/correction-requests/" + request._id, { decision, reason });
            setRequests(current => current.filter(item => item._id !== request._id));
            toast.success(response.data.message);
        } catch (err) {
            toast.error(err.response?.data?.error || "Could not review the request.");
        } finally {
            setBusy(false);
        }
    };

    return createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/40 p-4">
            <section role="dialog" aria-modal="true" aria-labelledby="attendance-requests-title" className="flex max-h-[90dvh] w-full max-w-2xl flex-col rounded-xl bg-white shadow-xl">
                <header className="flex shrink-0 items-center justify-between gap-4 border-b p-4">
                    <h2 id="attendance-requests-title" className="font-semibold">Attendance Correction Requests</h2>
                    <button className="rounded-full p-2 text-slate-600 hover:bg-slate-100" type="button" onClick={onClose} disabled={busy} aria-label="Close attendance correction requests" autoFocus><X size={20} /></button>
                </header>
                <div className="min-h-0 space-y-3 overflow-y-auto overscroll-contain p-4">
                    {loading && <p role="status">Loading requests…</p>}
                    {error && <p role="alert">{error}</p>}
                    {!loading && !error && !requests.length && <p>No pending requests.</p>}
                    {requests.map(request => (
                        <form className="space-y-3 rounded-xl border border-slate-200 p-4" key={request._id} onSubmit={event => review(event, request)}>
                            <h3 className="font-semibold">{request.employeeId?.name || [request.employeeId?.firstName, request.employeeId?.lastName].filter(Boolean).join(" ") || "Employee"}</h3>
                            <p className="text-sm text-slate-600"><strong>Attendance date</strong> {request.date}</p>
                            <div className="rounded-lg bg-slate-50 p-3 text-sm">
                                <p className="font-medium">Employee reason</p>
                                <p className="mt-1 whitespace-pre-wrap break-words">{request.reason}</p>
                            </div>
                            <dl className="grid grid-cols-2 gap-2 text-sm">
                                <div><dt>Recorded check-in</dt><dd>{punch(request.original?.checkIn)}</dd></div>
                                <div><dt>Requested check-in</dt><dd>{punch(request.requested?.checkIn)}</dd></div>
                                <div><dt>Recorded checkout</dt><dd>{punch(request.original?.checkOut)}</dd></div>
                                <div><dt>Requested checkout</dt><dd>{punch(request.requested?.checkOut)}</dd></div>
                            </dl>
                            <label className="block text-sm">
                                Review note (required to reject)
                                <input name="reason" maxLength={500} className="mt-1 block w-full" />
                            </label>
                            <div className="flex gap-2">
                                <button type="submit" value="APPROVED" className="btn-primary" disabled={busy}>Approve</button>
                                <button type="submit" value="REJECTED" className="btn-secondary" disabled={busy}>Reject</button>
                            </div>
                        </form>
                    ))}
                </div>
            </section>
        </div>,
        document.body
    );
}
