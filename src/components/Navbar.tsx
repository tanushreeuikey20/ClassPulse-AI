import React from "react";
import { UserRole, NavigationTab, AlertItem } from "../types";
import {
  Bell,
  Cpu,
  GraduationCap,
  ShieldCheck,
  RotateCcw,
  Sparkles,
  Zap,
  CheckCircle2,
  AlertTriangle,
  Menu,
} from "lucide-react";

interface NavbarProps {
  currentRole: UserRole;
  setCurrentRole: (role: UserRole) => void;
  activeTab: NavigationTab;
  setActiveTab: (tab: NavigationTab) => void;
  alerts: AlertItem[];
  onOpenAlerts: () => void;
  onResetData: () => void;
  isResetting: boolean;
  onToggleMobileMenu: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentRole,
  setCurrentRole,
  setActiveTab,
  alerts,
  onOpenAlerts,
  onResetData,
  isResetting,
  onToggleMobileMenu,
}) => {
  const unreadAlerts = alerts.filter((a) => !a.read);
  const criticalCount = alerts.filter((a) => a.severity === "critical" && !a.read).length;

  return (
    <header className="sticky top-0 z-30 flex h-14 w-full items-center justify-between border-b border-slate-200 bg-white/95 px-3 backdrop-blur-md sm:px-5">
      {/* Left: Brand & Mobile Toggle */}
      <div className="flex items-center gap-2.5">
        <button
          id="mobile-menu-toggle-btn"
          onClick={onToggleMobileMenu}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 lg:hidden"
          title="Open Menu"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div
          className="flex cursor-pointer items-center gap-2"
          onClick={() => setActiveTab("dashboard")}
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-900 text-white shadow-xs">
            <Cpu className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-1.5 leading-none">
              <span className="text-base font-extrabold tracking-tight text-slate-900">
                ClassPulse
              </span>
              <span className="rounded bg-indigo-100 px-1 py-0.2 text-[9px] font-black uppercase tracking-wider text-indigo-800">
                AI
              </span>
            </div>
            <p className="hidden text-[10px] font-medium text-slate-500 sm:block leading-none mt-0.5">
              Smart Classroom Facility Intelligence
            </p>
          </div>
        </div>
      </div>

      {/* Middle: Real-time Live Badge */}
      <div className="hidden items-center gap-2 md:flex">
        <div className="flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-600"></span>
          </span>
          AI Telemetry Live
        </div>

        <div className="flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
          <Zap className="h-3 w-3 text-amber-500" />
          <span className="font-mono text-[10px] font-semibold text-slate-700">Gemini 3.7 Flash</span>
        </div>
      </div>

      {/* Right: Role Switcher & Actions */}
      <div className="flex items-center gap-2">
        {/* Role Toggle Selector */}
        <div className="flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5">
          <button
            id="role-student-btn"
            onClick={() => setCurrentRole("student")}
            className={`flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-bold transition-all ${
              currentRole === "student"
                ? "bg-white text-indigo-950 shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <GraduationCap className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Student View</span>
            <span className="sm:hidden">Student</span>
          </button>

          <button
            id="role-admin-btn"
            onClick={() => setCurrentRole("admin")}
            className={`flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-bold transition-all ${
              currentRole === "admin"
                ? "bg-indigo-900 text-white shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Admin Authority</span>
            <span className="sm:hidden">Admin</span>
          </button>
        </div>

        {/* Reset Demo Data */}
        <button
          id="navbar-reset-demo-btn"
          onClick={onResetData}
          disabled={isResetting}
          title="Reset sample classroom & complaints data"
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50"
        >
          <RotateCcw className={`h-3.5 w-3.5 ${isResetting ? "animate-spin" : ""}`} />
        </button>

        {/* Notifications Bell */}
        <button
          id="navbar-alerts-btn"
          onClick={onOpenAlerts}
          className="relative flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition-colors hover:bg-slate-100"
          title="View Active Alerts"
        >
          <Bell className="h-3.5 w-3.5" />
          {unreadAlerts.length > 0 && (
            <span
              className={`absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-black text-white ${
                criticalCount > 0 ? "bg-rose-500 animate-pulse" : "bg-indigo-600"
              }`}
            >
              {unreadAlerts.length}
            </span>
          )}
        </button>
      </div>
    </header>
  );
};
