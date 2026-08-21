import React, { useState, useRef, useEffect, useCallback } from "react";
import { Classroom, OccupancyStatus } from "../types";
import {
  Activity,
  Zap,
  Users,
  AlertTriangle,
  CheckCircle2,
  Thermometer,
  Volume2,
  Wifi,
  Sliders,
  Power,
  RefreshCw,
  Video,
  Eye,
  Sparkles,
  ArrowRight,
  ShieldAlert,
  Flame,
  Info,
  Maximize2,
  Building2,
  Camera,
  CameraOff,
  AlertCircle,
  Play,
  Square,
  Clock,
  Cpu,
  Loader2,
} from "lucide-react";
import {
  setClassroomScenario,
  updateClassroomAppliance,
  analyzeClassroomVision,
  ClassroomVisionResult,
} from "../services/api";

interface ClassroomMonitorProps {
  classrooms: Classroom[];
  onRefresh: () => void;
  onSelectRoomForComplaint: (roomNumber: string) => void;
  onNavigateToManagement?: () => void;
}

export const ClassroomMonitor: React.FC<ClassroomMonitorProps> = ({
  classrooms,
  onRefresh,
  onSelectRoomForComplaint,
  onNavigateToManagement,
}) => {
  const [selectedRoomId, setSelectedRoomId] = useState<string>(classrooms[0]?.id || "cls-1");
  const [isSimulatingScenario, setIsSimulatingScenario] = useState<boolean>(false);
  const [simVisionActive, setSimVisionActive] = useState<boolean>(true);

  // Live Camera vs Demo Mode State
  const [feedMode, setFeedMode] = useState<"live" | "demo">("demo");
  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isStartingCamera, setIsStartingCamera] = useState<boolean>(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Real-Time Gemini Vision Analysis State
  const [visionResult, setVisionResult] = useState<ClassroomVisionResult | null>(null);
  const [isAnalyzingFrame, setIsAnalyzingFrame] = useState<boolean>(false);
  const [lastAnalysisTime, setLastAnalysisTime] = useState<string | null>(null);
  const [visionStatus, setVisionStatus] = useState<"idle" | "analyzing" | "active" | "unavailable">("idle");
  const [visionError, setVisionError] = useState<string | null>(null);
  const analyzingRef = useRef<boolean>(false);

  // If selected room no longer exists, select first available classroom
  const selectedRoom = classrooms.find((c) => c.id === selectedRoomId) || classrooms[0];

  // Start live webcam stream
  const startCamera = async () => {
    setCameraError(null);
    setIsStartingCamera(true);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("Webcam access is not supported by your browser environment.");
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: "user",
        },
        audio: false,
      });

      streamRef.current = stream;
      setIsCameraActive(true);
      setFeedMode("live");

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        try {
          await videoRef.current.play();
        } catch (playErr) {
          console.warn("Video play interrupted:", playErr);
        }
      }
    } catch (err: any) {
      console.error("Camera permission / access error:", err);
      let message = "Camera permission was denied or no camera device was found.";
      if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
        message =
          "Camera access was denied. Please allow camera permissions in your browser address bar to stream your webcam.";
      } else if (err.name === "NotFoundError" || err.name === "DevicesNotFoundError") {
        message = "No webcam device was found connected to your computer.";
      } else if (err.name === "NotReadableError" || err.name === "TrackStartError") {
        message = "Camera is already in use by another application.";
      } else if (err.message) {
        message = err.message;
      }
      setCameraError(message);
      setIsCameraActive(false);
    } finally {
      setIsStartingCamera(false);
    }
  };

  // Stop live webcam stream
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
    setVisionStatus("idle");
    setVisionResult(null);
  };

  // Re-attach video stream if element re-mounts
  useEffect(() => {
    if (isCameraActive && streamRef.current && videoRef.current) {
      if (videoRef.current.srcObject !== streamRef.current) {
        videoRef.current.srcObject = streamRef.current;
        videoRef.current.play().catch((e) => console.warn("Video play error", e));
      }
    }
  }, [isCameraActive, feedMode]);

  // Clean up stream on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  // Capture frame and send to Gemini Vision
  const captureAndAnalyzeFrame = useCallback(async () => {
    if (!videoRef.current || !streamRef.current || analyzingRef.current || feedMode !== "live") {
      return;
    }

    if (
      videoRef.current.readyState < 2 ||
      videoRef.current.videoWidth === 0 ||
      videoRef.current.videoHeight === 0
    ) {
      return;
    }

    try {
      analyzingRef.current = true;
      setIsAnalyzingFrame(true);
      setVisionStatus("analyzing");

      const canvas = document.createElement("canvas");
      // Scale down slightly for fast transfer and responsive vision reasoning
      const scale = Math.min(1, 640 / (videoRef.current.videoWidth || 640));
      canvas.width = Math.round((videoRef.current.videoWidth || 640) * scale);
      canvas.height = Math.round((videoRef.current.videoHeight || 480) * scale);

      const ctx = canvas.getContext("2d");
      if (!ctx) {
        analyzingRef.current = false;
        setIsAnalyzingFrame(false);
        return;
      }

      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      const imageBase64 = canvas.toDataURL("image/jpeg", 0.68);

      const res = await analyzeClassroomVision({
        imageBase64,
        roomId: selectedRoom?.id,
        roomNumber: selectedRoom?.roomNumber,
        capacity: selectedRoom?.capacity || 60,
        lightsOn: selectedRoom?.lightsOn,
        fanAcOn: selectedRoom?.fanAcOn || selectedRoom?.fanOn || selectedRoom?.acOn,
        fanOn: selectedRoom?.fanOn,
        acOn: selectedRoom?.acOn,
        temperature: selectedRoom?.temperature,
      });

      if (res.success && res.isAvailable) {
        setVisionResult(res);
        setVisionStatus("active");
        setVisionError(null);
        setLastAnalysisTime(
          new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })
        );
        onRefresh();
      } else {
        setVisionStatus("unavailable");
        setVisionError(res.error || "AI Vision unavailable");
      }
    } catch (err: any) {
      console.warn("Vision analysis error:", err);
      setVisionStatus("unavailable");
      setVisionError(err?.message || "AI Vision unavailable");
    } finally {
      analyzingRef.current = false;
      setIsAnalyzingFrame(false);
    }
  }, [
    feedMode,
    selectedRoom?.id,
    selectedRoom?.roomNumber,
    selectedRoom?.capacity,
    selectedRoom?.lightsOn,
    selectedRoom?.fanAcOn,
    selectedRoom?.fanOn,
    selectedRoom?.acOn,
    selectedRoom?.temperature,
    onRefresh,
  ]);

  // Periodic capture every 4 seconds when Live Camera is active
  useEffect(() => {
    let intervalId: any = null;
    let initialTimeoutId: any = null;

    if (feedMode === "live" && isCameraActive) {
      // Warm up camera for 1.2s before first frame capture
      initialTimeoutId = setTimeout(() => {
        captureAndAnalyzeFrame();
      }, 1200);

      intervalId = setInterval(() => {
        captureAndAnalyzeFrame();
      }, 4000);

      return () => {
        clearTimeout(initialTimeoutId);
        clearInterval(intervalId);
      };
    } else {
      setVisionStatus("idle");
      setVisionResult(null);
      setVisionError(null);
    }
  }, [feedMode, isCameraActive, captureAndAnalyzeFrame]);

  const handleScenarioChange = async (
    scenario: "empty_energy_waste" | "normal_occupancy" | "overcrowded" | "high_heat"
  ) => {
    if (!selectedRoom) return;
    setIsSimulatingScenario(true);
    try {
      await setClassroomScenario(selectedRoom.id, scenario);
      onRefresh();
    } catch (err) {
      console.error("Failed to switch scenario:", err);
    } finally {
      setIsSimulatingScenario(false);
    }
  };

  const handleToggleAppliance = async (
    key: "lightsOn" | "fanAcOn" | "projectorOn",
    currentVal: boolean
  ) => {
    if (!selectedRoom) return;
    try {
      await updateClassroomAppliance(selectedRoom.id, {
        [key]: !currentVal,
      });
      onRefresh();
    } catch (err) {
      console.error("Failed to toggle appliance:", err);
    }
  };

  const handleApplyAutoFix = async () => {
    if (!selectedRoom) return;
    try {
      if (effectiveEnergyWastageRisk) {
        await updateClassroomAppliance(selectedRoom.id, {
          lightsOn: false,
          fanAcOn: false,
          projectorOn: false,
        });
      }
      onRefresh();
    } catch (err) {
      console.error("Failed to apply fix:", err);
    }
  };

  const handleOccupancySlider = async (newCount: number) => {
    if (!selectedRoom) return;
    try {
      await updateClassroomAppliance(selectedRoom.id, {
        currentOccupancy: newCount,
      });
      onRefresh();
    } catch (err) {
      console.error("Failed to update occupancy:", err);
    }
  };

  if (!selectedRoom) {
    return <div className="p-8 text-center text-slate-500">Loading classroom sensors...</div>;
  }

  // Determine active metrics based on Mode (Live Camera vs Demo Mode)
  const isLiveVisionActive = feedMode === "live" && isCameraActive && visionResult?.isAvailable;
  
  const displayStudentCount = isLiveVisionActive && visionResult?.studentsDetected !== undefined
    ? visionResult.studentsDetected
    : selectedRoom.currentOccupancy;

  const displayCapacity = selectedRoom.capacity;
  const displayOccupancyPct = Math.round((displayStudentCount / displayCapacity) * 100);

  const displayOccupancyStatus = isLiveVisionActive && visionResult?.occupancyStatus
    ? visionResult.occupancyStatus
    : selectedRoom.occupancyStatus;

  // Energy Wastage & Overcrowding Detection
  const effectiveEnergyWastageRisk = isLiveVisionActive && visionResult?.energyWastageRisk !== undefined
    ? visionResult.energyWastageRisk
    : selectedRoom.energyWastageRisk;

  const effectiveDetectedProblem = isLiveVisionActive && visionResult
    ? visionResult.detectedProblem
    : selectedRoom.detectedProblem;

  const effectiveRecommendation = isLiveVisionActive && visionResult
    ? visionResult.recommendation
    : selectedRoom.recommendation;

  return (
    <div className="space-y-4">
      {/* Top Banner: Real-time Telemetry & Mode Status */}
      <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded bg-indigo-900 text-white">
              <Activity className="h-3.5 w-3.5" />
            </div>
            <h1 className="text-base font-extrabold tracking-tight text-slate-900">
              AI Real-Time Classroom Monitor & Sensor Feed
            </h1>
            {feedMode === "live" && isCameraActive ? (
              <span className="flex items-center gap-1 rounded bg-emerald-100 border border-emerald-300 px-2 py-0.5 text-[10px] font-black text-emerald-800 animate-pulse">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 animate-ping" />
                Live Camera Feed Active
              </span>
            ) : (
              <span className="rounded bg-indigo-100 border border-indigo-300 px-2 py-0.2 text-[10px] font-black text-indigo-800">
                Demo Sensor Feed
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Intelligent vision & IoT monitoring for occupancy density, power efficiency, and ambient comfort across campus halls.
          </p>
        </div>

        {/* Mode Status Pill & Global Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {feedMode === "live" && isCameraActive ? (
            <div className="rounded-lg border border-emerald-300 bg-emerald-50/80 px-2.5 py-1 text-xs text-emerald-950">
              <div className="flex items-center gap-1.5 font-bold">
                <Cpu className="h-3 w-3 text-emerald-700" />
                <span>Gemini Vision Live Analysis</span>
              </div>
              <p className="text-[10px] text-emerald-700">
                {visionStatus === "analyzing"
                  ? "Analyzing webcam frame..."
                  : visionStatus === "active"
                  ? "Real webcam frames analyzed every 4s"
                  : "Webcam active — processing"}
              </p>
            </div>
          ) : (
            <div className="rounded-lg border border-indigo-200 bg-indigo-50/50 px-2.5 py-1 text-xs text-indigo-950">
              <div className="flex items-center gap-1.5 font-bold">
                <Sparkles className="h-3 w-3 text-indigo-700" />
                <span>Simulated Demo Mode Active</span>
              </div>
              <p className="text-[10px] text-indigo-700">
                Live simulated real-time telemetry
              </p>
            </div>
          )}

          {onNavigateToManagement && (
            <button
              onClick={onNavigateToManagement}
              className="flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-50"
            >
              <Building2 className="h-3.5 w-3.5 text-indigo-900" />
              <span>Manage Classrooms</span>
            </button>
          )}

          <button
            onClick={onRefresh}
            className="flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-3 w-3" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Classroom Selector Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {classrooms.map((room) => {
          const isSelected = room.id === selectedRoom.id;
          const displayTitle =
            room.roomNumber.startsWith("Room") ||
            room.roomNumber.startsWith("Lab") ||
            room.roomNumber.startsWith("Seminar")
              ? room.roomNumber
              : `Room ${room.roomNumber}`;

          return (
            <button
              key={room.id}
              id={`monitor-select-room-${room.roomNumber.replace(/\s+/g, "-")}`}
              onClick={() => setSelectedRoomId(room.id)}
              className={`flex shrink-0 items-center gap-2 rounded-lg border px-3 py-1.5 text-left transition-all ${
                isSelected
                  ? "border-indigo-900 bg-indigo-900 text-white shadow-2xs"
                  : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
              }`}
            >
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold font-mono">{displayTitle}</span>
                  {room.energyWastageRisk && (
                    <span className="rounded bg-amber-400 px-1 py-0.2 text-[8px] font-black text-amber-950">
                      WASTE
                    </span>
                  )}
                </div>
                <span
                  className={`text-[9px] ${
                    isSelected ? "text-indigo-200" : "text-slate-500"
                  }`}
                >
                  {room.currentOccupancy}/{room.capacity} ({room.condition})
                </span>
              </div>
            </button>
          );
        })}

        {onNavigateToManagement && (
          <button
            onClick={onNavigateToManagement}
            className="flex shrink-0 items-center gap-1.5 rounded-lg border border-dashed border-indigo-300 bg-indigo-50/70 px-3 py-2 text-xs font-bold text-indigo-900 hover:border-indigo-400 hover:bg-indigo-100 transition-colors"
          >
            <Building2 className="h-3.5 w-3.5" />
            <span>+ Add / Manage Rooms</span>
          </button>
        )}
      </div>

      {/* Demo Scenario Switcher (Available in Demo Mode) */}
      {feedMode === "demo" && (
        <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-2xs">
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                <Sliders className="h-3.5 w-3.5 text-indigo-900" />
                <span>Test Specific AI Scenarios (Room {selectedRoom.roomNumber}):</span>
              </div>
              <p className="text-[11px] text-slate-500">
                Trigger different classroom conditions to demonstrate automated AI problem detection.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                id="scenario-empty-energy-waste-btn"
                onClick={() => handleScenarioChange("empty_energy_waste")}
                disabled={isSimulatingScenario}
                className={`flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold transition-all ${
                  selectedRoom.condition === "Energy Wastage"
                    ? "border-amber-400 bg-amber-500 text-white shadow-2xs"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:border-amber-300 hover:bg-amber-50"
                }`}
              >
                <Zap className="h-3 w-3" />
                <span>1. Empty Room (Energy Waste)</span>
              </button>

              <button
                id="scenario-normal-occupancy-btn"
                onClick={() => handleScenarioChange("normal_occupancy")}
                disabled={isSimulatingScenario}
                className={`flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold transition-all ${
                  selectedRoom.condition === "Optimal"
                    ? "border-emerald-500 bg-emerald-700 text-white shadow-2xs"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:border-emerald-300 hover:bg-emerald-50"
                }`}
              >
                <CheckCircle2 className="h-3 w-3" />
                <span>2. Normal Occupancy</span>
              </button>

              <button
                id="scenario-overcrowded-btn"
                onClick={() => handleScenarioChange("overcrowded")}
                disabled={isSimulatingScenario}
                className={`flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold transition-all ${
                  selectedRoom.condition === "Overcrowded"
                    ? "border-rose-400 bg-rose-600 text-white shadow-2xs"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:border-rose-300 hover:bg-rose-50"
                }`}
              >
                <Users className="h-3 w-3" />
                <span>3. Overcrowded</span>
              </button>

              <button
                id="scenario-high-heat-btn"
                onClick={() => handleScenarioChange("high_heat")}
                disabled={isSimulatingScenario}
                className={`flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold transition-all ${
                  selectedRoom.condition === "High Heat / Uncomfortable"
                    ? "border-orange-400 bg-orange-600 text-white shadow-2xs"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:border-orange-300 hover:bg-orange-50"
                }`}
              >
                <Flame className="h-3 w-3" />
                <span>4. High Heat</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DETECTED PROBLEM & AI RECOMMENDATION BANNER */}
      {effectiveDetectedProblem && (
        <div
          id="classroom-detected-problem-banner"
          className={`overflow-hidden rounded-xl border p-3.5 shadow-2xs transition-all ${
            effectiveEnergyWastageRisk
              ? "border-amber-300 bg-amber-50/70 text-amber-950"
              : displayOccupancyStatus === "Overcrowded" || selectedRoom.condition === "Overcrowded"
              ? "border-rose-300 bg-rose-50/60 text-rose-950"
              : "border-orange-300 bg-orange-50/60 text-orange-950"
          }`}
        >
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-2.5">
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                  effectiveEnergyWastageRisk
                    ? "bg-amber-600 text-white"
                    : displayOccupancyStatus === "Overcrowded" || selectedRoom.condition === "Overcrowded"
                    ? "bg-rose-600 text-white"
                    : "bg-orange-600 text-white"
                }`}
              >
                {effectiveEnergyWastageRisk ? (
                  <Zap className="h-4 w-4" />
                ) : (
                  <AlertTriangle className="h-4 w-4" />
                )}
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-black/10 px-1.5 py-0.2 text-[9px] font-black uppercase tracking-wider">
                    {effectiveEnergyWastageRisk
                      ? "Energy Wastage Risk Detected"
                      : displayOccupancyStatus === "Overcrowded"
                      ? "Overcrowding Detected"
                      : "Classroom Issue Detected"}
                  </span>
                  <span className="text-[11px] font-bold font-mono">Room {selectedRoom.roomNumber}</span>
                  {isLiveVisionActive && (
                    <span className="rounded bg-indigo-900 text-white px-1.5 py-0.2 text-[8px] font-black font-mono">
                      GEMINI VISION LIVE
                    </span>
                  )}
                </div>
                <h3 className="text-sm font-extrabold tracking-tight">
                  {effectiveDetectedProblem}
                </h3>
                {effectiveRecommendation && (
                  <p className="text-xs font-semibold opacity-90">
                    💡 AI Recommendation: {effectiveRecommendation}
                  </p>
                )}
              </div>
            </div>

            {/* Quick Action Button for AI Recommendation */}
            <div className="flex flex-wrap items-center gap-2">
              {effectiveEnergyWastageRisk && (
                <button
                  id="auto-fix-power-down-btn"
                  onClick={handleApplyAutoFix}
                  className="flex items-center gap-1.5 rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-bold text-white shadow-2xs transition-transform hover:scale-[1.02] active:scale-[0.98]"
                >
                  <Power className="h-3.5 w-3.5" />
                  <span>Turn OFF Idle Appliances</span>
                </button>
              )}

              <button
                id="dispatch-complaint-from-monitor-btn"
                onClick={() => onSelectRoomForComplaint(selectedRoom.roomNumber)}
                className="flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 hover:bg-slate-50"
              >
                <span>File Ticket</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Optimal Room State Banner if no problem */}
      {!effectiveDetectedProblem && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 text-emerald-950 shadow-2xs">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-600 text-white">
              <CheckCircle2 className="h-4 w-4" />
            </div>
            <div>
              <h4 className="text-xs font-bold">
                Optimal Environment & Power Efficiency in Room {selectedRoom.roomNumber}
              </h4>
              <p className="text-[11px] text-emerald-800 font-medium">
                {effectiveRecommendation || "All metrics within healthy educational parameters."}
              </p>
            </div>
          </div>
          <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800">
            <span>Standby Active</span>
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 animate-ping" />
          </span>
        </div>
      )}

      {/* Main Monitoring Detail Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Camera Feed & Real-time AI Vision (7 cols) */}
        <div className="space-y-3 lg:col-span-7">
          {/* CAMERA MODE & ACTIVATION BAR (Directly above the camera monitoring panel) */}
          <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-2xs">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              {/* Mode Toggle: Live Camera | Demo Mode */}
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-slate-800 mr-1">Camera Feed:</span>
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
                  <button
                    type="button"
                    id="toggle-live-camera-mode"
                    onClick={() => {
                      setFeedMode("live");
                      if (!isCameraActive) {
                        startCamera();
                      }
                    }}
                    className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-bold transition-all ${
                      feedMode === "live"
                        ? "bg-white text-indigo-950 shadow-2xs border border-slate-200/80"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <Camera className="h-3.5 w-3.5 text-rose-600" />
                    <span>Live Camera</span>
                    {isCameraActive && (
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping" />
                    )}
                  </button>
                  <button
                    type="button"
                    id="toggle-demo-mode"
                    onClick={() => setFeedMode("demo")}
                    className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-bold transition-all ${
                      feedMode === "demo"
                        ? "bg-white text-indigo-950 shadow-2xs border border-slate-200/80"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5 text-indigo-700" />
                    <span>Demo Mode</span>
                  </button>
                </div>
              </div>

              {/* Prominent Action Button: Start Live Camera / Stop Camera */}
              <div className="flex items-center gap-2">
                {!isCameraActive ? (
                  <button
                    type="button"
                    id="start-live-camera-btn"
                    onClick={startCamera}
                    disabled={isStartingCamera}
                    className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-black text-white shadow-2xs transition-all hover:bg-emerald-700 active:scale-95 disabled:opacity-50"
                  >
                    <Camera className="h-3.5 w-3.5" />
                    <span>{isStartingCamera ? "Connecting..." : "📷 Start Live Camera"}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    id="stop-live-camera-btn"
                    onClick={stopCamera}
                    className="flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-2xs transition-all hover:bg-rose-700 active:scale-95"
                  >
                    <CameraOff className="h-3.5 w-3.5" />
                    <span>🛑 Stop Camera</span>
                  </button>
                )}
              </div>
            </div>

            {/* Camera Permission or Access Error Banner */}
            {cameraError && (
              <div className="mt-2.5 flex items-start justify-between rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-rose-900">
                <div className="flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                  <div className="text-xs">
                    <p className="font-bold">Camera Access Notification</p>
                    <p className="text-[11px] text-rose-800 mt-0.5">{cameraError}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={startCamera}
                    className="rounded bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-rose-700"
                  >
                    Retry
                  </button>
                  <button
                    type="button"
                    onClick={() => setCameraError(null)}
                    className="rounded bg-white border border-rose-300 px-1.5 py-0.5 text-[10px] font-semibold text-rose-800 hover:bg-rose-100"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Camera Stage Container */}
          <div className="overflow-hidden rounded-xl border border-slate-900 bg-slate-950 text-white shadow-2xs">
            {/* Live Camera View Header */}
            <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900 px-3.5 py-2.5">
              <div className="flex items-center gap-2">
                <Video
                  className={`h-3.5 w-3.5 ${
                    isCameraActive ? "text-emerald-400 animate-pulse" : "text-rose-500"
                  }`}
                />
                <span className="text-xs font-bold font-mono tracking-wide">
                  {isCameraActive
                    ? `LIVE-WEBCAM // Room ${selectedRoom.roomNumber}`
                    : `CAM-0${selectedRoom.roomNumber.replace(/\D/g, "") || "1"} // ${selectedRoom.name}`}
                </span>

                {/* Status Badges */}
                {isCameraActive ? (
                  <span className="flex items-center gap-1 rounded bg-emerald-500/20 border border-emerald-400/40 px-2 py-0.5 text-[9px] font-black text-emerald-300 animate-pulse font-mono">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping" />
                    LIVE CAMERA ACTIVE
                  </span>
                ) : (
                  <span className="rounded bg-slate-800 border border-slate-700 px-1.5 py-0.2 text-[8px] font-mono text-slate-300">
                    DEMO SIMULATION • 30 FPS
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 text-xs">
                {isCameraActive ? (
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="flex items-center gap-1 rounded bg-rose-950/80 border border-rose-800/80 px-2 py-0.5 text-[10px] font-bold text-rose-300 hover:bg-rose-900"
                  >
                    <Square className="h-2.5 w-2.5 fill-rose-300" />
                    <span>Stop Camera</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setSimVisionActive(!simVisionActive)}
                    className={`flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                      simVisionActive
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-800 text-slate-400 hover:text-white"
                    }`}
                  >
                    <Eye className="h-3 w-3" />
                    <span>AI Vision Overlay: {simVisionActive ? "ON" : "OFF"}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Video / Simulator View Stage */}
            <div className="relative flex h-56 w-full items-center justify-center overflow-hidden bg-slate-900 sm:h-64">
              {feedMode === "live" && isCameraActive ? (
                /* ACTUAL LIVE WEBCAM VIDEO WITH REAL-TIME GEMINI VISION HUD */
                <div className="relative h-full w-full bg-black">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="h-full w-full object-cover"
                  />

                  {/* Top Left: AI Analysis Status Badge */}
                  <div className="absolute top-2.5 left-2.5 z-10 flex flex-col gap-1.5">
                    {visionStatus === "analyzing" ? (
                      <span className="inline-flex items-center gap-1.5 rounded-md bg-black/80 backdrop-blur-sm border border-indigo-400/50 px-2.5 py-1 text-[10px] font-mono font-bold text-indigo-300">
                        <Loader2 className="h-3 w-3 animate-spin text-indigo-400" />
                        Analyzing Classroom Frame...
                      </span>
                    ) : visionStatus === "active" ? (
                      <span className="inline-flex items-center gap-1.5 rounded-md bg-black/80 backdrop-blur-sm border border-emerald-400/50 px-2.5 py-1 text-[10px] font-mono font-bold text-emerald-300">
                        <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                        Gemini Vision Analysis Active
                      </span>
                    ) : visionStatus === "unavailable" ? (
                      <span className="inline-flex items-center gap-1.5 rounded-md bg-black/85 backdrop-blur-sm border border-rose-400/50 px-2.5 py-1 text-[10px] font-mono font-bold text-rose-300">
                        <AlertCircle className="h-3 w-3 text-rose-400" />
                        AI Vision unavailable
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-md bg-black/75 backdrop-blur-sm border border-amber-400/40 px-2.5 py-1 text-[10px] font-mono font-bold text-amber-300">
                        <span className="h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
                        Camera Active — AI Initializing
                      </span>
                    )}

                    {visionResult?.observation && visionStatus === "active" && (
                      <span className="rounded bg-black/70 px-2 py-0.5 text-[8.5px] font-mono text-slate-200 w-fit backdrop-blur-sm border border-white/10">
                        {visionResult.observation}
                      </span>
                    )}

                    {visionStatus === "unavailable" && visionError && (
                      <span className="rounded bg-rose-950/80 px-2 py-0.5 text-[8.5px] font-mono text-rose-200 w-fit backdrop-blur-sm border border-rose-800">
                        {visionError}
                      </span>
                    )}
                  </div>

                  {/* Top Right: Live Streaming & Confidence Badges */}
                  <div className="absolute top-2.5 right-2.5 z-10 flex flex-col items-end gap-1">
                    <span className="rounded bg-emerald-950/80 border border-emerald-500/50 px-2 py-0.5 text-[9px] font-mono font-bold text-emerald-300">
                      🔴 LIVE STREAM
                    </span>
                    {visionResult?.confidence && (
                      <span className="rounded bg-black/70 border border-white/15 px-1.5 py-0.5 text-[8.5px] font-mono text-indigo-300 backdrop-blur-sm">
                        Confidence: {Math.round(visionResult.confidence * 100)}%
                      </span>
                    )}
                  </div>

                  {/* Center HUD: Detected Count Overlay (Real Gemini Data) */}
                  {visionResult?.studentsDetected !== undefined && visionStatus === "active" && (
                    <div className="absolute bottom-11 right-3 z-10 rounded-lg bg-black/80 border border-indigo-500/40 p-2 backdrop-blur-md">
                      <div className="text-right">
                        <div className="text-[9px] font-mono uppercase text-indigo-300 font-bold">
                          Visible People
                        </div>
                        <div className="text-lg font-black text-white font-mono leading-none mt-0.5">
                          {visionResult.studentsDetected}{" "}
                          <span className="text-[10px] text-slate-400 font-sans">
                            / {selectedRoom.capacity}
                          </span>
                        </div>
                        <div className="text-[8.5px] font-bold mt-0.5 text-emerald-400">
                          {displayOccupancyStatus} ({displayOccupancyPct}%)
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Bottom Left: Live Telemetry & Timestamp */}
                  <div className="absolute bottom-2 left-3 z-10 text-[9px] font-mono text-slate-300 bg-black/75 px-2.5 py-1 rounded-md backdrop-blur-sm border border-white/10 space-y-0.5">
                    <div>ROOM: {selectedRoom.roomNumber} ({selectedRoom.name})</div>
                    <div>LAST ANALYSIS: {lastAnalysisTime || "Pending first frame"}</div>
                  </div>
                </div>
              ) : feedMode === "live" && !isCameraActive ? (
                /* LIVE CAMERA READY / PROMPT VIEW */
                <div className="relative z-10 flex flex-col items-center justify-center p-6 text-center space-y-3 max-w-sm">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-950/80 border border-indigo-700/50 text-indigo-300 shadow-inner">
                    <Camera className="h-6 w-6" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">Live Camera Standby</h4>
                    <p className="text-xs text-slate-400 mt-1">
                      Stream your webcam video directly into the Room {selectedRoom.roomNumber} monitoring screen to perform AI occupancy estimation with Gemini Vision.
                    </p>
                  </div>
                  <button
                    type="button"
                    id="stage-start-live-camera-btn"
                    onClick={startCamera}
                    disabled={isStartingCamera}
                    className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-md hover:bg-emerald-700 transition-colors"
                  >
                    <Camera className="h-4 w-4" />
                    <span>{isStartingCamera ? "Initializing Camera..." : "📷 Start Live Camera"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFeedMode("demo")}
                    className="text-[11px] text-slate-400 hover:text-slate-200 underline"
                  >
                    Switch to Demo Simulation Mode
                  </button>
                </div>
              ) : (
                /* DEMO MODE: SIMULATED CLASSROOM & TELEMETRY */
                <>
                  {/* Background classroom grid representation */}
                  <div
                    className="absolute inset-0 opacity-20"
                    style={{
                      backgroundImage:
                        "radial-gradient(circle, #6366f1 1px, transparent 1px)",
                      backgroundSize: "20px 20px",
                    }}
                  />

                  {/* Classroom layout visual representation */}
                  <div className="relative z-10 flex flex-col items-center justify-center p-4 text-center space-y-2">
                    <div className="rounded-xl border border-slate-700/80 bg-slate-800/80 p-3 backdrop-blur-md">
                      <div className="flex items-center justify-center gap-3">
                        <Users className="h-7 w-7 text-indigo-400" />
                        <div className="text-left">
                          <div className="text-xl font-black text-white font-mono">
                            {selectedRoom.currentOccupancy}{" "}
                            <span className="text-xs font-normal text-slate-400 font-sans">
                              / {selectedRoom.capacity} Occupants
                            </span>
                          </div>
                          <div className="text-[11px] font-semibold text-indigo-300">
                            Density: {selectedRoom.occupancyStatus}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Simulated Computer Vision Detection Tags */}
                    {simVisionActive && (
                      <div className="flex flex-wrap items-center justify-center gap-1.5">
                        <span className="rounded border border-emerald-500/40 bg-emerald-950/60 px-1.5 py-0.2 text-[9px] font-mono text-emerald-300">
                          [Headcount YOLO: {selectedRoom.currentOccupancy} detected]
                        </span>
                        <span className="rounded border border-blue-500/40 bg-blue-950/60 px-1.5 py-0.2 text-[9px] font-mono text-blue-300">
                          [Light: {selectedRoom.lightsOn ? "ACTIVE (420 lx)" : "OFF (12 lx)"}]
                        </span>
                        <span className="rounded border border-amber-500/40 bg-amber-950/60 px-1.5 py-0.2 text-[9px] font-mono text-amber-300">
                          [HVAC: {selectedRoom.fanAcOn ? "RUNNING" : "STOPPED"}]
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Real-time telemetry stamps on screen corner */}
                  <div className="absolute bottom-2 left-3 text-[9px] font-mono text-slate-400 space-y-0.5">
                    <div>CONFIDENCE: 98.4%</div>
                    <div>ENV: {selectedRoom.temperature}°C | NOISE: {selectedRoom.noiseLevelDb}dB</div>
                  </div>

                  <div className="absolute top-2 right-2">
                    <span className="rounded bg-black/70 px-1.5 py-0.5 text-[9px] font-mono font-bold text-emerald-400">
                      {selectedRoom.energyWastageRisk ? "⚠️ ENERGY_ALERT" : "✅ NORMAL_OPERATIONS"}
                    </span>
                  </div>
                </>
              )}
            </div>

            {/* Occupant Headcount Control / Live Status Bar */}
            <div className="border-t border-slate-800 bg-slate-900 p-3">
              {feedMode === "live" && isCameraActive ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-200">
                    <span className="font-semibold text-[11px] flex items-center gap-1.5">
                      <Camera className="h-3.5 w-3.5 text-emerald-400" />
                      Live Camera Occupancy (Gemini Vision):
                    </span>
                    <span className="font-mono font-black text-emerald-400 text-xs">
                      {displayStudentCount} Students ({displayOccupancyPct}%)
                    </span>
                  </div>

                  {/* Live Progress Bar */}
                  <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden border border-slate-700">
                    <div
                      className={`h-full transition-all duration-500 ${
                        displayStudentCount === 0
                          ? "bg-slate-500 w-0"
                          : displayOccupancyStatus === "Overcrowded"
                          ? "bg-rose-500"
                          : displayOccupancyStatus === "Near Capacity"
                          ? "bg-amber-500"
                          : "bg-emerald-500"
                      }`}
                      style={{ width: `${Math.min(100, displayOccupancyPct)}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                    <span>Capacity: {displayCapacity} seats</span>
                    <span>Status: {displayOccupancyStatus}</span>
                    <span>AI Status: {visionStatus === "active" ? "Connected" : visionStatus}</span>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between text-xs text-slate-300 mb-1.5">
                    <span className="font-semibold text-[11px]">Simulate Student Headcount Change:</span>
                    <span className="font-mono font-bold text-indigo-400 text-xs">
                      {selectedRoom.currentOccupancy} Heads ({displayOccupancyPct}%)
                    </span>
                  </div>
                  <input
                    id="occupancy-slider"
                    type="range"
                    min="0"
                    max={selectedRoom.capacity + 25}
                    value={selectedRoom.currentOccupancy}
                    onChange={(e) => handleOccupancySlider(parseInt(e.target.value))}
                    className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-700 accent-indigo-500"
                  />
                  <div className="mt-1 flex justify-between text-[9px] text-slate-500 font-mono">
                    <span>0 (Empty)</span>
                    <span>{selectedRoom.capacity} (Full)</span>
                    <span>{selectedRoom.capacity + 25} (Overcrowded)</span>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* AI OCCUPANCY CALCULATION & VISION METRICS CARD (Required Display Elements) */}
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs">
            <div className="flex items-center justify-between mb-2.5">
              <div className="flex items-center gap-1.5">
                <Users className="h-4 w-4 text-indigo-900" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                  {feedMode === "live" && isCameraActive
                    ? "Live Camera Occupancy Telemetry"
                    : "Classroom Occupancy Telemetry"}
                </h3>
              </div>
              {feedMode === "live" && isCameraActive && (
                <span className="rounded bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-[9.5px] font-mono font-bold text-indigo-900">
                  Source: Gemini Vision
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
              {/* Students Detected */}
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
                <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block">
                  Students Detected
                </span>
                <span className="text-xl font-black text-slate-900 font-mono block mt-0.5">
                  {displayStudentCount}
                </span>
                <span className="text-[9px] text-slate-500">
                  {displayStudentCount === 1 ? "1 Visible Person" : `${displayStudentCount} Visible People`}
                </span>
              </div>

              {/* Room Capacity */}
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
                <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block">
                  Room Capacity
                </span>
                <span className="text-xl font-black text-slate-900 font-mono block mt-0.5">
                  {displayCapacity}
                </span>
                <span className="text-[9px] text-slate-500">Maximum Desks</span>
              </div>

              {/* Occupancy Fraction */}
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
                <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block">
                  Occupancy
                </span>
                <span className="text-xl font-black text-indigo-900 font-mono block mt-0.5">
                  {displayStudentCount}/{displayCapacity}
                </span>
                <span className="text-[9px] font-bold text-indigo-700">
                  {displayOccupancyPct}% Ratio
                </span>
              </div>

              {/* Status */}
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
                <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block">
                  Status
                </span>
                <span
                  className={`text-sm font-black block mt-1.5 ${
                    displayOccupancyStatus === "Empty"
                      ? "text-slate-600"
                      : displayOccupancyStatus === "Overcrowded"
                      ? "text-rose-600"
                      : displayOccupancyStatus === "Near Capacity"
                      ? "text-amber-600"
                      : "text-emerald-700"
                  }`}
                >
                  {displayOccupancyStatus}
                </span>
                <span className="text-[8.5px] text-slate-500">
                  {displayOccupancyStatus === "Empty"
                    ? "0% Occupancy"
                    : displayOccupancyStatus === "Overcrowded"
                    ? ">100% Limit"
                    : displayOccupancyStatus === "Near Capacity"
                    ? ">=85% Limit"
                    : "Standard Class"}
                </span>
              </div>
            </div>

            {/* AI Status & Confidence Details */}
            {feedMode === "live" && isCameraActive && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px] text-slate-600">
                <div className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                  <span>Last AI Analysis: <strong className="font-mono text-slate-900">{lastAnalysisTime || "Pending..."}</strong></span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold">AI Analysis Status:</span>
                  <span
                    className={`font-bold ${
                      visionStatus === "active"
                        ? "text-emerald-700"
                        : visionStatus === "analyzing"
                        ? "text-indigo-700"
                        : visionStatus === "unavailable"
                        ? "text-rose-600"
                        : "text-slate-600"
                    }`}
                  >
                    {visionStatus === "active"
                      ? "Active (Gemini Vision)"
                      : visionStatus === "analyzing"
                      ? "Analyzing Frame..."
                      : visionStatus === "unavailable"
                      ? "AI Vision unavailable"
                      : "Idle"}
                  </span>
                </div>
                {visionResult?.confidence && (
                  <div className="flex items-center gap-1 text-indigo-900 font-semibold font-mono">
                    <span>Confidence: {Math.round(visionResult.confidence * 100)}%</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right: Real-time Conditions & Appliance Controls (5 cols) */}
        <div className="space-y-4 lg:col-span-5">
          {/* Key Environmental Metrics */}
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-2.5">
              Sensory Telemetry Readings
            </h3>

            <div className="grid grid-cols-2 gap-2">
              {/* Temperature */}
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-[11px] font-medium">Ambient Temp</span>
                  <Thermometer className="h-3.5 w-3.5 text-orange-500" />
                </div>
                <div className="mt-1 flex items-baseline gap-1">
                  <span className="text-xl font-black text-slate-900 font-mono">
                    {selectedRoom.temperature}°
                  </span>
                  <span className="text-[10px] font-semibold text-slate-500">Celsius</span>
                </div>
                <span className="text-[9px] font-medium text-slate-500">
                  {selectedRoom.temperature > 28 ? "High (Uncomfortable)" : "Normal (20-24°)"}
                </span>
              </div>

              {/* Noise Level */}
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-[11px] font-medium">Noise Level</span>
                  <Volume2 className="h-3.5 w-3.5 text-indigo-500" />
                </div>
                <div className="mt-1 flex items-baseline gap-1">
                  <span className="text-xl font-black text-slate-900 font-mono">
                    {selectedRoom.noiseLevelDb}
                  </span>
                  <span className="text-[10px] font-semibold text-slate-500">dB</span>
                </div>
                <span className="text-[9px] font-medium text-slate-500">
                  {selectedRoom.noiseLevelDb > 65 ? "High Noise" : "Normal Noise"}
                </span>
              </div>

              {/* Wi-Fi Health */}
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-[11px] font-medium">Wi-Fi Quality</span>
                  <Wifi className="h-3.5 w-3.5 text-blue-500" />
                </div>
                <div className="mt-1 text-base font-bold text-slate-900">
                  {selectedRoom.wifiStatus}
                </div>
                <span className="text-[9px] font-medium text-slate-500 font-mono">
                  AP: BlockA-FL2-04
                </span>
              </div>

              {/* Energy Draw */}
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-[11px] font-medium">Est. Power Draw</span>
                  <Zap className="h-3.5 w-3.5 text-amber-500" />
                </div>
                <div className="mt-1 flex items-baseline gap-1">
                  <span className="text-xl font-black text-slate-900 font-mono">
                    {(selectedRoom.lightsOn ? 400 : 0) +
                      (selectedRoom.fanAcOn ? 1200 : 0) +
                      (selectedRoom.projectorOn ? 350 : 0)}
                  </span>
                  <span className="text-[10px] font-semibold text-slate-500">Watts</span>
                </div>
                <span className="text-[9px] font-medium text-amber-700">
                  {effectiveEnergyWastageRisk ? `Waste Risk Active` : "Balanced"}
                </span>
              </div>
            </div>
          </div>

          {/* Interactive Appliance Power Switches */}
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs">
            <div className="flex items-center justify-between mb-2">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                  Classroom Appliance Controls
                </h3>
                <p className="text-[10px] text-slate-500">
                  Toggle switches to test live energy wastage AI reactions
                </p>
              </div>
            </div>

            <div className="space-y-2">
              {/* Lights Toggle */}
              <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
                <div className="flex items-center gap-2">
                  <div
                    className={`flex h-6 w-6 items-center justify-center rounded ${
                      selectedRoom.lightsOn ? "bg-amber-100 text-amber-700" : "bg-slate-200 text-slate-400"
                    }`}
                  >
                    <Zap className="h-3.5 w-3.5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900">LED Lighting</div>
                    <div className="text-[9px] text-slate-500">400W active draw</div>
                  </div>
                </div>

                <button
                  id="toggle-lights-btn"
                  onClick={() => handleToggleAppliance("lightsOn", selectedRoom.lightsOn)}
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    selectedRoom.lightsOn ? "bg-indigo-900" : "bg-slate-300"
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      selectedRoom.lightsOn ? "translate-x-4" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              {/* Fan/AC Toggle */}
              <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
                <div className="flex items-center gap-2">
                  <div
                    className={`flex h-6 w-6 items-center justify-center rounded ${
                      selectedRoom.fanAcOn ? "bg-blue-100 text-blue-700" : "bg-slate-200 text-slate-400"
                    }`}
                  >
                    <Power className="h-3.5 w-3.5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900">Ceiling Fans & AC</div>
                    <div className="text-[9px] text-slate-500">1200W active draw</div>
                  </div>
                </div>

                <button
                  id="toggle-fans-ac-btn"
                  onClick={() => handleToggleAppliance("fanAcOn", selectedRoom.fanAcOn)}
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    selectedRoom.fanAcOn ? "bg-indigo-900" : "bg-slate-300"
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      selectedRoom.fanAcOn ? "translate-x-4" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              {/* Projector Toggle */}
              <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
                <div className="flex items-center gap-2">
                  <div
                    className={`flex h-6 w-6 items-center justify-center rounded ${
                      selectedRoom.projectorOn ? "bg-indigo-100 text-indigo-700" : "bg-slate-200 text-slate-400"
                    }`}
                  >
                    <Video className="h-3.5 w-3.5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900">AV Projector</div>
                    <div className="text-[9px] text-slate-500">350W active draw</div>
                  </div>
                </div>

                <button
                  id="toggle-projector-btn"
                  onClick={() => handleToggleAppliance("projectorOn", selectedRoom.projectorOn)}
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    selectedRoom.projectorOn ? "bg-indigo-900" : "bg-slate-300"
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      selectedRoom.projectorOn ? "translate-x-4" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
