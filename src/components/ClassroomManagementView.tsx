import React, { useState } from "react";
import { Classroom, NavigationTab } from "../types";
import {
  Building2,
  Plus,
  Edit2,
  Trash2,
  Activity,
  Zap,
  Sparkles,
  Users,
  Thermometer,
  Wind,
  Lightbulb,
  Tv,
  Wifi,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  Flame,
  ShieldCheck,
  RotateCcw,
  Sliders,
  SlidersHorizontal,
  X,
  ArrowRight,
  Eye,
  Info,
} from "lucide-react";
import {
  createClassroom,
  updateClassroom,
  deleteClassroom,
  setClassroomScenario,
} from "../services/api";

interface ClassroomManagementViewProps {
  classrooms: Classroom[];
  onRefresh: () => void;
  setActiveTab: (tab: NavigationTab) => void;
  onSelectRoomForMonitor?: (roomNumber: string) => void;
}

interface ClassroomFormData {
  roomNumber: string;
  name: string;
  building: string;
  floor: string;
  capacity: number;
  currentOccupancy: number;
  temperature: number;
  fanOn: boolean;
  lightOn: boolean;
  acOn: boolean;
  fanAcOn?: boolean;
  lightsOn?: boolean;
  projectorOn: boolean;
  wifiStatus: "Strong" | "Moderate" | "Weak" | "Down";
  noiseLevelDb: number;
  currentSubject?: string;
  facultyName?: string;
}

const DEFAULT_FORM_DATA: ClassroomFormData = {
  roomNumber: "",
  name: "",
  building: "Academic Block",
  floor: "2",
  capacity: 60,
  currentOccupancy: 35,
  temperature: 24,
  fanOn: true,
  lightOn: true,
  acOn: true,
  fanAcOn: true,
  lightsOn: true,
  projectorOn: false,
  wifiStatus: "Strong",
  noiseLevelDb: 42,
  currentSubject: "",
  facultyName: "",
};

