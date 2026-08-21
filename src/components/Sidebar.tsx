import React from "react";
import { NavigationTab, UserRole } from "../types";
import {
  LayoutDashboard,
  Activity,
  PlusCircle,
  ClipboardList,
  BarChart3,
  Settings,
  GraduationCap,
  ShieldCheck,
  Zap,
  Building2,
  Sparkles,
  X,
} from "lucide-react";

interface SidebarProps {
  activeTab: NavigationTab;
  setActiveTab: (tab: NavigationTab) => void;
  currentRole: UserRole;
  pendingComplaintsCount: number;
  activeEnergyRisksCount: number;
  classroomCount?: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  currentRole,
  pendingComplaintsCount,
  activeEnergyRisksCount,
  classroomCount = 4,
  mobileOpen,
  onCloseMobile,
}) => {
  const navItems = [
    {
      id: "dashboard" as NavigationTab,
      label: currentRole === "admin" ? "Admin Dashboard" : "Student Dashboard",
      icon: LayoutDashboard,
      badge: null,
    },
    {
      id: "monitor" as NavigationTab,
      label: "Classroom Monitor",
      icon: Activity,
      badge:
        activeEnergyRisksCount > 0 ? (
          <span className="flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.2 text-[9px] font-bold text-amber-900 border border-amber-300">
            <Zap className="h-2.5 w-2.5" />
            {activeEnergyRisksCount} Risk
          </span>
        ) : null,
    },
    {
      id: "classrooms" as NavigationTab,
      label: "Manage Classrooms",
      icon: Building2,
      badge: (
        <span className="rounded bg-indigo-50 px-1.5 py-0.2 text-[9px] font-bold text-indigo-900 border border-indigo-200">
          {classroomCount} Halls
        </span>
      ),
    },
    {
      id: "submit" as NavigationTab,
      label: "Submit Complaint",
      icon: PlusCircle,
      badge: (
        <span className="rounded bg-indigo-50 px-1.5 py-0.2 text-[9px] font-extrabold text-indigo-700 border border-indigo-200">
          AI Auto
        </span>
      ),
    },
    {
      id: "complaints" as NavigationTab,
      label: "Complaints Directory",
      icon: ClipboardList,
      badge:
        pendingComplaintsCount > 0 ? (
          <span className="rounded bg-rose-100 px-1.5 py-0.2 text-[9px] font-black text-rose-800 border border-rose-200">
            {pendingComplaintsCount}
          </span>
        ) : null,
    },
    {
      id: "analytics" as NavigationTab,
      label: "Facility Analytics",
      icon: BarChart3,
      badge: null,
    },
    {
      id: "settings" as NavigationTab,
      label: "System Settings",
      icon: Settings,
      badge: null,
    },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-56 flex-col border-r border-slate-200 bg-white transition-transform duration-200 ease-in-out lg:static lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Mobile Header */}
        <div className="flex h-14 items-center justify-between border-b border-slate-200 px-4 lg:hidden">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-indigo-900" />
            <span className="font-bold text-slate-900 text-sm">ClassPulse AI</span>
          </div>
          <button
            onClick={onCloseMobile}
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Current Active Context Badge */}
        <div className="p-3">
          <div
            className={`flex items-center gap-2.5 rounded-lg p-2.5 border ${
              currentRole === "admin"
                ? "border-indigo-200 bg-indigo-50/80 text-indigo-950"
                : "border-slate-200 bg-slate-50/90 text-slate-900"
            }`}
          >
            <div
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${
                currentRole === "admin"
                  ? "bg-indigo-900 text-white"
                  : "bg-slate-800 text-white"
              }`}
            >
              {currentRole === "admin" ? (
                <ShieldCheck className="h-4 w-4" />
              ) : (
                <GraduationCap className="h-4 w-4" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 leading-none">
                Perspective
              </div>
              <div className="truncate text-xs font-bold leading-tight mt-0.5">
                {currentRole === "admin"
                  ? "College Admin"
                  : "Student Portal"}
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 space-y-0.5 px-2.5 py-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                id={`sidebar-tab-${item.id}`}
                onClick={() => {
                  setActiveTab(item.id);
                  onCloseMobile();
                }}
                className={`group flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-semibold transition-all ${
                  isActive
                    ? "bg-indigo-900 text-white shadow-2xs font-bold"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon
                    className={`h-4 w-4 transition-colors ${
                      isActive ? "text-white" : "text-slate-400 group-hover:text-slate-700"
                    }`}
                  />
                  <span>{item.label}</span>
                </div>
                {item.badge}
              </button>
            );
          })}
        </nav>

        {/* Quick Classroom Quick-Stats Footer */}
        <div className="border-t border-slate-200 p-3">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-[11px]">
            <div className="flex items-center justify-between text-slate-500 text-[10px]">
              <span className="font-semibold uppercase tracking-wider">Campus IoT Node</span>
              <span className="font-bold text-emerald-700 flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
                Online
              </span>
            </div>
            <div className="mt-1 flex items-center justify-between font-medium text-slate-700">
              <span className="text-[10px] text-slate-500">Monitored Halls:</span>
              <span className="font-mono font-bold text-slate-900">{classroomCount} Active</span>
            </div>
            <div className="mt-0.5 flex items-center justify-between font-medium text-slate-700">
              <span className="text-[10px] text-slate-500">AI Classifier:</span>
              <span className="font-mono font-bold text-indigo-800">100% Ready</span>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};
