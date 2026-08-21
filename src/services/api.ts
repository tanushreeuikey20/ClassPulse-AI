import { Classroom, Complaint, AlertItem, ComplaintCategory, ComplaintPriority, Department, ComplaintStatus } from "../types";

export interface AIAnalysisResponse {
  category: ComplaintCategory;
  priority: ComplaintPriority;
  department: Department;
  roomNumber: string;
  summary: string;
  aiConfidence?: number;
  source?: string;
}

export async function fetchComplaints(): Promise<Complaint[]> {
  const res = await fetch("/api/complaints");
  if (!res.ok) throw new Error("Failed to fetch complaints");
  return res.json();
}

export async function createComplaint(data: {
  roomNumber: string;
  category: ComplaintCategory;
  description: string;
  studentName?: string;
  studentRoll?: string;
  imageUrl?: string;
  priority?: ComplaintPriority;
  department?: Department;
  summary?: string;
}): Promise<Complaint> {
  const res = await fetch("/api/complaints", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to create complaint");
  return res.json();
}

export async function updateComplaintStatus(
  id: string,
  status: ComplaintStatus,
  assignedTo?: string,
  technicianNotes?: string
): Promise<Complaint> {
  const res = await fetch(`/api/complaints/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status, assignedTo, technicianNotes }),
  });
  if (!res.ok) throw new Error("Failed to update complaint");
  return res.json();
}

export async function deleteComplaint(id: string): Promise<void> {
  const res = await fetch(`/api/complaints/${id}`, {
    method: "DELETE",
  });
  if (!res.ok) throw new Error("Failed to delete complaint");
}

export async function analyzeComplaintWithAI(data: {
  text: string;
  roomNumber?: string;
  category?: string;
  imageBase64?: string;
}): Promise<AIAnalysisResponse> {
  const res = await fetch("/api/complaints/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to analyze complaint");
  return res.json();
}

export async function fetchClassrooms(): Promise<Classroom[]> {
  const res = await fetch("/api/classrooms");
  if (!res.ok) throw new Error("Failed to fetch classrooms");
  return res.json();
}

export async function createClassroom(data: Partial<Classroom>): Promise<Classroom> {
  const res = await fetch("/api/classrooms", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || "Failed to create classroom");
  }
  return res.json();
}

export async function updateClassroom(
  id: string,
  updates: Partial<Classroom>
): Promise<Classroom> {
  const res = await fetch(`/api/classrooms/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(updates),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || "Failed to update classroom");
  }
  return res.json();
}

export async function deleteClassroom(id: string): Promise<void> {
  const res = await fetch(`/api/classrooms/${id}`, {
    method: "DELETE",
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || "Failed to delete classroom");
  }
}

export async function updateClassroomAppliance(
  id: string,
  updates: Partial<Classroom>
): Promise<Classroom> {
  return updateClassroom(id, updates);
}

export async function setClassroomScenario(
  id: string,
  scenario: "empty_energy_waste" | "normal_occupancy" | "overcrowded" | "high_heat"
): Promise<Classroom> {
  const res = await fetch(`/api/classrooms/${id}/scenario`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ scenario }),
  });
  if (!res.ok) throw new Error("Failed to set scenario");
  return res.json();
}

export async function fetchAlerts(): Promise<AlertItem[]> {
  const res = await fetch("/api/alerts");
  if (!res.ok) throw new Error("Failed to fetch alerts");
  return res.json();
}

export interface ClassroomVisionResult {
  success: boolean;
  isAvailable: boolean;
  studentsDetected?: number;
  roomCapacity?: number;
  occupancyPercentage?: number;
  occupancyStatus?: "Empty" | "Normal" | "Near Capacity" | "Overcrowded";
  detectedProblem?: string | null;
  recommendation?: string;
  energyWastageRisk?: boolean;
  condition?: string;
  confidence?: number;
  observation?: string;
  model?: string;
  timestamp?: string;
  error?: string;
}

export async function analyzeClassroomVision(data: {
  imageBase64: string;
  roomId?: string;
  roomNumber?: string;
  capacity?: number;
  lightsOn?: boolean;
  fanAcOn?: boolean;
  fanOn?: boolean;
  acOn?: boolean;
  temperature?: number;
}): Promise<ClassroomVisionResult> {
  const res = await fetch("/api/classrooms/analyze-vision", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || "Failed to analyze camera frame");
  }
  return res.json();
}

export async function dismissAlert(id: string): Promise<void> {
  await fetch("/api/alerts/dismiss", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id }),
  });
}

export async function resetAllData(): Promise<void> {
  const res = await fetch("/api/reset-data", { method: "POST" });
  if (!res.ok) throw new Error("Failed to reset demo data");
}
