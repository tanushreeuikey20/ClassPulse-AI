import React, { useState } from "react";
import { Classroom, Complaint, ComplaintStatus, NavigationTab } from "../types";
import {
  ClipboardList,
  Clock,
  AlertOctagon,
  RefreshCw,
  CheckCircle2,
  Users,
  AlertTriangle,
  Zap,
  ArrowRight,
  ShieldCheck,
  Building,
  Wrench,
  Search,
  Filter,
  Eye,
  TrendingUp,
  Sliders,
} from "lucide-react";
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

interface AdminDashboardProps {
  classrooms: Classroom[];
  complaints: Complaint[];
  onUpdateStatus: (id: string, newStatus: ComplaintStatus, assignee?: string, notes?: string) => void;
  onSelectComplaint: (complaint: Complaint) => void;
  setActiveTab: (tab: NavigationTab) => void;
  onSelectRoomForMonitor: (roomNumber: string) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  classrooms,
  complaints,
  onUpdateStatus,
  onSelectComplaint,
  setActiveTab,
  onSelectRoomForMonitor,
}) => {
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  // Metrics Calculation
  const totalComplaints = complaints.length;
  const pendingCount = complaints.filter((c) => c.status === "Pending").length;
  const highPriorityCount = complaints.filter(
    (c) => c.priority === "High" || c.priority === "Critical"
  ).length;
  const inProgressCount = complaints.filter((c) => c.status === "In Progress" || c.status === "Assigned").length;
  const resolvedCount = complaints.filter((c) => c.status === "Resolved").length;

  const totalCapacity = classrooms.reduce((acc, curr) => acc + curr.capacity, 0);
  const totalOccupants = classrooms.reduce((acc, curr) => acc + curr.currentOccupancy, 0);
  const avgOccupancyPct = totalCapacity > 0 ? Math.round((totalOccupants / totalCapacity) * 100) : 0;

  const activeProblemRooms = classrooms.filter((c) => c.detectedProblem !== null);
  const activeEnergyWastageRooms = classrooms.filter((c) => c.energyWastageRisk);

  // Data for Category Chart
  const categoryCounts: Record<string, number> = {};
  complaints.forEach((c) => {
    categoryCounts[c.category] = (categoryCounts[c.category] || 0) + 1;
  });
  const categoryChartData = Object.keys(categoryCounts).map((cat) => ({
    name: cat,
    count: categoryCounts[cat],
  }));

  // Data for Status Chart
  const statusChartData = [
    { name: "Pending", value: pendingCount, color: "#f59e0b" },
    { name: "Assigned / In Progress", value: inProgressCount, color: "#3b82f6" },
    { name: "Resolved", value: resolvedCount, color: "#10b981" },
  ].filter((item) => item.value > 0);

  // Frequently Reported Problem Rooms / Hotspots
  const roomComplaintCounts: Record<string, number> = {};
  complaints.forEach((c) => {
    roomComplaintCounts[`Room ${c.roomNumber}`] =
      (roomComplaintCounts[`Room ${c.roomNumber}`] || 0) + 1;
  });
  const roomHotspotsData = Object.keys(roomComplaintCounts)
    .map((room) => ({
      room,
      complaints: roomComplaintCounts[room],
    }))
    .sort((a, b) => b.complaints - a.complaints)
    .slice(0, 5);

  // Quick Action Queue Complaints (Priority-sorted)
  const actionQueue = complaints
    .filter((c) => {
      if (statusFilter !== "all" && c.status !== statusFilter) return false;
      if (selectedCategoryFilter !== "all" && c.category !== selectedCategoryFilter) return false;
      return true;
    })
    .slice(0, 8);

  const getPriorityStyle = (priority: Complaint["priority"]) => {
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
    <div className="space-y-4">
      {/* Top Header & Admin Authority Status */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded bg-indigo-900 text-white">
              <ShieldCheck className="h-3.5 w-3.5" />
            </span>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
              Campus Facilities & Operations Command
            </h1>
          </div>
          <p className="text-xs text-slate-500">
            Real-time technician dispatch, Gemini ticket triage, and automated classroom environmental telemetry.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab("classrooms")}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-50"
          >
            <Building className="h-3.5 w-3.5 text-indigo-900" />
            <span>Manage Classrooms ({classrooms.length})</span>
          </button>
          <button
            onClick={() => setActiveTab("complaints")}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-50"
          >
            <ClipboardList className="h-3.5 w-3.5 text-indigo-900" />
            <span>Database ({totalComplaints})</span>
          </button>
          <button
            onClick={() => setActiveTab("monitor")}
            className="flex items-center gap-1.5 rounded-lg bg-indigo-900 px-3 py-1.5 text-xs font-bold text-white shadow-2xs hover:bg-indigo-950"
          >
            <Zap className="h-3.5 w-3.5" />
            <span>Classroom Monitor</span>
          </button>
        </div>
      </div>

      {/* Primary KPI Metric Cards (7 metrics) */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-7">
        {/* 1. Total Complaints */}
        <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[10px] font-bold uppercase tracking-wider">Total</span>
            <ClipboardList className="h-3.5 w-3.5 text-slate-400" />
          </div>
          <div className="mt-1.5 text-xl font-black text-slate-900 font-mono">{totalComplaints}</div>
          <span className="text-[10px] text-slate-500">All registered</span>
        </div>

        {/* 2. Pending Complaints */}
        <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-3 shadow-2xs">
          <div className="flex items-center justify-between text-amber-800">
            <span className="text-[10px] font-bold uppercase tracking-wider">Pending</span>
            <Clock className="h-3.5 w-3.5 text-amber-600" />
          </div>
          <div className="mt-1.5 text-xl font-black text-amber-900 font-mono">{pendingCount}</div>
          <span className="text-[10px] text-amber-700">Needs review</span>
        </div>

        {/* 3. High-Priority Complaints */}
        <div className="rounded-xl border border-rose-200 bg-rose-50/40 p-3 shadow-2xs">
          <div className="flex items-center justify-between text-rose-800">
            <span className="text-[10px] font-bold uppercase tracking-wider">High Priority</span>
            <AlertOctagon className="h-3.5 w-3.5 text-rose-600" />
          </div>
          <div className="mt-1.5 text-xl font-black text-rose-900 font-mono">{highPriorityCount}</div>
          <span className="text-[10px] text-rose-700">Critical & High</span>
        </div>

        {/* 4. In-Progress Complaints */}
        <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-3 shadow-2xs">
          <div className="flex items-center justify-between text-blue-800">
            <span className="text-[10px] font-bold uppercase tracking-wider">In Progress</span>
            <RefreshCw className="h-3.5 w-3.5 text-blue-600" />
          </div>
          <div className="mt-1.5 text-xl font-black text-blue-900 font-mono">{inProgressCount}</div>
          <span className="text-[10px] text-blue-700">Under repair</span>
        </div>

        {/* 5. Resolved Complaints */}
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3 shadow-2xs">
          <div className="flex items-center justify-between text-emerald-800">
            <span className="text-[10px] font-bold uppercase tracking-wider">Resolved</span>
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
          </div>
          <div className="mt-1.5 text-xl font-black text-emerald-900 font-mono">{resolvedCount}</div>
          <span className="text-[10px] text-emerald-700">Completed</span>
        </div>

        {/* 6. Current Classroom Occupancy */}
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-3 shadow-2xs">
          <div className="flex items-center justify-between text-indigo-800">
            <span className="text-[10px] font-bold uppercase tracking-wider">Occupancy</span>
            <Users className="h-3.5 w-3.5 text-indigo-600" />
          </div>
          <div className="mt-1.5 text-xl font-black text-indigo-950 font-mono">{avgOccupancyPct}%</div>
          <span className="text-[10px] text-indigo-800 font-medium truncate">
            {totalOccupants}/{totalCapacity} heads
          </span>
        </div>

        {/* 7. Detected Classroom Problems */}
        <div
          className={`rounded-xl border p-3 shadow-2xs ${
            activeProblemRooms.length > 0
              ? "border-orange-300 bg-orange-50/60 text-orange-950"
              : "border-slate-200 bg-white"
          }`}
        >
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[10px] font-bold uppercase tracking-wider">Alerts</span>
            <AlertTriangle className="h-3.5 w-3.5 text-orange-500" />
          </div>
          <div className="mt-1.5 text-xl font-black text-orange-900 font-mono">
            {activeProblemRooms.length}
          </div>
          <span className="text-[10px] text-orange-800">
            {activeEnergyWastageRooms.length > 0 ? `${activeEnergyWastageRooms.length} Energy Risk` : "Sensor alerts"}
          </span>
        </div>
      </div>

      {/* Detected Classroom Problems Alert Strip */}
      {activeProblemRooms.length > 0 && (
        <div className="rounded-xl border border-amber-300 bg-amber-50/60 p-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 font-bold text-amber-950 text-xs">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
              <span>Active Classroom Sensor Problems Detected ({activeProblemRooms.length})</span>
            </div>
            <button
              onClick={() => setActiveTab("monitor")}
              className="text-xs font-bold text-indigo-900 hover:text-indigo-950"
            >
              Open Live Monitor ➔
            </button>
          </div>

          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {activeProblemRooms.map((room) => (
              <div
                key={room.id}
                onClick={() => onSelectRoomForMonitor(room.roomNumber)}
                className="flex cursor-pointer items-start justify-between rounded-lg border border-amber-200 bg-white p-2.5 transition-colors hover:border-amber-400"
              >
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="rounded bg-slate-900 px-1.5 py-0.2 text-[9px] font-mono font-black text-white">
                      Room {room.roomNumber}
                    </span>
                    <span className="text-xs font-bold text-amber-900">
                      {room.condition}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-600 line-clamp-2 leading-relaxed">
                    {room.detectedProblem}
                  </p>
                </div>
                <ArrowRight className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Interactive Charts Section */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Chart 1: Complaint Categories (4 cols) */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs lg:col-span-4">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Complaint Categories
              </h3>
              <p className="text-[10px] text-slate-500">Distribution by issue type</p>
            </div>
          </div>

          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryChartData} layout="vertical" margin={{ left: 10, right: 10, top: 0, bottom: 0 }}>
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10 }} />
                <YAxis dataKey="name" type="category" width={75} tick={{ fontSize: 10 }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: "8px",
                    border: "1px solid #e2e8f0",
                    fontSize: "11px",
                  }}
                />
                <Bar dataKey="count" fill="#1e1b4b" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Complaint Status Breakdown (4 cols) */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs lg:col-span-4">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Resolution Workflow
              </h3>
              <p className="text-[10px] text-slate-500">Active vs. completed status</p>
            </div>
          </div>

          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusChartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={38}
                  outerRadius={65}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {statusChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    borderRadius: "8px",
                    border: "1px solid #e2e8f0",
                    fontSize: "11px",
                  }}
                />
                <Legend
                  verticalAlign="bottom"
                  iconType="circle"
                  formatter={(value) => <span className="text-[10px] text-slate-700">{value}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 3: Frequently Reported Problems / Hotspots (4 cols) */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs lg:col-span-4">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Room Hotspots
              </h3>
              <p className="text-[10px] text-slate-500">Highest ticket volume</p>
            </div>
          </div>

          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={roomHotspotsData} margin={{ left: -15, right: 10, top: 10, bottom: 0 }}>
                <XAxis dataKey="room" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: "8px",
                    border: "1px solid #e2e8f0",
                    fontSize: "11px",
                  }}
                />
                <Bar dataKey="complaints" fill="#4338ca" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Admin Fast-Action Complaints Triage & Status Update Table */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between mb-3">
          <div>
            <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
              <Wrench className="h-4 w-4 text-indigo-900" />
              Complaint Action Queue & Status Progression
            </h2>
            <p className="text-xs text-slate-500">
              Update statuses in real time: <strong>Pending ➔ Assigned ➔ In Progress ➔ Resolved</strong>.
            </p>
          </div>

          {/* Quick Filter controls */}
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="Pending">Pending Only</option>
              <option value="Assigned">Assigned</option>
              <option value="In Progress">In Progress</option>
              <option value="Resolved">Resolved</option>
            </select>

            <select
              value={selectedCategoryFilter}
              onChange={(e) => setSelectedCategoryFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 outline-none"
            >
              <option value="all">All Categories</option>
              <option value="Fan/AC">Fan/AC</option>
              <option value="Projector">Projector</option>
              <option value="Electrical">Electrical</option>
              <option value="Water Leakage">Water Leakage</option>
              <option value="Wi-Fi/Technical">Wi-Fi/Technical</option>
              <option value="Furniture">Furniture</option>
              <option value="Cleanliness">Cleanliness</option>
            </select>
          </div>
        </div>

        {/* Action Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="py-2.5 px-3">Room & Issue</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3">Priority</th>
                <th className="py-2.5 px-3">Assigned Dept</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">Quick Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {actionQueue.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-400">
                    No complaints matching active filters.
                  </td>
                </tr>
              ) : (
                actionQueue.map((item) => {
                  const priorityBadge = getPriorityStyle(item.priority);

                  return (
                    <tr
                      key={item.id}
                      id={`admin-complaint-row-${item.id}`}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      {/* Room & Summary */}
                      <td className="py-2 px-3 max-w-[260px]">
                        <div className="flex items-center gap-1.5">
                          <span className="rounded bg-slate-900 px-1.5 py-0.2 text-[9px] font-mono font-black text-white">
                            Room {item.roomNumber}
                          </span>
                          <span
                            onClick={() => onSelectComplaint(item)}
                            className="cursor-pointer font-bold text-slate-900 hover:text-indigo-900 truncate"
                          >
                            {item.summary || item.description}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-500 truncate">
                          {item.description}
                        </p>
                      </td>

                      {/* Category */}
                      <td className="py-2 px-3">
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                          {item.category}
                        </span>
                      </td>

                      {/* Priority */}
                      <td className="py-2 px-3">
                        <span
                          className={`rounded border px-1.5 py-0.2 text-[9px] font-extrabold ${priorityBadge}`}
                        >
                          {item.priority}
                        </span>
                      </td>

                      {/* Department */}
                      <td className="py-2 px-3">
                        <div className="font-semibold text-indigo-950">{item.department}</div>
                        {item.assignedTo && (
                          <div className="text-[10px] text-slate-400">Tech: {item.assignedTo}</div>
                        )}
                      </td>

                      {/* Current Status Badge */}
                      <td className="py-2 px-3">
                        <span
                          className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold ${
                            item.status === "Pending"
                              ? "bg-amber-100 text-amber-900 border border-amber-300"
                              : item.status === "Assigned"
                              ? "bg-blue-100 text-blue-900 border border-blue-300"
                              : item.status === "In Progress"
                              ? "bg-indigo-100 text-indigo-900 border border-indigo-300"
                              : "bg-emerald-100 text-emerald-900 border border-emerald-300"
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>

                      {/* Fast Action Update Dropdown / Buttons */}
                      <td className="py-2 px-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {item.status === "Pending" && (
                            <button
                              id={`admin-assign-btn-${item.id}`}
                              onClick={() =>
                                onUpdateStatus(item.id, "Assigned", "Assigned Staff", "Dispatched")
                              }
                              className="rounded bg-indigo-900 px-2 py-1 text-[10px] font-bold text-white hover:bg-indigo-950"
                            >
                              Assign
                            </button>
                          )}

                          {item.status === "Assigned" && (
                            <button
                              id={`admin-progress-btn-${item.id}`}
                              onClick={() => onUpdateStatus(item.id, "In Progress")}
                              className="rounded bg-blue-700 px-2 py-1 text-[10px] font-bold text-white hover:bg-blue-800"
                            >
                              In Progress
                            </button>
                          )}

                          {item.status !== "Resolved" && (
                            <button
                              id={`admin-resolve-btn-${item.id}`}
                              onClick={() =>
                                onUpdateStatus(
                                  item.id,
                                  "Resolved",
                                  item.assignedTo || "Maintenance Lead",
                                  "Equipment repaired and operational."
                                )
                              }
                              className="rounded bg-emerald-700 px-2 py-1 text-[10px] font-bold text-white hover:bg-emerald-800"
                            >
                              Resolve
                            </button>
                          )}

                          {item.status === "Resolved" && (
                            <button
                              id={`admin-reopen-btn-${item.id}`}
                              onClick={() => onUpdateStatus(item.id, "In Progress")}
                              className="rounded border border-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-100"
                            >
                              Reopen
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
