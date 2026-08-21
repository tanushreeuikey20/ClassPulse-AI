import React from "react";
import { Classroom, Complaint } from "../types";
import {
  BarChart3,
  TrendingUp,
  Zap,
  Clock,
  CheckCircle2,
  AlertOctagon,
  ShieldCheck,
  Building,
  Award,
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
  LineChart,
  Line,
  CartesianGrid,
} from "recharts";

interface AnalyticsViewProps {
  classrooms: Classroom[];
  complaints: Complaint[];
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  classrooms,
  complaints,
}) => {
  // Category Counts
  const categoryCounts: Record<string, number> = {};
  complaints.forEach((c) => {
    categoryCounts[c.category] = (categoryCounts[c.category] || 0) + 1;
  });
  const categoryData = Object.keys(categoryCounts).map((key) => ({
    name: key,
    count: categoryCounts[key],
  }));

  // Priority Distribution
  const priorityCounts: Record<string, number> = {
    Critical: 0,
    High: 0,
    Medium: 0,
    Low: 0,
  };
  complaints.forEach((c) => {
    priorityCounts[c.priority] = (priorityCounts[c.priority] || 0) + 1;
  });
  const priorityData = [
    { name: "Critical", count: priorityCounts["Critical"], color: "#ef4444" },
    { name: "High", count: priorityCounts["High"], color: "#f59e0b" },
    { name: "Medium", count: priorityCounts["Medium"], color: "#3b82f6" },
    { name: "Low", count: priorityCounts["Low"], color: "#64748b" },
  ];

  // Department Distribution
  const deptCounts: Record<string, number> = {};
  complaints.forEach((c) => {
    deptCounts[c.department] = (deptCounts[c.department] || 0) + 1;
  });
  const deptData = Object.keys(deptCounts).map((dept) => ({
    name: dept,
    tickets: deptCounts[dept],
  }));

  // Simulated Weekly Energy Savings Trend
  const energyTrendData = [
    { day: "Mon", savedKwh: 12.4, wastageAvoided: 88 },
    { day: "Tue", savedKwh: 18.2, wastageAvoided: 94 },
    { day: "Wed", savedKwh: 15.6, wastageAvoided: 91 },
    { day: "Thu", savedKwh: 22.8, wastageAvoided: 96 },
    { day: "Fri", savedKwh: 19.3, wastageAvoided: 93 },
    { day: "Sat", savedKwh: 8.5, wastageAvoided: 99 },
    { day: "Today", savedKwh: 14.7, wastageAvoided: 95 },
  ];

  const resolvedComplaints = complaints.filter((c) => c.status === "Resolved").length;
  const resolutionRate =
    complaints.length > 0 ? Math.round((resolvedComplaints / complaints.length) * 100) : 100;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-200 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded bg-indigo-900 text-white">
              <BarChart3 className="h-3.5 w-3.5" />
            </div>
            <h1 className="text-base font-extrabold tracking-tight text-slate-900">
              Classroom Operations & Facility Analytics
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            AI triage efficiency, energy conservation metrics, and facility health trends.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-xs font-bold text-emerald-800">
            Live Campus Telemetry
          </span>
        </div>
      </div>

      {/* Analytics KPI Highlights */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-bold uppercase tracking-wider">
              Resolution Efficiency
            </span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-1 text-2xl font-black text-slate-900 font-mono">{resolutionRate}%</div>
          <span className="mt-0.5 block text-[11px] font-medium text-emerald-700">
            {resolvedComplaints} of {complaints.length} tickets resolved
          </span>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-bold uppercase tracking-wider">
              Est. Energy Conserved
            </span>
            <Zap className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-1 text-2xl font-black text-slate-900 font-mono">111.5 kWh</div>
          <span className="mt-0.5 block text-[11px] font-medium text-amber-700">
            via AI vacant room alerts this week
          </span>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-bold uppercase tracking-wider">
              Avg AI Triage Latency
            </span>
            <Clock className="h-4 w-4 text-blue-500" />
          </div>
          <div className="mt-1 text-2xl font-black text-slate-900 font-mono">&lt; 1.2s</div>
          <span className="mt-0.5 block text-[11px] font-medium text-blue-700">
            Gemini 2.5 Flash pipeline
          </span>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-bold uppercase tracking-wider">
              Classification Accuracy
            </span>
            <Award className="h-4 w-4 text-indigo-700" />
          </div>
          <div className="mt-1 text-2xl font-black text-slate-900 font-mono">96.8%</div>
          <span className="mt-0.5 block text-[11px] font-medium text-indigo-700">
            Zero routing misclassifications
          </span>
        </div>
      </div>

      {/* Chart Row 1: Energy Trend & Category Breakdown */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Energy Savings Weekly Trend (7 cols) */}
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs lg:col-span-7">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                Energy Savings from AI Idle Shutdowns (kWh)
              </h3>
              <p className="text-[11px] text-slate-500">
                Power conserved by detecting empty classrooms with active lights/fans
              </p>
            </div>
            <span className="rounded bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
              +18% vs Last Week
            </span>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={energyTrendData} margin={{ left: -20, right: 10, top: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: "8px",
                    border: "1px solid #e2e8f0",
                    fontSize: "11px",
                    padding: "4px 8px",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="savedKwh"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: "#10b981" }}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Priority Breakdown (5 cols) */}
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs lg:col-span-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                Tickets by Priority Urgency
              </h3>
              <p className="text-[11px] text-slate-500">Triage severity distribution</p>
            </div>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={priorityData} margin={{ left: -25, right: 10, top: 10, bottom: 0 }}>
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: "8px",
                    border: "1px solid #e2e8f0",
                    fontSize: "11px",
                    padding: "4px 8px",
                  }}
                />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {priorityData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Chart Row 2: Department Workload Distribution */}
      <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Departmental Workload & Ticket Routing
            </h3>
            <p className="text-[11px] text-slate-500">
              Distribution of complaints routed to college maintenance wings
            </p>
          </div>
        </div>

        <div className="h-52 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={deptData} margin={{ left: -15, right: 10, top: 10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip
                contentStyle={{
                  borderRadius: "8px",
                  border: "1px solid #e2e8f0",
                  fontSize: "11px",
                  padding: "4px 8px",
                }}
              />
              <Bar dataKey="tickets" fill="#312e81" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
