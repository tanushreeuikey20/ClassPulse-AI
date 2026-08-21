import React, { useState } from "react";
import { Complaint, ComplaintCategory, ComplaintPriority, ComplaintStatus, UserRole, NavigationTab } from "../types";
import {
  ClipboardList,
  Search,
  Filter,
  PlusCircle,
  Clock,
  ShieldCheck,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Building,
  User,
  Calendar,
  Sparkles,
  ArrowUpDown,
  Trash2,
  Eye,
  ExternalLink,
} from "lucide-react";

interface ComplaintsListProps {
  complaints: Complaint[];
  currentRole: UserRole;
  setActiveTab: (tab: NavigationTab) => void;
  onSelectComplaint: (complaint: Complaint) => void;
  onUpdateStatus: (id: string, newStatus: ComplaintStatus, assignee?: string, notes?: string) => void;
  onDeleteComplaint?: (id: string) => void;
}

export const ComplaintsList: React.FC<ComplaintsListProps> = ({
  complaints,
  currentRole,
  setActiveTab,
  onSelectComplaint,
  onUpdateStatus,
  onDeleteComplaint,
}) => {
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedPriority, setSelectedPriority] = useState<string>("all");
  const [selectedRoom, setSelectedRoom] = useState<string>("all");

  const categories: ComplaintCategory[] = [
    "Electrical",
    "Fan/AC",
    "Projector",
    "Furniture",
    "Cleanliness",
    "Water Leakage",
    "Wi-Fi/Technical",
    "Other",
  ];

  const uniqueRooms = Array.from(new Set(complaints.map((c) => c.roomNumber))).sort();

  // Filter complaints
  const filteredComplaints = complaints.filter((item) => {
    if (selectedStatus !== "all" && item.status !== selectedStatus) return false;
    if (selectedCategory !== "all" && item.category !== selectedCategory) return false;
    if (selectedPriority !== "all" && item.priority !== selectedPriority) return false;
    if (selectedRoom !== "all" && item.roomNumber !== selectedRoom) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchText =
        item.summary.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.roomNumber.toLowerCase().includes(q) ||
        item.department.toLowerCase().includes(q) ||
        item.studentName?.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      if (!matchText) return false;
    }

    return true;
  });

  const getPriorityStyle = (priority: ComplaintPriority) => {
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

  const getStatusStyle = (status: ComplaintStatus) => {
    switch (status) {
      case "Pending":
        return "bg-amber-50 text-amber-700 border-amber-200";
      case "Assigned":
        return "bg-blue-50 text-blue-700 border-blue-200";
      case "In Progress":
        return "bg-indigo-50 text-indigo-700 border-indigo-200";
      case "Resolved":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-600 text-white shadow-xs">
              <ClipboardList className="h-4 w-4" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Classroom Complaints Directory
            </h1>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
              {filteredComplaints.length} tickets
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Track complaint lifecycle from AI classification to technician resolution.
          </p>
        </div>

        <button
          onClick={() => setActiveTab("submit")}
          className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-blue-700 self-start sm:self-auto"
        >
          <PlusCircle className="h-4 w-4" />
          <span>Report New Problem</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {/* Search Box */}
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by room, issue, or keyword..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-9 pr-3 text-xs font-medium text-slate-900 outline-none focus:border-blue-600 focus:bg-white"
            />
          </div>

          {/* Status Filter */}
          <div>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 px-3 text-xs font-semibold text-slate-700 outline-none focus:border-blue-600 focus:bg-white"
            >
              <option value="all">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Assigned">Assigned</option>
              <option value="In Progress">In Progress</option>
              <option value="Resolved">Resolved</option>
            </select>
          </div>

          {/* Category Filter */}
          <div>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 px-3 text-xs font-semibold text-slate-700 outline-none focus:border-blue-600 focus:bg-white"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* Room Filter */}
          <div>
            <select
              value={selectedRoom}
              onChange={(e) => setSelectedRoom(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 px-3 text-xs font-semibold text-slate-700 outline-none focus:border-blue-600 focus:bg-white"
            >
              <option value="all">All Rooms</option>
              {uniqueRooms.map((r) => (
                <option key={r} value={r}>
                  Room {r}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Quick Filter Status Badges */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1 text-xs">
          <span className="text-slate-400 font-medium">Quick Views:</span>
          <button
            onClick={() => {
              setSelectedStatus("all");
              setSelectedPriority("all");
              setSelectedCategory("all");
              setSelectedRoom("all");
              setSearchQuery("");
            }}
            className="rounded-lg bg-slate-100 px-2 py-0.5 font-semibold text-slate-600 hover:bg-slate-200"
          >
            Reset Filters
          </button>
          <button
            onClick={() => setSelectedPriority("Critical")}
            className="rounded-lg bg-rose-50 border border-rose-200 px-2 py-0.5 font-bold text-rose-700 hover:bg-rose-100"
          >
            🚨 Critical Only
          </button>
          <button
            onClick={() => setSelectedStatus("Pending")}
            className="rounded-lg bg-amber-50 border border-amber-200 px-2 py-0.5 font-bold text-amber-700 hover:bg-amber-100"
          >
            ⏳ Pending Only
          </button>
          <button
            onClick={() => setSelectedCategory("Fan/AC")}
            className="rounded-lg bg-blue-50 border border-blue-200 px-2 py-0.5 font-bold text-blue-700 hover:bg-blue-100"
          >
            ❄️ Fan & AC
          </button>
        </div>
      </div>

      {/* Complaints List Cards */}
      <div className="space-y-3">
        {filteredComplaints.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-slate-400">
            <ClipboardList className="mx-auto h-10 w-10 text-slate-300 mb-2" />
            <h3 className="text-sm font-bold text-slate-700">No complaints found</h3>
            <p className="text-xs text-slate-500 mt-1">
              Try adjusting your filter keywords or submit a new report.
            </p>
          </div>
        ) : (
          filteredComplaints.map((item) => {
            const priorityClass = getPriorityStyle(item.priority);
            const statusClass = getStatusStyle(item.status);

            const steps: ComplaintStatus[] = ["Pending", "Assigned", "In Progress", "Resolved"];
            const currentStepIdx = steps.indexOf(item.status);

            return (
              <div
                key={item.id}
                id={`complaint-card-${item.id}`}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs transition-all hover:border-slate-300 hover:shadow-xs"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  {/* Left: Info */}
                  <div className="space-y-2 max-w-3xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-slate-900 px-2.5 py-0.5 text-xs font-black text-white">
                        Room {item.roomNumber}
                      </span>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                        {item.category}
                      </span>
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${priorityClass}`}
                      >
                        {item.priority} Priority
                      </span>
                      <span className="text-xs text-slate-400 font-medium">
                        Dept: <strong className="text-indigo-900">{item.department}</strong>
                      </span>
                    </div>

                    <div>
                      <h3
                        onClick={() => onSelectComplaint(item)}
                        className="cursor-pointer text-base font-bold text-slate-900 hover:text-blue-600 transition-colors"
                      >
                        {item.summary || item.description}
                      </h3>
                      <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                        {item.description}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                      <span>Reported by: <strong className="text-slate-600">{item.studentName}</strong> ({item.studentRoll})</span>
                      <span>•</span>
                      <span>{new Date(item.timestamp).toLocaleString()}</span>
                      {item.assignedTo && (
                        <>
                          <span>•</span>
                          <span className="text-blue-700 font-semibold">
                            Assigned to: {item.assignedTo}
                          </span>
                        </>
                      )}
                      {item.resolvedAt && (
                        <>
                          <span>•</span>
                          <span className="text-emerald-700 font-semibold">
                            Resolved: {new Date(item.resolvedAt).toLocaleTimeString()}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Right: Status Tracker & Action Menu */}
                  <div className="flex flex-col items-start lg:items-end gap-3 min-w-[280px]">
                    <div className="w-full rounded-xl border border-slate-100 bg-slate-50 p-3">
                      <div className="flex items-center justify-between text-[11px] font-bold text-slate-700 mb-2">
                        <span>Status Lifecycle:</span>
                        <span
                          className={`rounded-md border px-2 py-0.5 text-xs font-bold ${statusClass}`}
                        >
                          {item.status}
                        </span>
                      </div>

                      {/* 4 Steps visual progress */}
                      <div className="grid grid-cols-4 gap-1">
                        {steps.map((step, idx) => {
                          const isDone = idx <= currentStepIdx;
                          const isCurrent = idx === currentStepIdx;
                          return (
                            <div key={step} className="flex flex-col items-center">
                              <div
                                className={`h-1.5 w-full rounded-full ${
                                  isDone
                                    ? step === "Resolved"
                                      ? "bg-emerald-500"
                                      : "bg-blue-600"
                                    : "bg-slate-200"
                                }`}
                              />
                              <span
                                className={`mt-1 text-[9px] truncate w-full text-center ${
                                  isCurrent
                                    ? "font-bold text-blue-700"
                                    : isDone
                                    ? "font-semibold text-slate-700"
                                    : "text-slate-400"
                                }`}
                              >
                                {step}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Quick Status Advance Control Buttons */}
                    <div className="flex items-center gap-2">
                      {item.status === "Pending" && (
                        <button
                          onClick={() =>
                            onUpdateStatus(item.id, "Assigned", "Facility Lead", "Technician dispatched")
                          }
                          className="rounded-lg bg-blue-600 px-3 py-1 text-xs font-bold text-white hover:bg-blue-700"
                        >
                          Assign Tech
                        </button>
                      )}

                      {item.status === "Assigned" && (
                        <button
                          onClick={() => onUpdateStatus(item.id, "In Progress")}
                          className="rounded-lg bg-indigo-600 px-3 py-1 text-xs font-bold text-white hover:bg-indigo-700"
                        >
                          Mark In Progress
                        </button>
                      )}

                      {item.status !== "Resolved" && (
                        <button
                          onClick={() =>
                            onUpdateStatus(
                              item.id,
                              "Resolved",
                              item.assignedTo || "Maintenance Lead",
                              "Resolved and verified operational."
                            )
                          }
                          className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-bold text-white hover:bg-emerald-700"
                        >
                          Mark Resolved
                        </button>
                      )}

                      <button
                        onClick={() => onSelectComplaint(item)}
                        className="flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>Audit</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