export const ClassroomManagementView: React.FC<ClassroomManagementViewProps> = ({
  classrooms,
  onRefresh,
  setActiveTab,
  onSelectRoomForMonitor,
}) => {
  // Modal & Edit state
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingRoomId, setEditingRoomId] = useState<string | null>(null);
  const [formData, setFormData] = useState<ClassroomFormData>(DEFAULT_FORM_DATA);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Delete modal state
  const [deleteCandidate, setDeleteCandidate] = useState<Classroom | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [buildingFilter, setBuildingFilter] = useState<string>("all");
  const [conditionFilter, setConditionFilter] = useState<string>("all");

  // Notification Banner
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);

  // Real-Time Demo Telemetry Sliders per room
  const [telemetryRoomId, setTelemetryRoomId] = useState<string | null>(null);

  // Derive unique buildings
  const buildings = Array.from(new Set(classrooms.map((c) => c.building))).filter(Boolean);

  // Calculate high-level summary KPIs
  const totalRooms = classrooms.length;
  const totalCapacity = classrooms.reduce((acc, c) => acc + c.capacity, 0);
  const totalOccupancy = classrooms.reduce((acc, c) => acc + c.currentOccupancy, 0);
  const overallOccupancyPct =
    totalCapacity > 0 ? Math.round((totalOccupancy / totalCapacity) * 100) : 0;
  const activeEnergyRisks = classrooms.filter((c) => c.energyWastageRisk).length;
  const overcrowdedRooms = classrooms.filter((c) => c.currentOccupancy > c.capacity).length;

  // Filtered classrooms
  const filteredClassrooms = classrooms.filter((c) => {
    const matchesSearch =
      c.roomNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.building.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesBuilding = buildingFilter === "all" || c.building === buildingFilter;

    const matchesCondition =
      conditionFilter === "all" ||
      (conditionFilter === "energy_waste" && c.energyWastageRisk) ||
      (conditionFilter === "overcrowded" && c.condition === "Overcrowded") ||
      (conditionFilter === "optimal" && c.condition === "Optimal") ||
      (conditionFilter === "empty" && c.currentOccupancy === 0);

    return matchesSearch && matchesBuilding && matchesCondition;
  });

  // Calculate live preview metrics for the form
  const formOccupancyPct =
    formData.capacity > 0 ? Math.round((formData.currentOccupancy / formData.capacity) * 100) : 0;
  const formIsEmpty = formData.currentOccupancy === 0;
  const formIsWasting =
    formIsEmpty && (formData.lightOn || formData.fanOn || formData.acOn || formData.projectorOn);
  const formIsOvercrowded = formData.currentOccupancy > formData.capacity;
  const formCondition = formIsWasting
    ? "Energy Wastage"
    : formIsOvercrowded
    ? "Overcrowded"
    : formIsEmpty
    ? "Empty & Safe"
    : formData.temperature > 30
    ? "High Heat / Uncomfortable"
    : "Optimal";

  const formOccupancyStatus = formIsEmpty
    ? "Empty"
    : formIsOvercrowded
    ? "Overcrowded"
    : formData.currentOccupancy > formData.capacity * 0.85
    ? "Near Capacity"
    : "Normal";

  const formEstimatedWatts = formIsWasting
    ? (formData.lightOn ? 400 : 0) +
      (formData.fanOn ? 350 : 0) +
      (formData.acOn ? 1200 : 0) +
      (formData.projectorOn ? 350 : 0)
    : 0;

  // Handlers for Add / Edit
  const handleOpenAddModal = () => {
    setEditingRoomId(null);
    setFormData({
      roomNumber: "",
      name: "",
      building: "Academic Block A",
      floor: "2",
      capacity: 60,
      currentOccupancy: 20,
      temperature: 24,
      fanOn: true,
      lightOn: true,
      acOn: true,
      fanAcOn: true,
      lightsOn: true,
      projectorOn: false,
      wifiStatus: "Strong",
      noiseLevelDb: 42,
      currentSubject: "",
      facultyName: "",
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (room: Classroom) => {
    setEditingRoomId(room.id);
    const roomFan = room.fanOn !== undefined ? room.fanOn : room.fanAcOn;
    const roomAc = room.acOn !== undefined ? room.acOn : room.fanAcOn;
    setFormData({
      roomNumber: room.roomNumber,
      name: room.name,
      building: room.building,
      floor: room.floor,
      capacity: room.capacity,
      currentOccupancy: room.currentOccupancy,
      temperature: room.temperature,
      fanOn: roomFan,
      lightOn: room.lightsOn,
      acOn: roomAc,
      fanAcOn: room.fanAcOn,
      lightsOn: room.lightsOn,
      projectorOn: room.projectorOn,
      wifiStatus: room.wifiStatus,
      noiseLevelDb: room.noiseLevelDb,
      currentSubject: room.currentSubject || "",
      facultyName: room.facultyName || "",
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.roomNumber.trim()) {
      setFormError("Room number is required");
      return;
    }
    if (formData.capacity <= 0) {
      setFormError("Capacity must be greater than 0");
      return;
    }

    setIsSubmitting(true);
    setFormError(null);

    try {
      if (editingRoomId) {
        // Edit existing room
        await updateClassroom(editingRoomId, {
          roomNumber: formData.roomNumber.trim(),
          name: formData.name.trim() || `Classroom ${formData.roomNumber.trim()}`,
          building: formData.building.trim(),
          floor: formData.floor.trim(),
          capacity: Number(formData.capacity),
          currentOccupancy: Number(formData.currentOccupancy),
          temperature: Number(formData.temperature),
          fanOn: formData.fanOn,
          acOn: formData.acOn,
          fanAcOn: formData.fanOn || formData.acOn,
          lightsOn: formData.lightOn,
          projectorOn: formData.projectorOn,
          wifiStatus: formData.wifiStatus,
          noiseLevelDb: Number(formData.noiseLevelDb),
          currentSubject: formData.currentSubject?.trim() || undefined,
          facultyName: formData.facultyName?.trim() || undefined,
        });
        setBannerMessage(`Classroom ${formData.roomNumber} updated successfully!`);
      } else {
        // Create new room
        await createClassroom({
          roomNumber: formData.roomNumber.trim(),
          name: formData.name.trim() || `Classroom ${formData.roomNumber.trim()}`,
          building: formData.building.trim(),
          floor: formData.floor.trim(),
          capacity: Number(formData.capacity),
          currentOccupancy: Number(formData.currentOccupancy),
          temperature: Number(formData.temperature),
          fanOn: formData.fanOn,
          acOn: formData.acOn,
          fanAcOn: formData.fanOn || formData.acOn,
          lightsOn: formData.lightOn,
          projectorOn: formData.projectorOn,
          wifiStatus: formData.wifiStatus,
          noiseLevelDb: Number(formData.noiseLevelDb),
          currentSubject: formData.currentSubject?.trim() || undefined,
          facultyName: formData.facultyName?.trim() || undefined,
        });
        setBannerMessage(`Classroom ${formData.roomNumber} added and initialized on campus IoT network!`);
      }

      setIsModalOpen(false);
      onRefresh();

      setTimeout(() => {
        setBannerMessage(null);
      }, 4000);
    } catch (err: any) {
      setFormError(err.message || "Failed to save classroom");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete Handler
  const handleDeleteConfirm = async () => {
    if (!deleteCandidate) return;
    setIsDeleting(true);
    try {
      await deleteClassroom(deleteCandidate.id);
      setBannerMessage(`Classroom ${deleteCandidate.roomNumber} removed from campus registry.`);
      setDeleteCandidate(null);
      onRefresh();
      setTimeout(() => {
        setBannerMessage(null);
      }, 4000);
    } catch (err: any) {
      alert("Failed to delete classroom: " + err.message);
    } finally {
      setIsDeleting(false);
    }
  };

  // Quick Live Telemetry Tweak Handlers
  const handleQuickOccupancyChange = async (room: Classroom, newCount: number) => {
    try {
      await updateClassroom(room.id, { currentOccupancy: newCount });
      onRefresh();
    } catch (err) {
      console.error("Failed to update telemetry:", err);
    }
  };

  const handleQuickTempChange = async (room: Classroom, newTemp: number) => {
    try {
      await updateClassroom(room.id, { temperature: newTemp });
      onRefresh();
    } catch (err) {
      console.error("Failed to update temperature:", err);
    }
  };

  const handleQuickToggleAppliance = async (
    room: Classroom,
    key: "lightsOn" | "fanOn" | "acOn" | "fanAcOn" | "projectorOn"
  ) => {
    try {
      let updatePayload: Partial<Classroom> = {};
      if (key === "fanOn") {
        const currentFan = room.fanOn !== undefined ? room.fanOn : room.fanAcOn;
        updatePayload = { fanOn: !currentFan, fanAcOn: !currentFan || (room.acOn ?? room.fanAcOn) };
      } else if (key === "acOn") {
        const currentAc = room.acOn !== undefined ? room.acOn : room.fanAcOn;
        updatePayload = { acOn: !currentAc, fanAcOn: !currentAc || (room.fanOn ?? room.fanAcOn) };
      } else {
        updatePayload = { [key]: !room[key] };
      }
      await updateClassroom(room.id, updatePayload);
      onRefresh();
    } catch (err) {
      console.error("Failed to toggle appliance:", err);
    }
  };

  const handleApplyPresetScenario = async (
    room: Classroom,
    scenario: "empty_energy_waste" | "normal_occupancy" | "overcrowded" | "high_heat"
  ) => {
    try {
      await setClassroomScenario(room.id, scenario);
      onRefresh();
    } catch (err) {
      console.error("Failed to apply preset scenario:", err);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded bg-indigo-900 text-white">
              <Building2 className="h-3.5 w-3.5" />
            </div>
            <h1 className="text-base font-extrabold tracking-tight text-slate-900">
              Campus Classroom & Hall Management
            </h1>
            <span className="rounded bg-indigo-100 px-2 py-0.2 text-[10px] font-black text-indigo-900 border border-indigo-200">
              Admin Authority
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Dynamically register, configure, and calibrate real-time environmental sensors and occupancy thresholds for college halls.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab("monitor")}
            className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <Activity className="h-3.5 w-3.5 text-indigo-900" />
            <span>Classroom Monitor</span>
          </button>

          <button
            id="add-classroom-btn"
            onClick={handleOpenAddModal}
            className="flex items-center gap-1.5 rounded-lg bg-indigo-900 px-3 py-1.5 text-xs font-bold text-white shadow-2xs transition-colors hover:bg-indigo-950"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Classroom</span>
          </button>
        </div>
      </div>

      {/* Success Notification Banner */}
      {bannerMessage && (
        <div className="flex items-center justify-between rounded-lg border border-emerald-300 bg-emerald-50 p-3 text-xs font-bold text-emerald-900 shadow-2xs animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <span>{bannerMessage}</span>
          </div>
          <button onClick={() => setBannerMessage(null)} className="text-emerald-700 hover:text-emerald-950">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-2xs">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Registered</div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="font-mono text-xl font-black text-slate-900">{totalRooms} Halls</span>
            <Building2 className="h-4 w-4 text-indigo-900" />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-2xs">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Campus Capacity</div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="font-mono text-xl font-black text-slate-900">{totalCapacity} Seats</span>
            <Users className="h-4 w-4 text-slate-500" />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-2xs">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Avg Utilization</div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="font-mono text-xl font-black text-slate-900">{overallOccupancyPct}%</span>
            <span className="font-mono text-[10px] text-slate-500">{totalOccupancy} Active</span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-2xs">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Energy Wastage</div>
          <div className="mt-1 flex items-baseline justify-between">
            <span
              className={`font-mono text-xl font-black ${
                activeEnergyRisks > 0 ? "text-amber-600" : "text-emerald-700"
              }`}
            >
              {activeEnergyRisks} Risks
            </span>
            <Zap className={`h-4 w-4 ${activeEnergyRisks > 0 ? "text-amber-500" : "text-slate-400"}`} />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-2xs col-span-2 sm:col-span-1">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Overcrowded</div>
          <div className="mt-1 flex items-baseline justify-between">
            <span
              className={`font-mono text-xl font-black ${
                overcrowdedRooms > 0 ? "text-rose-600" : "text-slate-700"
              }`}
            >
              {overcrowdedRooms} Rooms
            </span>
            <Flame className={`h-4 w-4 ${overcrowdedRooms > 0 ? "text-rose-500" : "text-slate-400"}`} />
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-2.5 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search by room number, name, or building..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-900 outline-none focus:border-indigo-900 focus:bg-white"
          />
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2">
          {/* Building Filter */}
          <select
            value={buildingFilter}
            onChange={(e) => setBuildingFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs font-semibold text-slate-700 outline-none focus:border-indigo-900"
          >
            <option value="all">All Buildings ({classrooms.length})</option>
            {buildings.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>

          {/* Condition Filter */}
          <select
            value={conditionFilter}
            onChange={(e) => setConditionFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs font-semibold text-slate-700 outline-none focus:border-indigo-900"
          >
            <option value="all">All Conditions</option>
            <option value="energy_waste">Energy Wastage Risk</option>
            <option value="overcrowded">Overcrowded</option>
            <option value="optimal">Optimal Condition</option>
            <option value="empty">Empty / Standby</option>
          </select>
        </div>
      </div>

      {/* Classrooms Grid */}
      {filteredClassrooms.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center shadow-2xs">
          <Building2 className="mx-auto h-8 w-8 text-slate-400 mb-2" />
          <h3 className="text-sm font-bold text-slate-800">No Classrooms Match Your Query</h3>
          <p className="text-xs text-slate-500 mt-1">
            Try adjusting your search criteria or register a new classroom.
          </p>
          <button
            onClick={handleOpenAddModal}
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-indigo-900 px-3 py-1.5 text-xs font-bold text-white shadow-2xs hover:bg-indigo-950"
          >
            <Plus className="h-3 w-3" />
            <span>Add New Classroom</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-2">
          {filteredClassrooms.map((room) => {
            const occPct = Math.round((room.currentOccupancy / room.capacity) * 100);
            const isTelemetryOpen = telemetryRoomId === room.id;

            return (
              <div
                key={room.id}
                className={`rounded-xl border bg-white p-3.5 shadow-2xs transition-all ${
                  room.energyWastageRisk
                    ? "border-amber-300 bg-amber-50/20"
                    : room.condition === "Overcrowded"
                    ? "border-rose-300 bg-rose-50/20"
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                {/* Card Top: Room Identifiers & Status Badges */}
                <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2.5">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-black text-white bg-indigo-900 px-2 py-0.2 rounded">
                        Room {room.roomNumber}
                      </span>
                      <h3 className="truncate text-xs font-bold text-slate-900" title={room.name}>
                        {room.name}
                      </h3>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {room.building} • {room.floor}
                    </p>
                  </div>

                  {/* Condition Badges */}
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    {room.energyWastageRisk && (
                      <span className="flex items-center gap-1 rounded bg-amber-100 border border-amber-300 px-1.5 py-0.2 text-[9px] font-black text-amber-900 animate-pulse">
                        <Zap className="h-2.5 w-2.5 text-amber-600" />
                        Energy Waste ({room.estimatedWastageWatts}W)
                      </span>
                    )}

                    {room.condition === "Overcrowded" && (
                      <span className="flex items-center gap-1 rounded bg-rose-100 border border-rose-300 px-1.5 py-0.2 text-[9px] font-black text-rose-800">
                        <Flame className="h-2.5 w-2.5 text-rose-600" />
                        Overcrowded ({occPct}%)
                      </span>
                    )}

                    {room.condition === "Optimal" && (
                      <span className="flex items-center gap-1 rounded bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 text-[9px] font-bold text-emerald-800">
                        <CheckCircle2 className="h-2.5 w-2.5 text-emerald-600" />
                        Optimal Condition
                      </span>
                    )}

                    {room.condition === "Empty & Safe" && (
                      <span className="rounded bg-slate-100 border border-slate-200 px-1.5 py-0.2 text-[9px] font-bold text-slate-600">
                        Empty / Standby
                      </span>
                    )}

                    {room.condition === "High Heat / Uncomfortable" && (
                      <span className="rounded bg-orange-100 border border-orange-300 px-1.5 py-0.2 text-[9px] font-black text-orange-900">
                        High Temp ({room.temperature}°C)
                      </span>
                    )}
                  </div>
                </div>

                {/* Occupancy Progress Bar */}
                <div className="mt-2.5 space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-slate-600 flex items-center gap-1">
                      <Users className="h-3 w-3 text-slate-400" />
                      Occupancy:
                    </span>
                    <span className="font-mono font-bold text-slate-900">
                      {room.currentOccupancy} / {room.capacity} seats ({occPct}%)
                    </span>
                  </div>

                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full transition-all duration-300 ${
                        occPct > 100
                          ? "bg-rose-500"
                          : occPct > 85
                          ? "bg-amber-500"
                          : occPct === 0
                          ? "bg-slate-300"
                          : "bg-indigo-900"
                      }`}
                      style={{ width: `${Math.min(occPct, 100)}%` }}
                    />
                  </div>
                </div>

                {/* Sensor Telemetry Strip */}
                <div className="mt-3 grid grid-cols-5 gap-1 rounded-lg border border-slate-100 bg-slate-50/70 p-2 text-center text-[10px]">
                  {/* Temp */}
                  <div className="flex flex-col items-center">
                    <span className="text-slate-400 text-[8.5px]">Temp</span>
                    <span
                      className={`font-mono font-bold flex items-center gap-0.5 mt-0.5 ${
                        room.temperature > 30 ? "text-rose-600" : "text-slate-800"
                      }`}
                    >
                      <Thermometer className="h-2.5 w-2.5" />
                      {room.temperature}°C
                    </span>
                  </div>

                  {/* Fan */}
                  <div className="flex flex-col items-center">
                    <span className="text-slate-400 text-[8.5px]">Fan</span>
                    <button
                      type="button"
                      onClick={() => handleQuickToggleAppliance(room, "fanOn")}
                      className={`mt-0.5 inline-flex items-center gap-0.5 rounded px-1.5 py-0.2 font-mono font-bold transition-all ${
                        (room.fanOn ?? room.fanAcOn)
                          ? "bg-emerald-100 text-emerald-900 hover:bg-emerald-200"
                          : "bg-slate-200 text-slate-600 hover:bg-slate-300"
                      }`}
                      title="Click to toggle Fan status"
                    >
                      <Wind className={`h-2.5 w-2.5 ${(room.fanOn ?? room.fanAcOn) ? "animate-spin" : ""}`} />
                      {(room.fanOn ?? room.fanAcOn) ? "ON" : "OFF"}
                    </button>
                  </div>

                  {/* AC */}
                  <div className="flex flex-col items-center">
                    <span className="text-slate-400 text-[8.5px]">AC</span>
                    <button
                      type="button"
                      onClick={() => handleQuickToggleAppliance(room, "acOn")}
                      className={`mt-0.5 inline-flex items-center gap-0.5 rounded px-1.5 py-0.2 font-mono font-bold transition-all ${
                        (room.acOn ?? room.fanAcOn)
                          ? "bg-sky-100 text-sky-900 hover:bg-sky-200"
                          : "bg-slate-200 text-slate-600 hover:bg-slate-300"
                      }`}
                      title="Click to toggle AC status"
                    >
                      {(room.acOn ?? room.fanAcOn) ? "ON" : "OFF"}
                    </button>
                  </div>

                  {/* Lights */}
                  <div className="flex flex-col items-center">
                    <span className="text-slate-400 text-[8.5px]">Lights</span>
                    <button
                      type="button"
                      onClick={() => handleQuickToggleAppliance(room, "lightsOn")}
                      className={`mt-0.5 inline-flex items-center gap-0.5 rounded px-1.5 py-0.2 font-mono font-bold transition-all ${
                        room.lightsOn
                          ? "bg-amber-100 text-amber-900 hover:bg-amber-200"
                          : "bg-slate-200 text-slate-600 hover:bg-slate-300"
                      }`}
                      title="Click to toggle Light status"
                    >
                      <Lightbulb className="h-2.5 w-2.5" />
                      {room.lightsOn ? "ON" : "OFF"}
                    </button>
                  </div>

                  {/* Wi-Fi */}
                  <div className="flex flex-col items-center">
                    <span className="text-slate-400 text-[8.5px]">Wi-Fi</span>
                    <span className="font-mono font-bold text-slate-800 flex items-center gap-0.5 mt-0.5">
                      <Wifi className="h-2.5 w-2.5 text-indigo-900" />
                      {room.wifiStatus}
                    </span>
                  </div>
                </div>

                {/* Detected Issue or Recommendation if present */}
                {room.detectedProblem && (
                  <div className="mt-2.5 rounded-md border border-amber-200 bg-amber-50 p-2 text-[10px] text-amber-900">
                    <div className="font-bold flex items-center gap-1">
                      <AlertTriangle className="h-3 w-3 text-amber-600 shrink-0" />
                      <span>{room.detectedProblem}</span>
                    </div>
                    {room.recommendation && (
                      <p className="mt-0.5 text-amber-800/90 text-[9px]">
                        👉 {room.recommendation}
                      </p>
                    )}
                  </div>
                )}

                {/* Collapsible Interactive Demo Telemetry Sandbox */}
                {isTelemetryOpen && (
                  <div className="mt-2.5 rounded-lg border border-indigo-200 bg-indigo-50/50 p-2.5 text-xs space-y-2 animate-in fade-in">
                    <div className="flex items-center justify-between text-[11px] font-bold text-indigo-950">
                      <span className="flex items-center gap-1">
                        <Sliders className="h-3 w-3 text-indigo-900" />
                        Demo Mode Telemetry Sandbox
                      </span>
                      <span className="text-[9px] font-mono text-indigo-700">Live Adjustment</span>
                    </div>

                    {/* Occupancy slider */}
                    <div>
                      <div className="flex justify-between text-[10px] text-slate-600 mb-0.5">
                        <span>Live Headcount:</span>
                        <span className="font-mono font-bold text-indigo-950">{room.currentOccupancy} students</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max={Math.floor(room.capacity * 1.5)}
                        value={room.currentOccupancy}
                        onChange={(e) => handleQuickOccupancyChange(room, parseInt(e.target.value))}
                        className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-indigo-900"
                      />
                    </div>

                    {/* Temperature slider */}
                    <div>
                      <div className="flex justify-between text-[10px] text-slate-600 mb-0.5">
                        <span>Ambient Room Temp:</span>
                        <span className="font-mono font-bold text-indigo-950">{room.temperature}°C</span>
                      </div>
                      <input
                        type="range"
                        min="16"
                        max="38"
                        value={room.temperature}
                        onChange={(e) => handleQuickTempChange(room, parseInt(e.target.value))}
                        className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-indigo-900"
                      />
                    </div>

                    {/* Preset simulation buttons */}
                    <div className="pt-1">
                      <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                        One-Click Scenario Presets:
                      </span>
                      <div className="flex flex-wrap gap-1">
                        <button
                          type="button"
                          onClick={() => handleApplyPresetScenario(room, "empty_energy_waste")}
                          className="rounded border border-amber-300 bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold text-amber-900 hover:bg-amber-200"
                        >
                          ⚡ Empty & Energy Waste
                        </button>
                        <button
                          type="button"
                          onClick={() => handleApplyPresetScenario(room, "normal_occupancy")}
                          className="rounded border border-emerald-300 bg-emerald-100 px-1.5 py-0.5 text-[9px] font-bold text-emerald-900 hover:bg-emerald-200"
                        >
                          ✨ Optimal Class
                        </button>
                        <button
                          type="button"
                          onClick={() => handleApplyPresetScenario(room, "overcrowded")}
                          className="rounded border border-rose-300 bg-rose-100 px-1.5 py-0.5 text-[9px] font-bold text-rose-900 hover:bg-rose-200"
                        >
                          👥 Overcrowding Fault
                        </button>
                        <button
                          type="button"
                          onClick={() => handleApplyPresetScenario(room, "high_heat")}
                          className="rounded border border-orange-300 bg-orange-100 px-1.5 py-0.5 text-[9px] font-bold text-orange-900 hover:bg-orange-200"
                        >
                          🔥 Fan Failure & Heat
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Card Action Controls Footer */}
                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setTelemetryRoomId(isTelemetryOpen ? null : room.id)}
                    className={`flex items-center gap-1 font-bold transition-colors ${
                      isTelemetryOpen ? "text-indigo-950" : "text-slate-600 hover:text-indigo-900"
                    }`}
                  >
                    <SlidersHorizontal className="h-3 w-3" />
                    <span>{isTelemetryOpen ? "Close Sandbox" : "Demo Telemetry"}</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    {/* View in Monitor */}
                    <button
                      type="button"
                      onClick={() => {
                        if (onSelectRoomForMonitor) {
                          onSelectRoomForMonitor(room.roomNumber);
                        } else {
                          setActiveTab("monitor");
                        }
                      }}
                      className="flex items-center gap-1 rounded px-2 py-1 text-slate-600 hover:bg-slate-100 hover:text-indigo-900 font-semibold"
                      title="Inspect in Classroom Monitor"
                    >
                      <Eye className="h-3 w-3" />
                      <span>Monitor</span>
                    </button>

                    {/* Edit */}
                    <button
                      type="button"
                      onClick={() => handleOpenEditModal(room)}
                      className="flex items-center gap-1 rounded px-2 py-1 text-slate-600 hover:bg-slate-100 hover:text-indigo-900 font-semibold"
                      title="Edit Classroom Details"
                    >
                      <Edit2 className="h-3 w-3" />
                      <span>Edit</span>
                    </button>

                    {/* Delete */}
                    <button
                      type="button"
                      onClick={() => setDeleteCandidate(room)}
                      className="flex items-center gap-1 rounded px-2 py-1 text-rose-600 hover:bg-rose-50 hover:text-rose-700 font-semibold"
                      title="Delete Classroom"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ========================================================================= */}
      {/* ADD / EDIT CLASSROOM MODAL */}
      {/* ========================================================================= */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 backdrop-blur-xs">
          <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-xl border border-slate-200 bg-white p-4 shadow-xl space-y-3.5">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded bg-indigo-900 text-white">
                  <Building2 className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">
                    {editingRoomId ? "Edit Classroom Details & Sensors" : "Register New Classroom"}
                  </h3>
                  <p className="text-[10px] text-slate-500 font-mono">
                    ClassPulse IoT Sensor Node Provisioning
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {formError && (
              <div className="rounded-lg border border-rose-300 bg-rose-50 p-2.5 text-xs font-bold text-rose-900">
                {formError}
              </div>
            )}

            {/* Form Body */}
            <form onSubmit={handleFormSubmit} className="space-y-3.5 text-xs">
              {/* Quick Fill Sample Data Chips for Testing */}
              {!editingRoomId && (
                <div className="rounded-lg border border-indigo-100 bg-indigo-50/60 p-2.5">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-950 flex items-center gap-1">
                      <Sparkles className="h-3 w-3 text-indigo-700" />
                      Quick Example Templates:
                    </span>
                    <span className="text-[9px] text-indigo-700 font-medium">Click to fill</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setFormData({
                          roomNumber: "205",
                          name: "Classroom 205",
                          building: "Academic Block",
                          floor: "2",
                          capacity: 60,
                          currentOccupancy: 35,
                          temperature: 24,
                          fanOn: true,
                          lightOn: true,
                          acOn: false,
                          fanAcOn: true,
                          lightsOn: true,
                          projectorOn: false,
                          wifiStatus: "Strong",
                          noiseLevelDb: 40,
                        })
                      }
                      className="rounded border border-indigo-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-indigo-950 hover:bg-indigo-100 hover:border-indigo-300 transition-colors"
                    >
                      ✨ Room 205 (Academic Block, Fl 2, 35/60)
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setFormData({
                          roomNumber: "206",
                          name: "Lecture Hall 206",
                          building: "Academic Block A",
                          floor: "2",
                          capacity: 60,
                          currentOccupancy: 35,
                          temperature: 23,
                          fanOn: true,
                          lightOn: true,
                          acOn: true,
                          fanAcOn: true,
                          lightsOn: true,
                          projectorOn: true,
                          wifiStatus: "Strong",
                          noiseLevelDb: 52,
                        })
                      }
                      className="rounded border border-indigo-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-indigo-950 hover:bg-indigo-100 hover:border-indigo-300 transition-colors"
                    >
                      ✨ Room 206 (Academic Block A, Fl 2, 35/60)
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setFormData({
                          roomNumber: "207",
                          name: "Classroom 207",
                          building: "Academic Block",
                          floor: "2",
                          capacity: 50,
                          currentOccupancy: 0,
                          temperature: 22,
                          fanOn: false,
                          lightOn: false,
                          acOn: false,
                          fanAcOn: false,
                          lightsOn: false,
                          projectorOn: false,
                          wifiStatus: "Strong",
                          noiseLevelDb: 25,
                        })
                      }
                      className="rounded border border-indigo-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-indigo-950 hover:bg-indigo-100 hover:border-indigo-300 transition-colors"
                    >
                      ✨ Room 207 (Academic Block, Fl 2, Empty)
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setFormData({
                          roomNumber: "Lab 401",
                          name: "AI & Embedded Robotics Lab",
                          building: "Computing Center",
                          floor: "4",
                          capacity: 45,
                          currentOccupancy: 40,
                          temperature: 22,
                          fanOn: true,
                          lightOn: true,
                          acOn: true,
                          fanAcOn: true,
                          lightsOn: true,
                          projectorOn: true,
                          wifiStatus: "Strong",
                          noiseLevelDb: 48,
                        })
                      }
                      className="rounded border border-indigo-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-indigo-950 hover:bg-indigo-100 hover:border-indigo-300 transition-colors"
                    >
                      ✨ Lab 401 (Computing Center, Fl 4, 40/45)
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setFormData({
                          roomNumber: "Seminar Hall 1",
                          name: "Main Auditorium Seminar Hall 1",
                          building: "Main Academic Complex",
                          floor: "1",
                          capacity: 120,
                          currentOccupancy: 85,
                          temperature: 21,
                          fanOn: true,
                          lightOn: true,
                          acOn: true,
                          fanAcOn: true,
                          lightsOn: true,
                          projectorOn: true,
                          wifiStatus: "Strong",
                          noiseLevelDb: 58,
                        })
                      }
                      className="rounded border border-indigo-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-indigo-950 hover:bg-indigo-100 hover:border-indigo-300 transition-colors"
                    >
                      ✨ Seminar Hall 1 (Complex, Fl 1, 85/120)
                    </button>
                  </div>
                </div>
              )}

              {/* Row 1: Room Number & Room Name */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Room / Classroom Name or Number <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 205, 206, Lab 401, Seminar Hall 1"
                    value={formData.roomNumber}
                    onChange={(e) => setFormData({ ...formData, roomNumber: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2 font-mono font-bold text-slate-900 outline-none focus:border-indigo-900 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Display Description / Subject (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Advanced AI Lab, Robotics Lecture"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2 font-semibold text-slate-900 outline-none focus:border-indigo-900 focus:bg-white"
                  />
                </div>
              </div>

              {/* Row 2: Building & Floor (Freeform input with datalist suggestions) */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Building <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    list="building-list-options"
                    placeholder="e.g. Academic Block, Computing Center"
                    value={formData.building}
                    onChange={(e) => setFormData({ ...formData, building: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2 font-semibold text-slate-900 outline-none focus:border-indigo-900 focus:bg-white"
                  />
                  <datalist id="building-list-options">
                    <option value="Academic Block" />
                    <option value="Academic Block A" />
                    <option value="Academic Block B" />
                    <option value="Computing Center" />
                    <option value="Science & Technology Wing" />
                    <option value="Main Auditorium Complex" />
                    <option value="Mechanical Sciences Block" />
                  </datalist>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Floor <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    list="floor-list-options"
                    placeholder="e.g. 2, 1st Floor, Ground Floor"
                    value={formData.floor}
                    onChange={(e) => setFormData({ ...formData, floor: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2 font-semibold text-slate-900 outline-none focus:border-indigo-900 focus:bg-white"
                  />
                  <datalist id="floor-list-options">
                    <option value="Ground Floor" />
                    <option value="1" />
                    <option value="2" />
                    <option value="3" />
                    <option value="4" />
                    <option value="1st Floor" />
                    <option value="2nd Floor" />
                    <option value="3rd Floor" />
                    <option value="4th Floor" />
                  </datalist>
                </div>
              </div>

              {/* Row 3: Max Capacity & Current Students */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Maximum Capacity <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="500"
                    required
                    placeholder="e.g. 60"
                    value={formData.capacity}
                    onChange={(e) => setFormData({ ...formData, capacity: parseInt(e.target.value) || 1 })}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2 font-mono font-bold text-slate-900 outline-none focus:border-indigo-900 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Current Students <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="500"
                    required
                    placeholder="e.g. 35"
                    value={formData.currentOccupancy}
                    onChange={(e) =>
                      setFormData({ ...formData, currentOccupancy: parseInt(e.target.value) || 0 })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2 font-mono font-bold text-slate-900 outline-none focus:border-indigo-900 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Temperature (°C)
                  </label>
                  <input
                    type="number"
                    min="10"
                    max="45"
                    value={formData.temperature}
                    onChange={(e) =>
                      setFormData({ ...formData, temperature: parseInt(e.target.value) || 24 })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2 font-mono font-bold text-slate-900 outline-none focus:border-indigo-900 focus:bg-white"
                  />
                </div>
              </div>

              {/* Row 4: Appliance Initial Statuses */}
              <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-2.5 space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-700 block">
                  Connected Appliance Sensors & Statuses:
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {/* Fan Status toggle */}
                  <div className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-2 text-[11px] font-bold">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1 text-slate-800">
                        <Wind className="h-3.5 w-3.5 text-indigo-900" />
                        Fan Status
                      </span>
                      <span
                        className={`font-mono text-[9px] px-1 py-0.2 rounded font-black ${
                          formData.fanOn
                            ? "bg-emerald-100 text-emerald-900 border border-emerald-300"
                            : "bg-slate-100 text-slate-500 border border-slate-200"
                        }`}
                      >
                        {formData.fanOn ? "ON" : "OFF"}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between">
                      <span className="text-[10px] text-slate-400 font-normal">Active State</span>
                      <input
                        type="checkbox"
                        checked={formData.fanOn}
                        onChange={(e) => setFormData({ ...formData, fanOn: e.target.checked })}
                        className="h-4 w-4 rounded accent-indigo-900 cursor-pointer"
                      />
                    </div>
                  </div>

                  {/* Light Status toggle */}
                  <div className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-2 text-[11px] font-bold">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1 text-slate-800">
                        <Lightbulb className="h-3.5 w-3.5 text-amber-500" />
                        Light Status
                      </span>
                      <span
                        className={`font-mono text-[9px] px-1 py-0.2 rounded font-black ${
                          formData.lightOn
                            ? "bg-amber-100 text-amber-900 border border-amber-300"
                            : "bg-slate-100 text-slate-500 border border-slate-200"
                        }`}
                      >
                        {formData.lightOn ? "ON" : "OFF"}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between">
                      <span className="text-[10px] text-slate-400 font-normal">Active State</span>
                      <input
                        type="checkbox"
                        checked={formData.lightOn}
                        onChange={(e) => setFormData({ ...formData, lightOn: e.target.checked })}
                        className="h-4 w-4 rounded accent-indigo-900 cursor-pointer"
                      />
                    </div>
                  </div>

                  {/* AC Status toggle */}
                  <div className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-2 text-[11px] font-bold">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1 text-slate-800">
                        <Thermometer className="h-3.5 w-3.5 text-sky-600" />
                        AC Status
                      </span>
                      <span
                        className={`font-mono text-[9px] px-1 py-0.2 rounded font-black ${
                          formData.acOn
                            ? "bg-sky-100 text-sky-900 border border-sky-300"
                            : "bg-slate-100 text-slate-500 border border-slate-200"
                        }`}
                      >
                        {formData.acOn ? "ON" : "OFF"}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between">
                      <span className="text-[10px] text-slate-400 font-normal">Active State</span>
                      <input
                        type="checkbox"
                        checked={formData.acOn}
                        onChange={(e) => setFormData({ ...formData, acOn: e.target.checked })}
                        className="h-4 w-4 rounded accent-indigo-900 cursor-pointer"
                      />
                    </div>
                  </div>

                  {/* Projector toggle */}
                  <div className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-2 text-[11px] font-bold">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1 text-slate-800">
                        <Tv className="h-3.5 w-3.5 text-blue-600" />
                        Projector
                      </span>
                      <span
                        className={`font-mono text-[9px] px-1 py-0.2 rounded font-black ${
                          formData.projectorOn
                            ? "bg-blue-100 text-blue-900 border border-blue-300"
                            : "bg-slate-100 text-slate-500 border border-slate-200"
                        }`}
                      >
                        {formData.projectorOn ? "ON" : "OFF"}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between">
                      <span className="text-[10px] text-slate-400 font-normal">Active State</span>
                      <input
                        type="checkbox"
                        checked={formData.projectorOn}
                        onChange={(e) => setFormData({ ...formData, projectorOn: e.target.checked })}
                        className="h-4 w-4 rounded accent-indigo-900 cursor-pointer"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Row 5: Wi-Fi status */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Wi-Fi Gateway Health
                </label>
                <select
                  value={formData.wifiStatus}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      wifiStatus: e.target.value as "Strong" | "Moderate" | "Weak" | "Down",
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2 font-semibold text-slate-900 outline-none focus:border-indigo-900"
                >
                  <option value="Strong">Strong (5 GHz Dual Band Online)</option>
                  <option value="Moderate">Moderate (Standard Signal)</option>
                  <option value="Weak">Weak (Low Signal / Packet Loss)</option>
                  <option value="Down">Down (AP Offline)</option>
                </select>
              </div>

              {/* LIVE COMPUTED STATUS PREVIEW */}
              <div className="rounded-lg border border-indigo-200 bg-indigo-50/70 p-2.5 space-y-1.5">
                <div className="flex items-center gap-1.5 font-bold text-indigo-950 text-[11px]">
                  <Zap className="h-3.5 w-3.5 text-indigo-900" />
                  <span>Real-Time Calculated Status Preview:</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[10px]">
                  <div className="rounded bg-white p-1.5 border border-indigo-100">
                    <span className="text-slate-400 block">Occupancy Pct</span>
                    <span className="font-mono font-bold text-slate-900">{formOccupancyPct}%</span>
                  </div>
                  <div className="rounded bg-white p-1.5 border border-indigo-100">
                    <span className="text-slate-400 block">Status</span>
                    <span className="font-bold text-indigo-950">{formOccupancyStatus}</span>
                  </div>
                  <div className="rounded bg-white p-1.5 border border-indigo-100">
                    <span className="text-slate-400 block">Condition</span>
                    <span
                      className={`font-bold ${
                        formCondition === "Energy Wastage"
                          ? "text-amber-600"
                          : formCondition === "Overcrowded"
                          ? "text-rose-600"
                          : "text-emerald-700"
                      }`}
                    >
                      {formCondition}
                    </span>
                  </div>
                  <div className="rounded bg-white p-1.5 border border-indigo-100">
                    <span className="text-slate-400 block">Energy Wastage</span>
                    <span
                      className={`font-mono font-bold ${
                        formIsWasting ? "text-amber-600" : "text-slate-500"
                      }`}
                    >
                      {formIsWasting ? `${formEstimatedWatts} W` : "None"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Modal Buttons */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex items-center gap-1.5 rounded-lg bg-indigo-900 px-4 py-1.5 text-xs font-bold text-white shadow-2xs hover:bg-indigo-950 disabled:opacity-50"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>
                    {isSubmitting
                      ? "Saving..."
                      : editingRoomId
                      ? "Save Changes"
                      : "Register Classroom"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* DELETE CONFIRMATION MODAL */}
      {/* ========================================================================= */}
      {deleteCandidate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-4 shadow-xl space-y-3">
            <div className="flex items-center gap-2 text-rose-600 font-bold text-sm">
              <Trash2 className="h-4 w-4" />
              <span>Confirm Classroom Deletion</span>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to delete <strong>Room {deleteCandidate.roomNumber} ({deleteCandidate.name})</strong>?
              This classroom will be removed from the Classroom Monitor, Admin Dashboard, and student complaint selector.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setDeleteCandidate(null)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                disabled={isDeleting}
                className="flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white shadow-2xs hover:bg-rose-700 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{isDeleting ? "Deleting..." : "Confirm Delete"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
