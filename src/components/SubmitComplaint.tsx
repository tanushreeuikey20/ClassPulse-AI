import React, { useState, useEffect } from "react";
import { Classroom, ComplaintCategory, ComplaintPriority, Department, NavigationTab } from "../types";
import {
  Sparkles,
  Send,
  Upload,
  Image as ImageIcon,
  Building2,
  Tag,
  AlertTriangle,
  FileText,
  User,
  Hash,
  CheckCircle2,
  X,
  Loader2,
  Lightbulb,
  Zap,
  Info,
  ShieldCheck,
} from "lucide-react";
import confetti from "canvas-confetti";
import { analyzeComplaintWithAI, createComplaint, AIAnalysisResponse } from "../services/api";
import { SAMPLE_PROMPTS, PRESET_IMAGES } from "../data/mockData";

interface SubmitComplaintProps {
  classrooms?: Classroom[];
  setActiveTab: (tab: NavigationTab) => void;
  onComplaintCreated: () => void;
  initialPromptText?: string;
  initialRoom?: string;
  initialCategory?: string;
}

export const SubmitComplaint: React.FC<SubmitComplaintProps> = ({
  classrooms = [],
  setActiveTab,
  onComplaintCreated,
  initialPromptText = "",
  initialRoom = "204",
  initialCategory = "Fan/AC",
}) => {
  const [roomNumber, setRoomNumber] = useState<string>(initialRoom);
  const [isCustomRoom, setIsCustomRoom] = useState<boolean>(false);
  const [category, setCategory] = useState<ComplaintCategory>(
    (initialCategory as ComplaintCategory) || "Fan/AC"
  );
  const [description, setDescription] = useState<string>(initialPromptText || "Room 204 fan is not working and the classroom is very hot.");
  const [studentName, setStudentName] = useState<string>("Aarav Sharma");
  const [studentRoll, setStudentRoll] = useState<string>("CS21B104");
  const [imagePreview, setImagePreview] = useState<string | null>(PRESET_IMAGES["fan"] || null);

  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [aiAnalysis, setAiAnalysis] = useState<AIAnalysisResponse | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitSuccess, setSubmitSuccess] = useState<boolean>(false);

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

  // Auto-analyze when description changes (debounced) or when prompt preset clicked
  useEffect(() => {
    if (!description.trim() || description.length < 5) {
      setAiAnalysis(null);
      return;
    }

    const timer = setTimeout(() => {
      runAIAnalysis();
    }, 500);

    return () => clearTimeout(timer);
  }, [description, roomNumber]);

  const runAIAnalysis = async () => {
    if (!description.trim()) return;
    setIsAnalyzing(true);
    try {
      const result = await analyzeComplaintWithAI({
        text: description,
        roomNumber: roomNumber || undefined,
        category: category !== "Other" ? category : undefined,
        imageBase64: imagePreview || undefined,
      });
      setAiAnalysis(result);
      // Auto-sync extracted room & category if matched strongly
      if (result.roomNumber && result.roomNumber !== roomNumber) {
        setRoomNumber(result.roomNumber);
      }
      if (result.category && result.category !== category) {
        setCategory(result.category);
      }
    } catch (err) {
      console.error("AI Analysis failed:", err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleApplyPreset = (prompt: (typeof SAMPLE_PROMPTS)[0]) => {
    setDescription(prompt.text);
    setRoomNumber(prompt.room);
    setCategory(prompt.category as ComplaintCategory);
    if (prompt.imageKey && PRESET_IMAGES[prompt.imageKey]) {
      setImagePreview(PRESET_IMAGES[prompt.imageKey]);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) return;

    setIsSubmitting(true);
    try {
      await createComplaint({
        roomNumber: roomNumber.trim() || "204",
        category,
        description,
        studentName: studentName.trim() || "Student",
        studentRoll: studentRoll.trim() || "CS-2024",
        imageUrl: imagePreview || undefined,
        priority: aiAnalysis?.priority || "Medium",
        department: aiAnalysis?.department || "Maintenance",
        summary: aiAnalysis?.summary || `${category} issue in Room ${roomNumber}`,
      });

      // Confetti celebration
      try {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 },
        });
      } catch (_) {}

      setSubmitSuccess(true);
      onComplaintCreated();

      setTimeout(() => {
        setActiveTab("complaints");
      }, 1500);
    } catch (err: any) {
      alert("Failed to submit complaint: " + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getPriorityColor = (p?: ComplaintPriority) => {
    switch (p) {
      case "Critical":
        return "bg-rose-500 text-white";
      case "High":
        return "bg-amber-500 text-white";
      case "Medium":
        return "bg-blue-600 text-white";
      case "Low":
        return "bg-slate-600 text-white";
      default:
        return "bg-blue-600 text-white";
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Submit Classroom Complaint
          </h1>
          <p className="text-sm text-slate-500">
            Describe the facility or equipment issue. AI will automatically summarize, determine priority, and route to the correct department.
          </p>
        </div>

        <button
          onClick={() => setActiveTab("complaints")}
          className="self-start text-xs font-semibold text-blue-600 hover:text-blue-700 sm:self-auto"
        >
          View All Complaints ➔
        </button>
      </div>

      {/* Preset Demo Prompts */}
      <div className="rounded-2xl border border-blue-100 bg-blue-50/50 p-4">
        <div className="flex items-center gap-2 text-xs font-bold text-blue-900 mb-2.5">
          <Lightbulb className="h-4 w-4 text-amber-500" />
          <span>Quick Demo Sample Reports (Click to Auto-Fill & Test AI):</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {SAMPLE_PROMPTS.map((prompt) => (
            <button
              key={prompt.id}
              type="button"
              id={`preset-prompt-btn-${prompt.id}`}
              onClick={() => handleApplyPreset(prompt)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition-all hover:border-blue-400 hover:bg-blue-50 hover:text-blue-700"
            >
              <Zap className="h-3 w-3 text-amber-500" />
              <span>{prompt.title}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Success Notification */}
      {submitSuccess && (
        <div className="flex items-center gap-3 rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-emerald-900 shadow-sm animate-in fade-in">
          <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0" />
          <div>
            <h4 className="font-bold">Complaint Registered & AI-Triaged!</h4>
            <p className="text-xs text-emerald-700">
              Assigned to <strong>{aiAnalysis?.department || "Maintenance"}</strong> with <strong>{aiAnalysis?.priority || "Medium"}</strong> priority. Redirecting to live tracking...
            </p>
          </div>
        </div>
      )}

      {/* Main Form + AI Live Analysis Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Form (7 cols) */}
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7"
        >
          {/* Room Number & Category */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="room-number-select"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-700"
                >
                  Room / Hall Number <span className="text-rose-500">*</span>
                </label>
                {classrooms.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setIsCustomRoom(!isCustomRoom)}
                    className="text-[11px] font-semibold text-indigo-900 hover:underline"
                  >
                    {isCustomRoom ? "Select from list" : "Enter other room"}
                  </button>
                )}
              </div>

              {isCustomRoom || classrooms.length === 0 ? (
                <div className="relative">
                  <Building2 className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <input
                    id="room-number-input"
                    type="text"
                    required
                    placeholder="e.g. 401, LH-101, Lab 302"
                    value={roomNumber}
                    onChange={(e) => setRoomNumber(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-9 pr-3 text-sm font-semibold text-slate-900 outline-none transition-colors focus:border-indigo-900 focus:bg-white"
                  />
                </div>
              ) : (
                <div className="relative">
                  <Building2 className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <select
                    id="room-number-select"
                    value={classrooms.some((c) => c.roomNumber === roomNumber) ? roomNumber : ""}
                    onChange={(e) => {
                      if (e.target.value === "custom") {
                        setIsCustomRoom(true);
                      } else {
                        setRoomNumber(e.target.value);
                      }
                    }}
                    className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-9 pr-8 text-sm font-semibold text-slate-900 outline-none transition-colors focus:border-indigo-900 focus:bg-white"
                  >
                    <option value="" disabled>
                      Select Monitored Classroom...
                    </option>
                    {classrooms.map((c) => {
                      const displayLabel =
                        c.name &&
                        c.name.toLowerCase() !== `room ${c.roomNumber.toLowerCase()}` &&
                        c.name !== c.roomNumber
                          ? `${c.roomNumber} (${c.name}) • ${c.building}`
                          : `${c.roomNumber.startsWith("Room") || c.roomNumber.startsWith("Lab") || c.roomNumber.startsWith("Seminar") ? c.roomNumber : `Room ${c.roomNumber}`} • ${c.building}`;
                      return (
                        <option key={c.id} value={c.roomNumber}>
                          {displayLabel}
                        </option>
                      );
                    })}
                    <option value="custom">✏️ Other / Unlisted Hall...</option>
                  </select>
                </div>
              )}

              {/* Quick Room Select Chips from dynamic classrooms */}
              {classrooms.length > 0 && !isCustomRoom && (
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Quick Pick:
                  </span>
                  {classrooms.slice(0, 6).map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setRoomNumber(c.roomNumber);
                        setIsCustomRoom(false);
                      }}
                      className={`rounded px-1.5 py-0.5 text-[10px] font-mono font-bold transition-colors ${
                        roomNumber === c.roomNumber
                          ? "bg-indigo-900 text-white shadow-2xs"
                          : "bg-slate-100 text-slate-700 hover:bg-indigo-50 hover:text-indigo-900"
                      }`}
                    >
                      {c.roomNumber}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label
                htmlFor="category-select"
                className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
              >
                Problem Category <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Tag className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <select
                  id="category-select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ComplaintCategory)}
                  className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-9 pr-8 text-sm font-semibold text-slate-900 outline-none transition-colors focus:border-indigo-900 focus:bg-white"
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Description Textarea */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="complaint-description"
                className="block text-xs font-bold uppercase tracking-wider text-slate-700"
              >
                Problem Description <span className="text-rose-500">*</span>
              </label>
              <button
                type="button"
                onClick={runAIAnalysis}
                disabled={isAnalyzing || !description.trim()}
                className="flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-700 disabled:opacity-50"
              >
                <Sparkles className="h-3 w-3" />
                <span>Re-Analyze</span>
              </button>
            </div>
            <div className="relative">
              <textarea
                id="complaint-description"
                rows={4}
                required
                placeholder="Describe the issue in detail. E.g., 'Room 204 fan is not working and the classroom is very hot.'"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-3 text-sm text-slate-900 outline-none transition-colors focus:border-blue-600 focus:bg-white"
              />
            </div>
          </div>

          {/* Student Info */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="student-name-input"
                className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
              >
                Student Name
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  id="student-name-input"
                  type="text"
                  placeholder="Your Name"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-blue-600 focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="student-roll-input"
                className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
              >
                Roll / ID Number
              </label>
              <div className="relative">
                <Hash className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  id="student-roll-input"
                  type="text"
                  placeholder="e.g. CS21B104"
                  value={studentRoll}
                  onChange={(e) => setStudentRoll(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-blue-600 focus:bg-white"
                />
              </div>
            </div>
          </div>

          {/* Image Upload / Attachment */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Optional Problem Photo / Evidence
            </label>

            {imagePreview ? (
              <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-900">
                <img
                  src={imagePreview}
                  alt="Complaint Preview"
                  className="h-44 w-full object-contain"
                />
                <button
                  type="button"
                  id="remove-attached-image-btn"
                  onClick={() => setImagePreview(null)}
                  className="absolute right-2 top-2 rounded-lg bg-black/60 p-1.5 text-white backdrop-blur-md hover:bg-black/80"
                  title="Remove Image"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/60 p-4 transition-colors hover:border-blue-400 hover:bg-blue-50/30">
                  <Upload className="h-6 w-6 text-slate-400" />
                  <span className="mt-1 text-xs font-semibold text-slate-700">
                    Click to upload photo or drag & drop
                  </span>
                  <span className="text-[10px] text-slate-400">
                    PNG, JPG, WebP supported
                  </span>
                  <input
                    id="file-upload-input"
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>

                {/* Preset image chips */}
                <div className="flex items-center gap-2 text-[11px] text-slate-500">
                  <span>Or attach sample:</span>
                  <button
                    type="button"
                    onClick={() => setImagePreview(PRESET_IMAGES["fan"])}
                    className="rounded border border-slate-200 px-2 py-0.5 font-medium hover:bg-slate-100"
                  >
                    Fan Issue
                  </button>
                  <button
                    type="button"
                    onClick={() => setImagePreview(PRESET_IMAGES["projector"])}
                    className="rounded border border-slate-200 px-2 py-0.5 font-medium hover:bg-slate-100"
                  >
                    Projector
                  </button>
                  <button
                    type="button"
                    onClick={() => setImagePreview(PRESET_IMAGES["leak"])}
                    className="rounded border border-slate-200 px-2 py-0.5 font-medium hover:bg-slate-100"
                  >
                    AC Leak
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            id="submit-complaint-form-btn"
            disabled={isSubmitting || !description.trim()}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 text-sm font-bold text-white shadow-md shadow-blue-500/20 transition-all hover:bg-blue-700 disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Registering Complaint & AI Triage...</span>
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                <span>Submit Complaint to Maintenance</span>
              </>
            )}
          </button>
        </form>

        {/* Right Column: AI Live Analysis Card (5 cols) */}
        <div className="space-y-4 lg:col-span-5">
          <div className="relative overflow-hidden rounded-2xl border border-indigo-100 bg-gradient-to-b from-indigo-50/70 via-white to-white p-5 shadow-xs">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-indigo-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-white">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Live AI Complaint Analysis
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Real-time extraction & priority triage
                  </p>
                </div>
              </div>

              {isAnalyzing && (
                <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-600">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Analyzing...</span>
                </div>
              )}
            </div>

            {/* AI Extracted Output */}
            {aiAnalysis ? (
              <div className="mt-4 space-y-3.5">
                {/* 1. Category & Room */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-xl border border-slate-200 bg-white p-2.5 shadow-2xs">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Identified Category
                    </span>
                    <p className="mt-0.5 text-xs font-bold text-slate-900">
                      {aiAnalysis.category}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-2.5 shadow-2xs">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Target Classroom
                    </span>
                    <p className="mt-0.5 text-xs font-bold text-blue-700">
                      Room {aiAnalysis.roomNumber}
                    </p>
                  </div>
                </div>

                {/* 2. Priority & Department */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-xl border border-slate-200 bg-white p-2.5 shadow-2xs">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Assigned Priority
                    </span>
                    <div className="mt-1">
                      <span
                        className={`inline-block rounded-md px-2 py-0.5 text-xs font-bold ${getPriorityColor(
                          aiAnalysis.priority
                        )}`}
                      >
                        {aiAnalysis.priority}
                      </span>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-2.5 shadow-2xs">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Responsible Dept
                    </span>
                    <p className="mt-0.5 text-xs font-bold text-indigo-900">
                      {aiAnalysis.department}
                    </p>
                  </div>
                </div>

                {/* 3. Problem Summary */}
                <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-indigo-700">
                    <FileText className="h-3 w-3" />
                    <span>AI Problem Summary</span>
                  </div>
                  <p className="mt-1 text-xs font-semibold text-slate-800 leading-relaxed">
                    "{aiAnalysis.summary}"
                  </p>
                </div>

                {/* AI Confidence Meter */}
                <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                  <span className="text-[11px] font-medium">Confidence Rating:</span>
                  <span className="font-bold text-emerald-600">
                    {Math.round((aiAnalysis.aiConfidence || 0.96) * 100)}% Matched
                  </span>
                </div>
              </div>
            ) : (
              <div className="my-8 flex flex-col items-center justify-center text-center text-slate-400">
                <Sparkles className="h-8 w-8 text-slate-300 mb-2" />
                <p className="text-xs font-medium">
                  Type a problem description to see live AI categorization, summary, priority, and department assignment.
                </p>
              </div>
            )}
          </div>

          {/* Example Demonstration Reference Box */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600 space-y-2">
            <div className="flex items-center gap-1.5 font-bold text-slate-800">
              <Info className="h-4 w-4 text-blue-600" />
              <span>Demonstration Specification:</span>
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              <strong>Input:</strong> "Room 204 fan is not working and the classroom is very hot."
            </p>
            <div className="rounded-lg bg-white p-2 text-[11px] border border-slate-200 text-slate-700 font-mono space-y-0.5">
              <div>Category: <span className="text-blue-600 font-bold">Fan/AC</span></div>
              <div>Priority: <span className="text-amber-600 font-bold">High</span></div>
              <div>Department: <span className="text-indigo-600 font-bold">Maintenance</span></div>
              <div>Room: <span className="font-bold">204</span></div>
              <div>Summary: <span className="text-slate-900 font-medium">Fan malfunction causing classroom discomfort.</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
