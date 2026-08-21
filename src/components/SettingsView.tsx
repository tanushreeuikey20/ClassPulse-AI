import React, { useState } from "react";
import {
  Settings,
  Sparkles,
  Zap,
  Sliders,
  RotateCcw,
  ShieldCheck,
  CheckCircle2,
  Cpu,
  Bell,
  Thermometer,
} from "lucide-react";

interface SettingsViewProps {
  onResetData: () => void;
  isResetting: boolean;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  onResetData,
  isResetting,
}) => {
  const [energySensitivity, setEnergySensitivity] = useState<number>(3); // minutes of vacancy before alert
  const [overcrowdingThreshold, setOvercrowdingThreshold] = useState<number>(100); // 100% capacity
  const [tempAlertThreshold, setTempAlertThreshold] = useState<number>(29); // 29 degrees C
  const [autoTriageEnabled, setAutoTriageEnabled] = useState<boolean>(true);
  const [savedSuccess, setSavedSuccess] = useState<boolean>(false);

  const handleSave = () => {
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2000);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      {/* Header */}
      <div className="border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded bg-indigo-900 text-white">
            <Settings className="h-3.5 w-3.5" />
          </div>
          <h1 className="text-base font-extrabold tracking-tight text-slate-900">
            System & Facility Configuration
          </h1>
        </div>
        <p className="text-xs text-slate-500 mt-0.5">
          Tune AI complaint triage parameters, telemetry thresholds, and simulation presets.
        </p>
      </div>

      {savedSuccess && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-300 bg-emerald-50 p-2.5 text-xs font-bold text-emerald-900 animate-in fade-in">
          <CheckCircle2 className="h-4 w-4 text-emerald-700" />
          <span>System parameters updated and propagated to campus IoT nodes.</span>
        </div>
      )}

      {/* AI Triage & Gemini Model Configuration */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-indigo-700" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
            AI Facility Analysis Engine
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
            <div className="text-[11px] font-semibold text-slate-500">Active AI Model</div>
            <div className="mt-0.5 text-xs font-bold text-slate-900 font-mono">
              Gemini 2.5 Flash Engine
            </div>
            <p className="mt-1 text-[11px] text-slate-500 leading-relaxed">
              Performs complaint classification, priority triage, and summary synthesis via Google Gen AI SDK.
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
            <div className="text-[11px] font-semibold text-slate-500">Autonomous Triage</div>
            <div className="mt-0.5 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900">
                {autoTriageEnabled ? "Enabled (Instant)" : "Manual Approval"}
              </span>
              <button
                type="button"
                onClick={() => setAutoTriageEnabled(!autoTriageEnabled)}
                className={`relative inline-flex h-4 w-8 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                  autoTriageEnabled ? "bg-indigo-900" : "bg-slate-300"
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-3 w-3 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                    autoTriageEnabled ? "translate-x-4" : "translate-x-0"
                  }`}
                />
              </button>
            </div>
            <p className="mt-1 text-[11px] text-slate-500 leading-relaxed">
              Directly routes tickets with confidence &gt; 90% to appropriate maintenance queues.
            </p>
          </div>
        </div>
      </div>

      {/* Classroom Condition Thresholds */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3.5">
        <div className="flex items-center gap-2">
          <Sliders className="h-4 w-4 text-indigo-900" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
            Sensor Trigger Thresholds
          </h2>
        </div>

        <div className="space-y-3">
          {/* Energy Wastage Timeout */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="font-semibold text-slate-700">
                Energy Wastage Grace Timeout:
              </span>
              <span className="font-bold text-indigo-950 font-mono">
                {energySensitivity} Minutes of Vacancy
              </span>
            </div>
            <input
              type="range"
              min="1"
              max="15"
              value={energySensitivity}
              onChange={(e) => setEnergySensitivity(parseInt(e.target.value))}
              className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-indigo-900"
            />
            <p className="text-[10px] text-slate-400 mt-0.5">
              Trigger "Energy Wastage Risk" when room headcount = 0 with active appliances.
            </p>
          </div>

          {/* Overcrowding Capacity Limit */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="font-semibold text-slate-700">
                Overcrowding Alert Threshold:
              </span>
              <span className="font-bold text-indigo-950 font-mono">
                {overcrowdingThreshold}% of Seating Limit
              </span>
            </div>
            <input
              type="range"
              min="80"
              max="130"
              step="5"
              value={overcrowdingThreshold}
              onChange={(e) => setOvercrowdingThreshold(parseInt(e.target.value))}
              className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-indigo-900"
            />
            <p className="text-[10px] text-slate-400 mt-0.5">
              Fire overcrowding alert when student headcount exceeds configured percentage.
            </p>
          </div>

          {/* High Temperature Alert Limit */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="font-semibold text-slate-700">
                High Temperature Discomfort Trigger:
              </span>
              <span className="font-bold text-indigo-950 font-mono">
                {tempAlertThreshold}°C
              </span>
            </div>
            <input
              type="range"
              min="26"
              max="35"
              value={tempAlertThreshold}
              onChange={(e) => setTempAlertThreshold(parseInt(e.target.value))}
              className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-indigo-900"
            />
          </div>
        </div>

        <div className="pt-1">
          <button
            onClick={handleSave}
            className="rounded-lg bg-indigo-900 px-3.5 py-1.5 text-xs font-bold text-white shadow-2xs hover:bg-indigo-950"
          >
            Save Parameter Changes
          </button>
        </div>
      </div>

      {/* Demo Reset & Diagnostics */}
      <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-4 shadow-2xs space-y-2">
        <div className="flex items-center gap-2 text-rose-950 font-bold text-xs">
          <RotateCcw className="h-3.5 w-3.5 text-rose-600" />
          <span>Demo Data Management</span>
        </div>
        <p className="text-[11px] text-rose-900 leading-relaxed">
          Reset all complaints, active classroom sensor metrics, and alert notifications to original sample state for presentation demonstrations.
        </p>
        <button
          onClick={onResetData}
          disabled={isResetting}
          className="flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white shadow-2xs hover:bg-rose-700 disabled:opacity-50"
        >
          <RotateCcw className={`h-3 w-3 ${isResetting ? "animate-spin" : ""}`} />
          <span>{isResetting ? "Resetting Sample Data..." : "Reset All Prototype Demo Data"}</span>
        </button>
      </div>
    </div>
  );
};
