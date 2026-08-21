import React, { useState } from "react";
import { Classroom, Complaint, NavigationTab } from "../types";
import {
  Users,
  AlertCircle,
  PlusCircle,
  Clock,
  CheckCircle2,
  Zap,
  Thermometer,
  Wifi,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  AlertTriangle,
  Building,
  Volume2,
  RefreshCw,
  Search,
  ExternalLink,
  ClipboardList,
} from "lucide-react";
import { SAMPLE_PROMPTS } from "../data/mockData";

interface StudentDashboardProps {
  classrooms: Classroom[];
  complaints: Complaint[];
  setActiveTab: (tab: NavigationTab) => void;
  onSelectComplaint: (complaint: Complaint) => void;
  onQuickReport: (promptText: string, room: string, category: string) => void;
  onToggleAppliance: (roomId: string, key: "lightsOn" | "fanAcOn" | "projectorOn", current: boolean) => void;
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  classrooms,
  complaints,
  setActiveTab,
  onSelectComplaint,
  onQuickReport,
  onToggleAppliance,
}) => {
  const [filterRoom, setFilterRoom] = useState<string>("all");

  const recentComplaints = complaints.slice(0, 6);

  const getStatusBadge = (status: Complaint["status"]) => {
    switch (status) {
      case "Pending":
        return {
          bg: "bg-amber-50 text-amber-800 border-amber-200",
          icon: Clock,
          label: "Pending Review",
        };
      case "Assigned":
        return {
          bg: "bg-blue-50 text-blue-800 border-blue-200",
          icon: ShieldCheck,
          label: "Tech Assigned",
        };
      case "In Progress":
        return {
          bg: "bg-indigo-50 text-indigo-800 border-indigo-200",
          icon: RefreshCw,
          label: "In Progress",
        };
      case "Resolved":
        return {
          bg: "bg-emerald-50 text-emerald-800 border-emerald-200",
          icon: CheckCircle2,
          label: "Resolved",
        };
    }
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

  const totalOccupancy = classrooms.reduce((acc, c) => acc + c.currentOccupancy, 0);
  const totalCapacity = classrooms.reduce((acc, c) => acc + c.capacity, 0);
  const overallOccupancyPct = Math.round((totalOccupancy / totalCapacity) * 100);

  return (
    <div className="space-y-4">
      {/* Welcome & Quick Action Hero */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="rounded bg-indigo-900 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                Student Campus Hub
              </span>
              <span className="flex items-center gap-1 text-[11px] font-medium text-slate-500">
                <Clock className="h-3 w-3" />
                Live Campus Telemetry
              </span>
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
              Smart Classroom Pulse & Facility Operations
            </h1>
            <p className="text-xs text-slate-500 max-w-2xl leading-relaxed">
              Check real-time room occupancies, environmental telemetry, and report classroom issues. ClassPulse AI will automatically categorize, triage, and route your complaint to maintenance.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              id="student-submit-complaint-hero-btn"
              onClick={() => setActiveTab("submit")}
              className="flex items-center gap-1.5 rounded-lg bg-indigo-900 px-4 py-2 text-xs font-bold text-white shadow-2xs transition-colors hover:bg-indigo-950"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              <span>Report Problem</span>
            </button>
            <button
              id="student-view-monitor-hero-btn"
              onClick={() => setActiveTab("monitor")}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100"
            >
              <span>Live Hall Monitor</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 1-Click AI Quick-Report Prompts */}
      <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between mb-2.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
            <Sparkles className="h-3.5 w-3.5 text-indigo-700" />
            <span>Fast AI Demonstration Scenarios (Click to test auto-classification)</span>
          </div>
          <span className="text-[10px] font-bold text-indigo-700 uppercase tracking-wider">1-Click Auto-Fill</span>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {SAMPLE_PROMPTS.slice(0, 3).map((prompt) => (
            <button
              key={prompt.id}
              id={`quick-report-prompt-${prompt.id}`}
              onClick={() => onQuickReport(prompt.text, prompt.room, prompt.category)}
              className="group flex flex-col items-start justify-between rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 text-left transition-all hover:border-indigo-300 hover:bg-indigo-50/40"
            >
              <div className="flex w-full items-center justify-between">
                <span className="text-xs font-bold text-slate-900 group-hover:text-indigo-900">
                  {prompt.title}
                </span>
                <span className="rounded bg-slate-200 px-1.5 py-0.2 text-[9px] font-black text-slate-800 font-mono">
                  Room {prompt.room}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-slate-600 line-clamp-2 leading-relaxed">
                "{prompt.text}"
              </p>
              <div className="mt-1.5 flex items-center gap-1 text-[10px] font-bold text-indigo-700">
                <span>Analyze with Gemini AI</span>
                <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Real-time Classroom Occupancy & Condition Status */}
      <div className="space-y-2.5">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-slate-900">
              Live Classroom Occupancy & Status
            </h2>
            <span className="rounded bg-slate-200 px-1.5 py-0.2 text-[10px] font-black text-slate-700">
              {classrooms.length} Halls
            </span>
          </div>
          <button
            onClick={() => setActiveTab("monitor")}
            className="flex items-center gap-1 text-xs font-bold text-indigo-900 hover:text-indigo-700"
          >
            <span>Open Multi-Camera Monitor</span>
            <ExternalLink className="h-3 w-3" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {classrooms.map((room) => {
            const occupancyPct = Math.round((room.currentOccupancy / room.capacity) * 100);
            const isOvercrowded = room.currentOccupancy > room.capacity;
            const isEmpty = room.currentOccupancy === 0;

            return (
              <div
                key={room.id}
                id={`classroom-card-${room.roomNumber}`}
                className={`relative flex flex-col justify-between overflow-hidden rounded-xl border p-3 transition-all hover:shadow-2xs ${
                  room.energyWastageRisk
                    ? "border-amber-300 bg-amber-50/30"
                    : isOvercrowded
                    ? "border-rose-300 bg-rose-50/20"
                    : "border-slate-200 bg-white"
                }`}
              >
                {/* Top: Room Number & Condition Badge */}
                <div>
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-base font-black text-slate-900">
                          Room {room.roomNumber}
                        </span>
                        <span className="text-[10px] text-slate-500 font-medium">
                          ({room.floor})
                        </span>
                      </div>
                      <p className="text-[11px] font-medium text-slate-600 truncate max-w-[150px]">
                        {room.name}
                      </p>
                    </div>

                    {/* Condition Badge */}
                    <span
                      className={`inline-flex items-center gap-1 rounded px-1.5 py-0.2 text-[9px] font-bold ${
                        room.condition === "Optimal"
                          ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                          : room.condition === "Energy Wastage"
                          ? "bg-amber-100 text-amber-900 border border-amber-300 animate-pulse"
                          : room.condition === "Overcrowded"
                          ? "bg-rose-100 text-rose-800 border border-rose-300"
                          : "bg-slate-100 text-slate-800 border border-slate-200"
                      }`}
                    >
                      {room.condition === "Energy Wastage" && <Zap className="h-2.5 w-2.5" />}
                      {room.condition === "Optimal" && <CheckCircle2 className="h-2.5 w-2.5" />}
                      {room.condition}
                    </span>
                  </div>

                  {/* Occupancy Meter */}
                  <div className="mt-2.5 space-y-1">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-slate-500 font-semibold">Occupancy</span>
                      <span className="font-mono font-bold text-slate-900">
                        {room.currentOccupancy} / {room.capacity} ({occupancyPct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 border border-slate-200/50">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          isOvercrowded
                            ? "bg-rose-500"
                            : occupancyPct > 80
                            ? "bg-amber-500"
                            : isEmpty
                            ? "bg-slate-300"
                            : "bg-indigo-600"
                        }`}
                        style={{ width: `${Math.min(occupancyPct, 100)}%` }}
                      />
                    </div>
                  </div>

                  {/* Sensor Pills */}
                  <div className="mt-2.5 grid grid-cols-3 gap-1 text-[10px] font-semibold text-slate-700">
                    <div className="flex items-center justify-center gap-1 rounded bg-slate-100 py-1">
                      <Thermometer className="h-3 w-3 text-slate-500" />
                      <span>{room.temperature}°C</span>
                    </div>
                    <div className="flex items-center justify-center gap-1 rounded bg-slate-100 py-1">
                      <Volume2 className="h-3 w-3 text-slate-500" />
                      <span>{room.noiseLevelDb} dB</span>
                    </div>
                    <div className="flex items-center justify-center gap-1 rounded bg-slate-100 py-1">
                      <Wifi className="h-3 w-3 text-slate-500" />
                      <span>{room.wifiStatus}</span>
                    </div>
                  </div>

                  {/* Problem / Alert Banner if detected */}
                  {room.detectedProblem && (
                    <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 p-2 text-[11px] text-amber-900">
                      <div className="flex items-start gap-1 font-bold">
                        <AlertTriangle className="h-3 w-3 shrink-0 text-amber-600 mt-0.5" />
                        <span className="leading-tight">{room.detectedProblem}</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Quick Action footer */}
                <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[10px] text-slate-500 font-mono truncate max-w-[100px]">
                    {room.currentSubject || "Free Hall"}
                  </span>
                  <button
                    onClick={() => {
                      onQuickReport(
                        `Problem observed in Room ${room.roomNumber}: `,
                        room.roomNumber,
                        "Fan/AC"
                      );
                    }}
                    className="text-[11px] font-bold text-indigo-900 hover:text-indigo-700"
                  >
                    Report Issue ➔
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Complaints & Live Status Tracking */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between mb-3">
          <div>
            <div className="flex items-center gap-2">
              <ClipboardList className="h-4 w-4 text-indigo-900" />
              <h2 className="text-sm font-bold text-slate-900">
                Classroom Complaints & Status Tracker
              </h2>
            </div>
            <p className="text-xs text-slate-500">
              Follow real-time status progression (Pending ➔ Assigned ➔ In Progress ➔ Resolved).
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab("submit")}
              className="flex items-center gap-1 rounded-lg bg-indigo-900 px-3 py-1.5 text-xs font-bold text-white shadow-2xs hover:bg-indigo-950"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              <span>Submit New</span>
            </button>
            <button
              onClick={() => setActiveTab("complaints")}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Directory ({complaints.length})
            </button>
          </div>
        </div>

        {/* Complaints Stream Cards */}
        <div className="divide-y divide-slate-100">
          {recentComplaints.length === 0 ? (
            <div className="py-8 text-center text-slate-400">
              <CheckCircle2 className="mx-auto h-7 w-7 text-emerald-500" />
              <p className="mt-1 text-xs font-medium">No active classroom complaints!</p>
            </div>
          ) : (
            recentComplaints.map((complaint) => {
              const statusInfo = getStatusBadge(complaint.status);
              const StatusIcon = statusInfo.icon;
              const priorityClass = getPriorityBadge(complaint.priority);

              // Status Stepper index
              const steps: Complaint["status"][] = ["Pending", "Assigned", "In Progress", "Resolved"];
              const currentStepIdx = steps.indexOf(complaint.status);

              return (
                <div
                  key={complaint.id}
                  id={`student-complaint-item-${complaint.id}`}
                  className="py-3 first:pt-0 last:pb-0"
                >
                  <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
                    {/* Left: Summary & Metadata */}
                    <div className="space-y-1 max-w-2xl">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded bg-slate-900 px-1.5 py-0.2 text-[10px] font-black text-white font-mono">
                          Room {complaint.roomNumber}
                        </span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.2 text-[10px] font-semibold text-slate-700">
                          {complaint.category}
                        </span>
                        <span
                          className={`rounded border px-1.5 py-0.2 text-[9px] font-extrabold ${priorityClass}`}
                        >
                          {complaint.priority} Priority
                        </span>
                        <span className="text-[11px] text-slate-400">
                          Dept: <strong className="text-indigo-950">{complaint.department}</strong>
                        </span>
                      </div>

                      <h3
                        onClick={() => onSelectComplaint(complaint)}
                        className="cursor-pointer text-xs font-bold text-slate-900 hover:text-indigo-900 transition-colors"
                      >
                        {complaint.summary || complaint.description}
                      </h3>

                      <p className="text-[11px] text-slate-600 line-clamp-1">
                        {complaint.description}
                      </p>

                      <div className="flex items-center gap-2 text-[10px] text-slate-400">
                        <span>By: <strong>{complaint.studentName}</strong></span>
                        <span>•</span>
                        <span>{new Date(complaint.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        {complaint.assignedTo && (
                          <>
                            <span>•</span>
                            <span className="text-indigo-800 font-bold">Assigned: {complaint.assignedTo}</span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Right: Visual Step Progress Bar */}
                    <div className="min-w-[240px] rounded-lg border border-slate-100 bg-slate-50 p-2.5">
                      <div className="flex items-center justify-between text-[10px] font-bold text-slate-700 mb-1.5">
                        <span>Lifecycle:</span>
                        <span
                          className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.2 text-[10px] font-bold ${statusInfo.bg}`}
                        >
                          <StatusIcon className="h-3 w-3" />
                          {statusInfo.label}
                        </span>
                      </div>

                      {/* 4-Step Visual Progress */}
                      <div className="grid grid-cols-4 gap-1">
                        {steps.map((step, idx) => {
                          const isCompleted = idx <= currentStepIdx;
                          const isCurrent = idx === currentStepIdx;
                          return (
                            <div key={step} className="flex flex-col items-center">
                              <div
                                className={`h-1.5 w-full rounded-full transition-all ${
                                  isCompleted
                                    ? step === "Resolved"
                                    ? "bg-emerald-500"
                                    : "bg-indigo-900"
                                    : "bg-slate-200"
                                }`}
                              />
                              <span
                                className={`mt-0.5 text-[8px] font-bold text-center truncate w-full ${
                                  isCurrent
                                    ? "text-indigo-900 font-black"
                                    : isCompleted
                                    ? "text-slate-700"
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
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
