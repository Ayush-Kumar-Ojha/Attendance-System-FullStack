import { randomUUID } from "node:crypto";
import mongoose from "mongoose";

const punches = new mongoose.Schema({
    checkIn: Date,
    checkOut: Date,
}, { _id: false });

const schema = new mongoose.Schema({
    employeeId: { type: mongoose.Schema.Types.ObjectId, ref: "Employee", required: true },
    date: { type: String, required: true },
    month: { type: String, required: true },
    // Retain compatibility with the existing compound index and numeric slots.
    slot: { type: String, default: randomUUID },
    requested: { type: punches, required: true },
    original: { type: punches, required: true },
    reason: { type: String, required: true },
    status: { type: String, enum: ["PENDING", "APPROVED", "REJECTED"], default: "PENDING" },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    reviewedAt: Date,
    reviewReason: String,
}, { timestamps: true });

schema.index({ employeeId: 1, month: 1, slot: 1 }, { unique: true });
schema.index({ employeeId: 1, date: 1 }, {
    unique: true,
    partialFilterExpression: { status: "PENDING" },
});

export default mongoose.models.AttendanceCorrectionRequest ||
    mongoose.model("AttendanceCorrectionRequest", schema);
