import React, { useState } from "react";
import { Complaint, ComplaintStatus } from "../types";
import {
  X,
  Sparkles,
  ShieldCheck,
  Building,
  User,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Send,
  Wrench,
  FileText,
} from "lucide-react";

interface ComplaintDetailModalProps {
  complaint: Complaint | null;
  onClose: () => void;
  onUpdateStatus: (id: string, newStatus: ComplaintStatus, assignee?: string, notes?: string) => void;
}

export const ComplaintDetailModal: React.FC<ComplaintDetailModalProps> = ({
  complaint,
  onClose,
  onUpdateStatus,
}) => {
  if (!complaint) return null;

  const [techNotes, setTechNotes] = useState<string>(complaint.technicianNotes || "");
  const [assigneeName, setAssigneeName] = useState<string>(
    complaint.assignedTo || "Maintenance Specialist"
  );

  const handleSaveNotes = () => {
    onUpdateStatus(complaint.id, complaint.status, assigneeName, techNotes);
  };

  const getPriorityBadge = (priority: Complaint["priority"]) => {
    switch (priority) {
      case "Critical":
        return "bg-rose-100 text-rose-800 border-rose-200";
      case "High":
        return "bg-amber-100 text-amber-800 border-amber-200";
      case "Medium":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "Low":
        return "bg-slate-100 text-slate-700 border-slate-200";
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="relative max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-5 shadow-xl">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute right-3.5 top-3.5 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Header */}
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded bg-indigo-900 px-2 py-0.5 text-xs font-mono font-bold text-white">
              Room {complaint.roomNumber}
            </span>
            <span className="rounded border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
              {complaint.category}
            </span>
            <span
              className={`rounded border px-2 py-0.5 text-[11px] font-bold ${getPriorityBadge(
                complaint.priority
              )}`}
            >
              {complaint.priority} Priority
            </span>
          </div>
          <h2 className="text-base font-extrabold text-slate-900 pt-0.5">
            {complaint.summary || complaint.description}
          </h2>
          <p className="text-[11px] text-slate-500">
            Ticket ID: <span className="font-mono text-slate-700 font-bold">{complaint.id}</span> • Reported on{" "}
            {new Date(complaint.timestamp).toLocaleString()}
          </p>
        </div>

        {/* AI Analysis Box */}
        <div className="mt-3.5 rounded-lg border border-indigo-200 bg-indigo-50/50 p-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-950">
            <Sparkles className="h-3.5 w-3.5 text-indigo-700" />
            <span>ClassPulse AI Triage Audit</span>
          </div>
          <div className="mt-1.5 grid grid-cols-2 gap-2 text-xs">
            <div>
              <span className="text-[11px] text-slate-500">Target Department:</span>
              <div className="font-bold text-indigo-950">{complaint.department}</div>
            </div>
            <div>
              <span className="text-[11px] text-slate-500">Classification Confidence:</span>
              <div className="font-bold text-emerald-700 font-mono">
                {Math.round((complaint.aiConfidence || 0.95) * 100)}% Match
              </div>
            </div>
          </div>
        </div>

        {/* Full Problem Description */}
        <div className="mt-3 space-y-1">
          <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Student Complaint Description:
          </h4>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-800 leading-relaxed">
            {complaint.description}
          </div>
        </div>

        {/* Attached Photo if available */}
        {complaint.imageUrl && (
          <div className="mt-3 space-y-1">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Attached Photo Evidence:
            </h4>
            <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-900">
              <img
                src={complaint.imageUrl}
                alt="Complaint Evidence"
                className="max-h-48 w-full object-contain"
              />
            </div>
          </div>
        )}

        {/* Student Reporter Info */}
        <div className="mt-3 flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50/80 p-2.5 text-xs">
          <div className="flex items-center gap-2 text-slate-600">
            <User className="h-3.5 w-3.5 text-slate-400" />
            <span>
              Reported by: <strong>{complaint.studentName}</strong> (Roll: <span className="font-mono">{complaint.studentRoll}</span>)
            </span>
          </div>
        </div>

        {/* Status Lifecycle & Action Controls */}
        <div className="mt-4 space-y-2.5 border-t border-slate-200 pt-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Facility Status & Technician Progression
          </h4>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {(["Pending", "Assigned", "In Progress", "Resolved"] as ComplaintStatus[]).map((status) => (
              <button
                key={status}
                onClick={() => onUpdateStatus(complaint.id, status, assigneeName, techNotes)}
                className={`flex flex-col items-center justify-center rounded-lg border py-2 px-2 text-xs font-bold transition-all ${
                  complaint.status === status
                    ? "border-indigo-900 bg-indigo-900 text-white shadow-2xs"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                }`}
              >
                <span>{status}</span>
                {complaint.status === status && (
                  <span className="text-[9px] text-indigo-200 font-normal">Active</span>
                )}
              </button>
            ))}
          </div>

          {/* Technician Notes */}
          <div className="space-y-1.5 pt-1">
            <label className="block text-xs font-semibold text-slate-700">
              Assigned Staff & Resolution Notes:
            </label>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
              <input
                type="text"
                placeholder="Assignee / Tech Name"
                value={assigneeName}
                onChange={(e) => setAssigneeName(e.target.value)}
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-800 outline-none focus:border-indigo-900"
              />
              <input
                type="text"
                placeholder="Technician action notes..."
                value={techNotes}
                onChange={(e) => setTechNotes(e.target.value)}
                className="sm:col-span-2 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-indigo-900"
              />
            </div>
            <button
              onClick={handleSaveNotes}
              className="mt-0.5 text-xs font-bold text-indigo-900 hover:text-indigo-950 inline-flex items-center gap-1"
            >
              <span>Save Technician Notes</span>
              <span>➔</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
