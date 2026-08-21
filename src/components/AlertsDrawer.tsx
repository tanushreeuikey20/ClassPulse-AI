import React from "react";
import { AlertItem, NavigationTab } from "../types";
import {
  X,
  Bell,
  AlertTriangle,
  Zap,
  Users,
  AlertOctagon,
  CheckCircle2,
  Trash2,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";

interface AlertsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  alerts: AlertItem[];
  onDismiss: (id: string) => void;
  onClearAll: () => void;
  setActiveTab: (tab: NavigationTab) => void;
  onSelectRoomForMonitor: (roomNumber: string) => void;
}

export const AlertsDrawer: React.FC<AlertsDrawerProps> = ({
  isOpen,
  onClose,
  alerts,
  onDismiss,
  onClearAll,
  setActiveTab,
  onSelectRoomForMonitor,
}) => {
  if (!isOpen) return null;

  const getAlertIcon = (type: AlertItem["type"], severity: AlertItem["severity"]) => {
    if (type === "energy_wastage") {
      return <Zap className="h-5 w-5 text-amber-500" />;
    }
    if (type === "overcrowding") {
      return <Users className="h-5 w-5 text-rose-500" />;
    }
    if (severity === "critical") {
      return <AlertOctagon className="h-5 w-5 text-rose-600" />;
    }
    return <AlertTriangle className="h-5 w-5 text-amber-600" />;
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-slate-900/50 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      <div className="fixed inset-y-0 right-0 flex max-w-full pl-10">
        <div className="w-screen max-w-md bg-white shadow-2xl flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 bg-slate-50/50">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded bg-indigo-900 text-white">
                <Bell className="h-3.5 w-3.5" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  Real-Time Campus Alerts
                </h3>
                <p className="text-[10px] text-slate-500 font-mono">
                  {alerts.filter((a) => !a.read).length} active notifications
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {alerts.length > 0 && (
                <button
                  onClick={onClearAll}
                  className="text-[11px] font-bold text-slate-500 hover:text-slate-900"
                  title="Clear all alerts"
                >
                  Clear All
                </button>
              )}
              <button
                onClick={onClose}
                className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Alerts Stream */}
          <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
            {alerts.length === 0 ? (
              <div className="py-12 text-center text-slate-400">
                <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600 mb-1.5" />
                <h4 className="font-bold text-xs text-slate-700">No Active Facility Alerts</h4>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  All classrooms and equipment operating normally.
                </p>
              </div>
            ) : (
              alerts.map((alert) => (
                <div
                  key={alert.id}
                  className={`rounded-lg border p-3 transition-all ${
                    alert.severity === "critical"
                      ? "border-rose-300 bg-rose-50/60"
                      : alert.type === "energy_wastage"
                      ? "border-amber-300 bg-amber-50/60"
                      : "border-slate-200 bg-white shadow-2xs"
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <div className="mt-0.5 shrink-0">
                      {getAlertIcon(alert.type, alert.severity)}
                    </div>
                    <div className="flex-1 min-w-0 space-y-0.5">
                      <div className="flex items-center justify-between">
                        <span className="rounded bg-indigo-900 px-1.5 py-0.2 text-[9px] font-bold font-mono text-white">
                          Room {alert.roomNumber}
                        </span>
                        <span className="text-[9px] font-mono text-slate-400">
                          {new Date(alert.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>

                      <h4 className="text-xs font-bold text-slate-900 leading-snug">
                        {alert.title}
                      </h4>
                      <p className="text-[11px] text-slate-600 leading-relaxed">
                        {alert.message}
                      </p>

                      {alert.actionRequired && (
                        <p className="text-[10px] font-semibold text-amber-900">
                          ⚠️ Action: {alert.actionRequired}
                        </p>
                      )}

                      <div className="mt-2 flex items-center justify-between pt-1.5 border-t border-slate-100">
                        <button
                          onClick={() => {
                            onClose();
                            if (alert.type === "energy_wastage" || alert.type === "overcrowding") {
                              onSelectRoomForMonitor(alert.roomNumber);
                            } else {
                              setActiveTab("complaints");
                            }
                          }}
                          className="flex items-center gap-1 text-[11px] font-bold text-indigo-900 hover:text-indigo-950"
                        >
                          <span>Inspect Issue</span>
                          <ArrowRight className="h-3 w-3" />
                        </button>

                        <button
                          onClick={() => onDismiss(alert.id)}
                          className="text-[10px] font-medium text-slate-400 hover:text-slate-700"
                        >
                          Acknowledge
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
