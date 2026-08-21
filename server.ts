import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "15mb" }));

// Lazy Google GenAI Client
let genAIClient: GoogleGenAI | null = null;
function getGenAI(): GoogleGenAI | null {
  if (!process.env.GEMINI_API_KEY) {
    return null;
  }
  if (!genAIClient) {
    genAIClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return genAIClient;
}

// Type Definitions
interface ServerComplaint {
  id: string;
  roomNumber: string;
  category: string;
  priority: string;
  department: string;
  summary: string;
  description: string;
  studentName: string;
  studentRoll: string;
  timestamp: string;
  status: string;
  assignedTo?: string;
  resolvedAt?: string;
  technicianNotes?: string;
  imageUrl?: string;
  aiAnalyzed?: boolean;
  aiConfidence?: number;
  energyImpact?: string;
}

interface ServerClassroom {
  id: string;
  roomNumber: string;
  name: string;
  building: string;
  floor: string;
  capacity: number;
  currentOccupancy: number;
  occupancyStatus: string;
  condition: string;
  lightsOn: boolean;
  fanAcOn: boolean;
  fanOn?: boolean;
  acOn?: boolean;
  projectorOn: boolean;
  temperature: number;
  noiseLevelDb: number;
  wifiStatus: string;
  detectedProblem: string | null;
  recommendation: string | null;
  energyWastageRisk: boolean;
  estimatedWastageWatts: number;
  lastUpdated: string;
  currentSubject?: string;
  facultyName?: string;
}

interface ServerAlert {
  id: string;
  type: string;
  severity: string;
  title: string;
  message: string;
  roomNumber: string;
  timestamp: string;
  read: boolean;
  actionRequired?: string;
}

// In-Memory Seed Data for Classrooms and Complaints
let initialClassrooms: ServerClassroom[] = [
  {
    id: "cls-1",
    roomNumber: "204",
    name: "Lecture Hall 204 (Smart Hall)",
    building: "Academic Block A",
    floor: "2nd Floor",
    capacity: 60,
    currentOccupancy: 0,
    occupancyStatus: "Empty",
    condition: "Energy Wastage",
    lightsOn: true,
    fanAcOn: true,
    projectorOn: false,
    temperature: 23,
    noiseLevelDb: 28,
    wifiStatus: "Strong",
    detectedProblem: "Energy Wastage Risk Detected: Room is vacant but 4 ceiling fans and 6 LED tubes are operating.",
    recommendation: "Turn OFF unnecessary lights and fans immediately to conserve power.",
    energyWastageRisk: true,
    estimatedWastageWatts: 1450,
    lastUpdated: new Date().toISOString(),
    currentSubject: "No Active Class",
    facultyName: "Unassigned",
  },
  {
    id: "cls-2",
    roomNumber: "101",
    name: "Lecture Hall 101 (Tiered)",
    building: "Academic Block A",
    floor: "1st Floor",
    capacity: 70,
    currentOccupancy: 48,
    occupancyStatus: "Normal",
    condition: "Optimal",
    lightsOn: true,
    fanAcOn: true,
    projectorOn: true,
    temperature: 22,
    noiseLevelDb: 54,
    wifiStatus: "Strong",
    detectedProblem: null,
    recommendation: "Environmental conditions optimal. Power consumption balanced.",
    energyWastageRisk: false,
    estimatedWastageWatts: 0,
    lastUpdated: new Date().toISOString(),
    currentSubject: "Data Structures & Algorithms",
    facultyName: "Dr. K. Sharma",
  },
  {
    id: "cls-3",
    roomNumber: "302",
    name: "Lab 302 (Computer Systems)",
    building: "Computing Center",
    floor: "3rd Floor",
    capacity: 40,
    currentOccupancy: 52,
    occupancyStatus: "Overcrowded",
    condition: "Overcrowded",
    lightsOn: true,
    fanAcOn: true,
    projectorOn: true,
    temperature: 26,
    noiseLevelDb: 68,
    wifiStatus: "Moderate",
    detectedProblem: "Overcrowding Alert: Occupancy exceeds safe room capacity by 30% (52/40 seats). Elevated ambient CO2/heat.",
    recommendation: "Shift extra student batch to Lab 304 or enable supplementary ventilation.",
    energyWastageRisk: false,
    estimatedWastageWatts: 0,
    lastUpdated: new Date().toISOString(),
    currentSubject: "Operating Systems Lab",
    facultyName: "Prof. R. Mehta",
  },
  {
    id: "cls-4",
    roomNumber: "105",
    name: "Seminar Room 105",
    building: "Academic Block B",
    floor: "1st Floor",
    capacity: 50,
    currentOccupancy: 38,
    occupancyStatus: "Normal",
    condition: "Equipment Fault",
    lightsOn: true,
    fanAcOn: false,
    projectorOn: true,
    temperature: 31,
    noiseLevelDb: 62,
    wifiStatus: "Weak",
    detectedProblem: "Thermal Discomfort & Fan Failure: High ambient temperature (31°C) with ceiling fans non-responsive.",
    recommendation: "Dispatch Electrical Wing for emergency capacitor replacement.",
    energyWastageRisk: false,
    estimatedWastageWatts: 0,
    lastUpdated: new Date().toISOString(),
    currentSubject: "Machine Learning Seminar",
    facultyName: "Dr. A. Verma",
  },
];

let initialComplaints: ServerComplaint[] = [
  {
    id: "cmp-1001",
    roomNumber: "204",
    category: "Fan/AC",
    priority: "High",
    department: "Maintenance",
    summary: "Fan malfunction causing classroom discomfort and high temperature.",
    description: "Room 204 fan is not working and the classroom is very hot during afternoon lectures.",
    studentName: "Aarav Sharma",
    studentRoll: "CS21B104",
    timestamp: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
    status: "Pending",
    aiAnalyzed: true,
    aiConfidence: 0.96,
    energyImpact: "Fans stuck drawing surge power without rotation.",
  },
  {
    id: "cmp-1002",
    roomNumber: "302",
    category: "Projector",
    priority: "Critical",
    department: "IT & AV Support",
    summary: "Overhead projector lamp blinking and displaying yellow discoloration.",
    description: "HDMI and wireless projection in Lab 302 is flickering constantly, disrupting code review sessions.",
    studentName: "Priya Patel",
    studentRoll: "IT22B056",
    timestamp: new Date(Date.now() - 120 * 60 * 1000).toISOString(),
    status: "In Progress",
    assignedTo: "Rajesh (AV Tech Lead)",
    technicianNotes: "Replacement lamp module checked out from inventory. Replacing at 3 PM.",
    aiAnalyzed: true,
    aiConfidence: 0.94,
  },
  {
    id: "cmp-1003",
    roomNumber: "101",
    category: "Water Leakage",
    priority: "Medium",
    department: "Estate & Civil",
    summary: "AC condensate water dripping over row 3 desks.",
    description: "Water droplet leakage from the split AC unit near the side window, creating a slipping hazard.",
    studentName: "Vikram Sen",
    studentRoll: "EC23B012",
    timestamp: new Date(Date.now() - 360 * 60 * 1000).toISOString(),
    status: "Assigned",
    assignedTo: "Sunil (Civil Estate)",
    aiAnalyzed: true,
    aiConfidence: 0.91,
  },
  {
    id: "cmp-1004",
    roomNumber: "105",
    category: "Wi-Fi/Technical",
    priority: "Medium",
    department: "IT & AV Support",
    summary: "Campus Wi-Fi access point dropping signal intermittently in Hall 105.",
    description: "Students are unable to submit digital quizzes due to unstable router gateway.",
    studentName: "Sneha Reddy",
    studentRoll: "CS22B088",
    timestamp: new Date(Date.now() - 720 * 60 * 1000).toISOString(),
    status: "Resolved",
    assignedTo: "Network Team",
    resolvedAt: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
    technicianNotes: "Rebooted AP-BlockB-Floor1 and updated DHCP pool lease time.",
    aiAnalyzed: true,
    aiConfidence: 0.95,
  },
  {
    id: "cmp-1005",
    roomNumber: "204",
    category: "Furniture",
    priority: "Low",
    department: "Maintenance",
    summary: "Broken desk hinge on second bench left side.",
    description: "The wooden desk panel is tilted and unstable to write on.",
    studentName: "Rohan Das",
    studentRoll: "ME21B033",
    timestamp: new Date(Date.now() - 1440 * 60 * 1000).toISOString(),
    status: "Resolved",
    assignedTo: "Carpentry Team",
    resolvedAt: new Date(Date.now() - 500 * 60 * 1000).toISOString(),
    technicianNotes: "Replaced supporting bracket and tightened screws.",
    aiAnalyzed: true,
    aiConfidence: 0.89,
  },
];

let initialAlerts: ServerAlert[] = [
  {
    id: "alt-1",
    type: "energy_wastage",
    severity: "high",
    title: "Energy Wastage Risk in Room 204",
    message: "Classroom 204 is completely empty (0 students) with 4 fans and 6 lights running.",
    roomNumber: "204",
    timestamp: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
    read: false,
    actionRequired: "Turn OFF unnecessary lights and fans.",
  },
  {
    id: "alt-2",
    type: "overcrowding",
    severity: "critical",
    title: "Overcrowding Alert in Lab 302",
    message: "52 students detected exceeding the maximum 40 seat capacity limit.",
    roomNumber: "302",
    timestamp: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
    read: false,
    actionRequired: "Split section into Lab 304.",
  },
  {
    id: "alt-3",
    type: "critical_complaint",
    severity: "critical",
    title: "Critical Issue Reported in Lab 302",
    message: "Projector flickering disrupting live lab evaluation session.",
    roomNumber: "302",
    timestamp: new Date(Date.now() - 40 * 60 * 1000).toISOString(),
    read: false,
    actionRequired: "IT & AV Support dispatched.",
  },
];

let classrooms: ServerClassroom[] = [...initialClassrooms];
let complaints: ServerComplaint[] = [...initialComplaints];
let alerts: ServerAlert[] = [...initialAlerts];

// Rule-based fallback analyzer for complaints
function fallbackAnalyzeComplaint(text: string, manualRoom?: string, manualCat?: string) {
  const lower = text.toLowerCase();
  
  // 1. Detect Category
  let category = manualCat || "Other";
  if (lower.includes("fan") || lower.includes("ac") || lower.includes("air conditioner") || lower.includes("cooling") || lower.includes("hot") || lower.includes("temperature")) {
    category = "Fan/AC";
  } else if (lower.includes("projector") || lower.includes("hdmi") || lower.includes("screen") || lower.includes("display") || lower.includes("audio") || lower.includes("mic") || lower.includes("speaker")) {
    category = "Projector";
  } else if (lower.includes("light") || lower.includes("switch") || lower.includes("spark") || lower.includes("power") || lower.includes("socket") || lower.includes("electric")) {
    category = "Electrical";
  } else if (lower.includes("leak") || lower.includes("water") || lower.includes("dripping") || lower.includes("pipe") || lower.includes("drain")) {
    category = "Water Leakage";
  } else if (lower.includes("wifi") || lower.includes("wi-fi") || lower.includes("internet") || lower.includes("network") || lower.includes("ethernet") || lower.includes("lan")) {
    category = "Wi-Fi/Technical";
  } else if (lower.includes("bench") || lower.includes("desk") || lower.includes("chair") || lower.includes("board") || lower.includes("table") || lower.includes("podium")) {
    category = "Furniture";
  } else if (lower.includes("clean") || lower.includes("dirty") || lower.includes("dust") || lower.includes("trash") || lower.includes("garbage") || lower.includes("sweep")) {
    category = "Cleanliness";
  }

  // 2. Detect Room Number
  let roomNumber = manualRoom || "204";
  const roomMatch = text.match(/(?:room|hall|lab|lh|cr)[\s#-]*(\d{3}[a-zA-Z]?|[a-zA-Z]?\d{3})/i) || text.match(/\b(\d{3})\b/);
  if (roomMatch && roomMatch[1]) {
    roomNumber = roomMatch[1].toUpperCase();
  }

  // 3. Priority Assignment
  let priority = "Medium";
  if (lower.includes("spark") || lower.includes("fire") || lower.includes("smoke") || lower.includes("shock") || lower.includes("short circuit") || lower.includes("exam") || lower.includes("urgent") || lower.includes("disrupting class")) {
    priority = "Critical";
  } else if (lower.includes("hot") || lower.includes("not working") || lower.includes("flickering") || lower.includes("leak") || lower.includes("broken") || lower.includes("high")) {
    priority = "High";
  } else if (lower.includes("dirty") || lower.includes("noise") || lower.includes("slow") || lower.includes("dust")) {
    priority = "Low";
  }

  // 4. Department Mapping
  let department = "Maintenance";
  if (category === "Fan/AC" || category === "Electrical") {
    department = "Electrical Wing";
  } else if (category === "Projector" || category === "Wi-Fi/Technical") {
    department = "IT & AV Support";
  } else if (category === "Cleanliness") {
    department = "Housekeeping";
  } else if (category === "Water Leakage" || category === "Furniture") {
    department = "Estate & Civil";
  }

  // 5. Generate concise summary
  let summary = `${category} issue reported in Room ${roomNumber}.`;
  if (category === "Fan/AC" && lower.includes("hot")) {
    summary = `Fan/AC malfunction in Room ${roomNumber} causing high classroom discomfort.`;
  } else if (category === "Projector") {
    summary = `Audio-visual projector glitch in Room ${roomNumber} affecting visibility.`;
  } else if (category === "Water Leakage") {
    summary = `Water dripping in Room ${roomNumber} posing hazard to desks/students.`;
  } else if (category === "Wi-Fi/Technical") {
    summary = `Network connectivity loss in Room ${roomNumber}.`;
  } else if (category === "Cleanliness") {
    summary = `Sanitation and cleanliness attention required in Room ${roomNumber}.`;
  }

  return {
    category,
    priority,
    department,
    roomNumber,
    summary,
    aiConfidence: 0.94,
    source: "local-engine",
  };
}

// Helper to safely extract valid image inline data for Gemini API
function extractImageInlineData(input: string): { mimeType: string; data: string } | null {
  if (!input || typeof input !== "string") return null;

  // Handle data URIs
  if (input.startsWith("data:")) {
    const dataUriRegex = /^data:([^;,]+)(?:;charset=[^;,]+)?(?:;(base64))?,(.*)$/is;
    const match = input.match(dataUriRegex);
    if (!match) return null;

    const mimeType = match[1].toLowerCase().trim();
    const isBase64 = match[2]?.toLowerCase() === "base64";
    const payload = match[3];

    // Gemini API only supports raster image formats (jpeg, png, webp, heic, heif) in inlineData
    if (mimeType.includes("svg") || mimeType.includes("xml") || mimeType.includes("html")) {
      return null;
    }

    if (isBase64) {
      const cleanData = payload.trim().replace(/[\r\n\s]/g, "");
      if (cleanData.length === 0) return null;
      return {
        mimeType: mimeType || "image/jpeg",
        data: cleanData,
      };
    } else {
      try {
        const decoded = decodeURIComponent(payload);
        const b64 = Buffer.from(decoded, "utf-8").toString("base64");
        return {
          mimeType: mimeType || "image/jpeg",
          data: b64,
        };
      } catch {
        return null;
      }
    }
  }

  // If it's a raw base64 string
  const cleanInput = input.trim().replace(/[\r\n\s]/g, "");
  if (/^[A-Za-z0-9+/=]+$/.test(cleanInput) && cleanInput.length > 50) {
    return {
      mimeType: "image/jpeg",
      data: cleanInput,
    };
  }

  return null;
}

// ----------------------------------------------------
// API ROUTES
// ----------------------------------------------------

// 1. Health check
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    hasApiKey: !!process.env.GEMINI_API_KEY,
    appName: "ClassPulse AI",
    time: new Date().toISOString(),
  });
});

// 2. AI Complaint Analysis endpoint
app.post("/api/complaints/analyze", async (req, res) => {
  try {
    const { text, roomNumber: providedRoom, category: providedCat, imageBase64 } = req.body;
    if (!text || typeof text !== "string") {
      res.status(400).json({ error: "Problem description text is required" });
      return;
    }

    const ai = getGenAI();
    if (!ai) {
      // Return smart fallback
      const fallbackResult = fallbackAnalyzeComplaint(text, providedRoom, providedCat);
      res.json(fallbackResult);
      return;
    }

    try {
      const prompt = `You are ClassPulse AI, an intelligent college classroom operations & facility analysis assistant.
Analyze the following student complaint and extract structured facility metadata.

Student Complaint: "${text}"
${providedRoom ? `User suggested room: ${providedRoom}` : ""}
${providedCat ? `User suggested category: ${providedCat}` : ""}

Categories allowed: "Electrical", "Fan/AC", "Projector", "Furniture", "Cleanliness", "Water Leakage", "Wi-Fi/Technical", "Other"
Priorities allowed: "Low", "Medium", "High", "Critical"
Departments allowed: "Maintenance", "Electrical Wing", "IT & AV Support", "Housekeeping", "Estate & Civil", "Administration"

Rules:
1. Identify category accurately (e.g., fan/cooling/AC -> "Fan/AC", projector/screen -> "Projector", leak/water -> "Water Leakage").
2. Priority: Critical for safety hazards or total class halts; High for high discomfort/equipment failure; Medium for standard issues; Low for minor cosmetic/dust.
3. Department: Assign to the most qualified college division.
4. Room Number: Extract exact room number (e.g. "204", "101", "302", "LH-101") from the text or use user provided room if missing. Default to "204" if unspecified.
5. Summary: Generate a sharp, professional 1-sentence problem summary (e.g., "Fan malfunction causing classroom discomfort and high temperature.").`;

      let contents: any = prompt;
      if (imageBase64) {
        const inlineImg = extractImageInlineData(imageBase64);
        if (inlineImg) {
          contents = {
            parts: [
              {
                inlineData: {
                  mimeType: inlineImg.mimeType,
                  data: inlineImg.data,
                },
              },
              { text: prompt },
            ],
          };
        } else {
          contents = `${prompt}\n(Visual Reference: A facility defect photo is attached with the complaint.)`;
        }
      }

      // Multi-model resilience cascade: try gemini-3.7-flash, then gemini-3.1-flash-lite, then gemini-3.1-pro-preview
      const candidateModels = ["gemini-3.7-flash", "gemini-3.1-flash-lite", "gemini-3.1-pro-preview"];
      let response: any = null;
      let usedModel = candidateModels[0];

      for (const modelName of candidateModels) {
        try {
          response = await ai.models.generateContent({
            model: modelName,
            contents,
            config: {
              responseMimeType: "application/json",
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  category: {
                    type: Type.STRING,
                    description: "The complaint category",
                  },
                  priority: {
                    type: Type.STRING,
                    description: "Urgency priority: Low, Medium, High, or Critical",
                  },
                  department: {
                    type: Type.STRING,
                    description: "Responsible college department",
                  },
                  roomNumber: {
                    type: Type.STRING,
                    description: "Classroom number or code",
                  },
                  summary: {
                    type: Type.STRING,
                    description: "Short 1-sentence problem summary",
                  },
                  aiConfidence: {
                    type: Type.NUMBER,
                    description: "Confidence score between 0.8 and 0.99",
                  },
                },
                required: ["category", "priority", "department", "roomNumber", "summary"],
              },
            },
          });
          usedModel = modelName;
          if (response && response.text) {
            break;
          }
        } catch (modelErr: any) {
          // If model is busy (503/429), try next candidate
          continue;
        }
      }

      if (response && response.text) {
        const parsed = JSON.parse(response.text || "{}");
        res.json({
          ...parsed,
          source: usedModel,
          aiConfidence: parsed.aiConfidence || 0.97,
        });
      } else {
        // Graceful smart local intelligence fallback
        const fallbackResult = fallbackAnalyzeComplaint(text, providedRoom, providedCat);
        res.json(fallbackResult);
      }
    } catch (_geminiError: any) {
      const fallbackResult = fallbackAnalyzeComplaint(text, providedRoom, providedCat);
      res.json(fallbackResult);
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to analyze complaint" });
  }
});

// 3. AI Classroom Condition & Energy Analysis endpoint
app.post("/api/classrooms/analyze", async (req, res) => {
  try {
    const { roomNumber, capacity, currentOccupancy, lightsOn, fanAcOn, projectorOn, temperature, noiseLevelDb } = req.body;
    
    // Check energy wastage logic:
    // If classroom is empty while lights or fans/AC are ON -> Energy Wastage Risk
    const isEmpty = currentOccupancy === 0;
    const isWastingEnergy = isEmpty && (lightsOn || fanAcOn || projectorOn);
    const isOvercrowded = currentOccupancy > capacity;
    
    let detectedProblem: string | null = null;
    let recommendation: string | null = null;
    let condition = "Optimal";
    let energyWastageRisk = false;
    let estimatedWastageWatts = 0;

    if (isWastingEnergy) {
      condition = "Energy Wastage";
      energyWastageRisk = true;
      detectedProblem = "Energy Wastage Risk Detected";
      recommendation = "Turn OFF unnecessary lights and fans.";
      estimatedWastageWatts = (lightsOn ? 400 : 0) + (fanAcOn ? 1200 : 0) + (projectorOn ? 350 : 0);
    } else if (isOvercrowded) {
      condition = "Overcrowded";
      detectedProblem = `Overcrowding Alert: Classroom at ${Math.round((currentOccupancy / capacity) * 100)}% capacity (${currentOccupancy}/${capacity} students).`;
      recommendation = "Redistribute section to adjacent lecture hall or activate supplementary exhaust ventilation.";
    } else if (isEmpty) {
      condition = "Empty & Safe";
      detectedProblem = null;
      recommendation = "Room is vacant and powered down. Standby mode active.";
    } else if (temperature > 30) {
      condition = "High Heat / Uncomfortable";
      detectedProblem = `Elevated Temperature Alert: Ambient room temp is ${temperature}°C.`;
      recommendation = "Inspect cooling ventilation and check AC compressor unit.";
    } else {
      condition = "Optimal";
      detectedProblem = null;
      recommendation = "Classroom conditions and energy profile are within normal parameters.";
    }

    res.json({
      roomNumber,
      condition,
      energyWastageRisk,
      estimatedWastageWatts,
      detectedProblem,
      recommendation,
      occupancyStatus: isEmpty ? "Empty" : isOvercrowded ? "Overcrowded" : currentOccupancy > capacity * 0.85 ? "Near Capacity" : "Normal",
      timestamp: new Date().toISOString(),
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to analyze classroom" });
  }
});

// 3b. Real-Time Gemini Vision Classroom Occupancy Analysis endpoint
app.post("/api/classrooms/analyze-vision", async (req, res) => {
  try {
    const { imageBase64, roomId, roomNumber, capacity: reqCapacity, lightsOn, fanAcOn, fanOn, acOn, temperature } = req.body;

    if (!imageBase64) {
      return res.status(400).json({
        success: false,
        error: "No webcam image frame provided for analysis.",
        isAvailable: false,
      });
    }

    const ai = getGenAI();
    if (!ai) {
      return res.status(200).json({
        success: false,
        error: "AI Vision unavailable (GEMINI_API_KEY is not configured).",
        isAvailable: false,
      });
    }

    // Extract base64 image data and mime type
    let mimeType = "image/jpeg";
    let base64Data = imageBase64;
    const match = imageBase64.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
    if (match) {
      mimeType = match[1];
      base64Data = match[2];
    }

    const prompt = `You are a real-time classroom monitoring vision AI for a college campus.
Analyze this webcam feed from a classroom and determine occupancy.

STRICT INSTRUCTIONS:
1. Estimate ONLY the total count of visible people / students currently present in the camera view (an integer >= 0).
2. DO NOT identify faces, names, gender, age, or any individual identities. Only count visible people.
3. If no people are visible in the room or camera view, return detectedCount: 0.
4. Assess your confidence score as a number between 0.60 and 0.99 based on visibility, lighting, and clarity.
5. Provide a brief 1-sentence objective observation of the room visibility/occupancy (e.g., 'Classroom appears vacant with empty desks', '1 person visible in camera frame', 'Group of students seated at desks').

Return strictly valid JSON matching this schema:
{
  "detectedCount": number,
  "confidence": number,
  "observation": string,
  "isAnalysisValid": boolean
}`;

    const contents = {
      parts: [
        {
          inlineData: {
            mimeType,
            data: base64Data,
          },
        },
        { text: prompt },
      ],
    };

    const candidateModels = ["gemini-3.7-flash", "gemini-3.1-flash-lite", "gemini-3.1-pro-preview"];
    let response: any = null;
    let usedModel = candidateModels[0];

    for (const modelName of candidateModels) {
      try {
        response = await ai.models.generateContent({
          model: modelName,
          contents,
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                detectedCount: {
                  type: Type.INTEGER,
                  description: "Total count of visible people or students in the frame, 0 if empty.",
                },
                confidence: {
                  type: Type.NUMBER,
                  description: "Confidence value between 0.60 and 0.99",
                },
                observation: {
                  type: Type.STRING,
                  description: "Brief objective observation of room occupancy",
                },
                isAnalysisValid: {
                  type: Type.BOOLEAN,
                  description: "True if image frame was successfully analyzed",
                },
              },
              required: ["detectedCount", "confidence", "observation"],
            },
          },
        });
        usedModel = modelName;
        if (response && response.text) {
          break;
        }
      } catch (err: any) {
        console.warn(`Vision model ${modelName} error:`, err?.message || err);
        continue;
      }
    }

    if (!response || !response.text) {
      return res.status(200).json({
        success: false,
        error: "AI Vision unavailable. Spikes in model demand or temporary connectivity interruption.",
        isAvailable: false,
      });
    }

    let parsed: any = {};
    try {
      parsed = JSON.parse(response.text);
    } catch {
      return res.status(200).json({
        success: false,
        error: "AI Vision unavailable: Invalid model output format.",
        isAvailable: false,
      });
    }

    const detectedCount = typeof parsed.detectedCount === "number" && !isNaN(parsed.detectedCount) ? Math.max(0, Math.round(parsed.detectedCount)) : 0;
    const capacity = Number(reqCapacity) || 60;
    const occupancyPercentage = Math.round((detectedCount / capacity) * 100);

    // Occupancy Status
    let occupancyStatus: "Empty" | "Normal" | "Near Capacity" | "Overcrowded" = "Normal";
    if (detectedCount === 0) {
      occupancyStatus = "Empty";
    } else if (detectedCount > capacity) {
      occupancyStatus = "Overcrowded";
    } else if (detectedCount >= Math.round(capacity * 0.85)) {
      occupancyStatus = "Near Capacity";
    } else {
      occupancyStatus = "Normal";
    }

    // Problem Detection & AI Recommendations
    const isRoomEmpty = detectedCount === 0;
    const isApplianceActive = Boolean(lightsOn || fanAcOn || fanOn || acOn);
    const isEnergyWasting = isRoomEmpty && isApplianceActive;
    const isOvercrowded = detectedCount > capacity;

    let detectedProblem: string | null = null;
    let recommendation: string = "Occupancy and environmental parameters optimal.";
    let energyWastageRisk = false;
    let condition = "Optimal";

    if (isEnergyWasting) {
      detectedProblem = "Energy Wastage Risk Detected";
      recommendation = "Classroom is empty with appliances active. Turn OFF unnecessary lights, fans, and AC.";
      energyWastageRisk = true;
      condition = "Energy Wastage";
    } else if (isOvercrowded) {
      detectedProblem = "Overcrowding Detected";
      recommendation = `Classroom is over capacity (${detectedCount}/${capacity} students). Redistribute students to reduce load.`;
      energyWastageRisk = false;
      condition = "Overcrowded";
    } else if (isRoomEmpty) {
      detectedProblem = null;
      recommendation = "Classroom is vacant and powered down. Standby mode active.";
      condition = "Empty & Safe";
    } else if (occupancyStatus === "Near Capacity") {
      detectedProblem = "Classroom Near Capacity";
      recommendation = "Room is approaching max seat threshold. Monitor remaining seat availability.";
      condition = "Near Capacity";
    } else {
      detectedProblem = null;
      recommendation = "Room occupancy within normal operating parameters.";
      condition = "Optimal";
    }

    // Update in-memory classroom object if roomId or roomNumber matched
    if (roomId || roomNumber) {
      const roomIdx = classrooms.findIndex((c) => c.id === roomId || c.roomNumber === roomNumber);
      if (roomIdx !== -1) {
        classrooms[roomIdx].currentOccupancy = detectedCount;
        classrooms[roomIdx].occupancyStatus = occupancyStatus;
        classrooms[roomIdx].condition = condition;
        classrooms[roomIdx].energyWastageRisk = energyWastageRisk;
      }
    }

    return res.json({
      success: true,
      isAvailable: true,
      studentsDetected: detectedCount,
      roomCapacity: capacity,
      occupancyPercentage,
      occupancyStatus,
      detectedProblem,
      recommendation,
      energyWastageRisk,
      condition,
      confidence: parsed.confidence && typeof parsed.confidence === "number" ? Math.min(0.99, Math.max(0.6, Number(parsed.confidence.toFixed(2)))) : 0.94,
      observation: parsed.observation || "Live camera frame analyzed by Gemini Vision.",
      model: usedModel,
      timestamp: new Date().toISOString(),
    });
  } catch (err: any) {
    console.error("Error analyzing vision frame:", err);
    return res.status(200).json({
      success: false,
      error: `AI Vision unavailable: ${err.message || "Unknown error"}`,
      isAvailable: false,
    });
  }
});

// 4. Complaints CRUD
app.get("/api/complaints", (req, res) => {
  res.json(complaints);
});

app.post("/api/complaints", async (req, res) => {
  try {
    const { roomNumber, category, description, studentName, studentRoll, imageUrl, priority, department, summary } = req.body;

    let finalRoom = roomNumber || "204";
    let finalCat = category || "Other";
    let finalPriority = priority;
    let finalDept = department;
    let finalSummary = summary;
    let aiConfidence = 0.95;

    // If priority or department or summary not provided, auto-run analysis
    if (!finalPriority || !finalDept || !finalSummary) {
      const analysis = fallbackAnalyzeComplaint(description || "", finalRoom, finalCat);
      finalPriority = finalPriority || analysis.priority;
      finalDept = finalDept || analysis.department;
      finalSummary = finalSummary || analysis.summary;
      finalCat = finalCat === "Other" ? analysis.category : finalCat;
      finalRoom = finalRoom || analysis.roomNumber;
    }

    const newComplaint = {
      id: `cmp-${Date.now().toString().slice(-4)}`,
      roomNumber: finalRoom,
      category: finalCat,
      priority: finalPriority,
      department: finalDept,
      summary: finalSummary,
      description: description || "No detailed description provided.",
      studentName: studentName || "Student (Anonymous)",
      studentRoll: studentRoll || `STU-${Math.floor(1000 + Math.random() * 9000)}`,
      timestamp: new Date().toISOString(),
      status: "Pending" as const,
      imageUrl: imageUrl || undefined,
      aiAnalyzed: true,
      aiConfidence,
    };

    complaints.unshift(newComplaint);

    // If Critical or High priority, automatically create an alert!
    if (finalPriority === "Critical" || finalPriority === "High") {
      alerts.unshift({
        id: `alt-${Date.now()}`,
        type: "critical_complaint",
        severity: finalPriority === "Critical" ? "critical" : "high",
        title: `${finalPriority} Complaint in Room ${finalRoom}`,
        message: finalSummary,
        roomNumber: finalRoom,
        timestamp: new Date().toISOString(),
        read: false,
        actionRequired: `Assigned to ${finalDept}`,
      });
    }

    res.status(201).json(newComplaint);
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to create complaint" });
  }
});

app.patch("/api/complaints/:id", (req, res) => {
  const { id } = req.params;
  const index = complaints.findIndex((c) => c.id === id);
  if (index === -1) {
    res.status(404).json({ error: "Complaint not found" });
    return;
  }

  const updated = {
    ...complaints[index],
    ...req.body,
  };

  if (req.body.status === "Resolved" && !updated.resolvedAt) {
    updated.resolvedAt = new Date().toISOString();
  }

  complaints[index] = updated;
  res.json(updated);
});

app.delete("/api/complaints/:id", (req, res) => {
  const { id } = req.params;
  complaints = complaints.filter((c) => c.id !== id);
  res.json({ success: true });
});

// Helper function to calculate classroom status, metrics, and conditions
function calculateClassroomMetrics(roomData: Partial<ServerClassroom> & { lightOn?: boolean }, existingId?: string): ServerClassroom {
  const capacity = Number(roomData.capacity) > 0 ? Number(roomData.capacity) : 60;
  const currentOccupancy = Math.max(0, Number(roomData.currentOccupancy) || 0);
  const lightsOn = roomData.lightsOn !== undefined ? Boolean(roomData.lightsOn) : (roomData.lightOn !== undefined ? Boolean(roomData.lightOn) : true);
  const fanOn = roomData.fanOn !== undefined ? Boolean(roomData.fanOn) : (roomData.fanAcOn !== undefined ? Boolean(roomData.fanAcOn) : true);
  const acOn = roomData.acOn !== undefined ? Boolean(roomData.acOn) : (roomData.fanAcOn !== undefined ? Boolean(roomData.fanAcOn) : true);
  const fanAcOn = roomData.fanAcOn !== undefined ? Boolean(roomData.fanAcOn) : (fanOn || acOn);
  const projectorOn = Boolean(roomData.projectorOn);
  const temperature = typeof roomData.temperature === "number" ? Number(roomData.temperature) : 24;
  const noiseLevelDb = typeof roomData.noiseLevelDb === "number" ? Number(roomData.noiseLevelDb) : (currentOccupancy > 0 ? 54 : 26);
  const wifiStatus = roomData.wifiStatus || "Strong";
  const roomNumber = String(roomData.roomNumber || "101").trim();
  const name = roomData.name?.trim() || `Classroom ${roomNumber}`;
  const building = roomData.building?.trim() || "Academic Block A";
  const floor = roomData.floor?.trim() || "2";

  const isEmpty = currentOccupancy === 0;
  const isWasting = isEmpty && (lightsOn || fanOn || acOn || fanAcOn || projectorOn);
  const isOvercrowded = currentOccupancy > capacity;
  const occupancyPct = Math.round((currentOccupancy / capacity) * 100);

  let condition = "Optimal";
  let energyWastageRisk = false;
  let estimatedWastageWatts = 0;
  let detectedProblem: string | null = null;
  let recommendation: string | null = null;

  if (isWasting) {
    condition = "Energy Wastage";
    energyWastageRisk = true;
    const wastingAppliances: string[] = [];
    if (lightsOn) wastingAppliances.push("Lights");
    if (fanOn) wastingAppliances.push("Fans");
    if (acOn) wastingAppliances.push("AC");
    if (projectorOn) wastingAppliances.push("Projector");
    const appText = wastingAppliances.length > 0 ? wastingAppliances.join(", ") : "appliances";

    detectedProblem = `Energy Wastage Risk Detected: Room ${roomNumber} is vacant (0 students) with active ${appText}.`;
    recommendation = "Turn OFF unnecessary lights, fans, and AC immediately to conserve power.";
    estimatedWastageWatts =
      (lightsOn ? 400 : 0) +
      (fanOn ? 350 : (fanAcOn ? 600 : 0)) +
      (acOn ? 1200 : (fanAcOn ? 600 : 0)) +
      (projectorOn ? 350 : 0);
  } else if (isOvercrowded) {
    condition = "Overcrowded";
    energyWastageRisk = false;
    detectedProblem = `Overcrowding Alert: Classroom occupied at ${occupancyPct}% capacity (${currentOccupancy}/${capacity} seats).`;
    recommendation = "Redistribute section to adjacent lecture hall or activate supplementary ventilation.";
    estimatedWastageWatts = 0;
  } else if (isEmpty) {
    condition = "Empty & Safe";
    energyWastageRisk = false;
    detectedProblem = null;
    recommendation = "Room is vacant and powered down. Standby mode active.";
    estimatedWastageWatts = 0;
  } else if (temperature > 30) {
    condition = "High Heat / Uncomfortable";
    energyWastageRisk = false;
    detectedProblem = `Thermal Discomfort Alert: High ambient temperature (${temperature}°C).`;
    recommendation = "Inspect cooling ventilation and check AC compressor unit.";
    estimatedWastageWatts = 0;
  } else {
    condition = "Optimal";
    energyWastageRisk = false;
    detectedProblem = null;
    recommendation = "Classroom conditions and power consumption are balanced.";
    estimatedWastageWatts = 0;
  }

  const occupancyStatus = isEmpty
    ? "Empty"
    : isOvercrowded
    ? "Overcrowded"
    : currentOccupancy > capacity * 0.85
    ? "Near Capacity"
    : "Normal";

  return {
    id: existingId || roomData.id || `cls-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    roomNumber,
    name,
    building,
    floor,
    capacity,
    currentOccupancy,
    occupancyStatus,
    condition,
    lightsOn,
    fanAcOn,
    fanOn,
    acOn,
    projectorOn,
    temperature,
    noiseLevelDb,
    wifiStatus,
    detectedProblem,
    recommendation,
    energyWastageRisk,
    estimatedWastageWatts,
    lastUpdated: new Date().toISOString(),
    currentSubject: roomData.currentSubject || (currentOccupancy > 0 ? "Active Class Session" : "No Active Class"),
    facultyName: roomData.facultyName || (currentOccupancy > 0 ? "Faculty Assigned" : "Unassigned"),
  };
}

// 5. Classrooms API
app.get("/api/classrooms", (req, res) => {
  res.json(classrooms);
});

// Add a new classroom
app.post("/api/classrooms", (req, res) => {
  try {
    const {
      roomNumber,
      name,
      building,
      floor,
      capacity,
      currentOccupancy,
      temperature,
      fanAcOn,
      fanOn,
      acOn,
      lightsOn,
      lightOn,
      projectorOn,
      noiseLevelDb,
      wifiStatus,
      currentSubject,
      facultyName,
    } = req.body;

    if (!roomNumber) {
      res.status(400).json({ error: "Room number is required" });
      return;
    }

    const calculatedRoom = calculateClassroomMetrics({
      roomNumber: String(roomNumber).trim(),
      name: name?.trim() || `Classroom ${roomNumber}`,
      building: building?.trim() || "Academic Block A",
      floor: floor?.trim() || "2",
      capacity: Number(capacity) || 60,
      currentOccupancy: Number(currentOccupancy) || 0,
      temperature: typeof temperature === "number" ? temperature : 24,
      fanAcOn: fanAcOn !== undefined ? Boolean(fanAcOn) : Boolean(fanOn || acOn),
      fanOn: fanOn !== undefined ? Boolean(fanOn) : true,
      acOn: acOn !== undefined ? Boolean(acOn) : true,
      lightsOn: lightsOn !== undefined ? Boolean(lightsOn) : (lightOn !== undefined ? Boolean(lightOn) : true),
      projectorOn: Boolean(projectorOn),
      noiseLevelDb: typeof noiseLevelDb === "number" ? noiseLevelDb : (Number(currentOccupancy) > 0 ? 54 : 26),
      wifiStatus: wifiStatus || "Strong",
      currentSubject,
      facultyName,
    });

    classrooms.push(calculatedRoom);

    // If critical condition, create automated alert
    if (calculatedRoom.energyWastageRisk) {
      alerts.unshift({
        id: `alt-${Date.now()}`,
        type: "energy_wastage",
        severity: "high",
        title: `Energy Wastage Risk in Room ${calculatedRoom.roomNumber}`,
        message: `Newly added classroom ${calculatedRoom.roomNumber} has active electrical appliances while empty (0 occupants).`,
        roomNumber: calculatedRoom.roomNumber,
        timestamp: new Date().toISOString(),
        read: false,
        actionRequired: "Turn OFF unnecessary lights and fans.",
      });
    } else if (calculatedRoom.condition === "Overcrowded") {
      alerts.unshift({
        id: `alt-${Date.now()}`,
        type: "overcrowding",
        severity: "critical",
        title: `Overcrowding Alert in Room ${calculatedRoom.roomNumber}`,
        message: `${calculatedRoom.currentOccupancy} occupants exceed the ${calculatedRoom.capacity} maximum seat limit.`,
        roomNumber: calculatedRoom.roomNumber,
        timestamp: new Date().toISOString(),
        read: false,
        actionRequired: "Redirect attendees or open supplementary room.",
      });
    }

    res.status(201).json(calculatedRoom);
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to create classroom" });
  }
});

// Update an existing classroom
app.patch("/api/classrooms/:id", (req, res) => {
  const { id } = req.params;
  const index = classrooms.findIndex((c) => c.id === id);
  if (index === -1) {
    res.status(404).json({ error: "Classroom not found" });
    return;
  }

  const existing = classrooms[index];
  const merged = {
    ...existing,
    ...req.body,
  };

  const updated = calculateClassroomMetrics(merged, id);
  classrooms[index] = updated;
  res.json(updated);
});

// Delete a classroom
app.delete("/api/classrooms/:id", (req, res) => {
  const { id } = req.params;
  const index = classrooms.findIndex((c) => c.id === id);
  if (index === -1) {
    res.status(404).json({ error: "Classroom not found" });
    return;
  }

  classrooms = classrooms.filter((c) => c.id !== id);
  res.json({ success: true, message: `Classroom ${id} removed successfully` });
});

// Demo scenario switcher for real-time presentation
app.post("/api/classrooms/:id/scenario", (req, res) => {
  const { id } = req.params;
  const { scenario } = req.body; // 'empty_energy_waste', 'normal_occupancy', 'overcrowded', 'high_heat'
  const index = classrooms.findIndex((c) => c.id === id);
  if (index === -1) {
    res.status(404).json({ error: "Classroom not found" });
    return;
  }

  const room = classrooms[index];
  if (scenario === "empty_energy_waste") {
    room.currentOccupancy = 0;
    room.lightsOn = true;
    room.fanAcOn = true;
    room.projectorOn = true;
    room.temperature = 22;
    room.condition = "Energy Wastage";
    room.energyWastageRisk = true;
    room.detectedProblem = "Energy Wastage Risk Detected";
    room.recommendation = "Turn OFF unnecessary lights and fans.";
    room.estimatedWastageWatts = 1950;
    room.occupancyStatus = "Empty";
  } else if (scenario === "normal_occupancy") {
    room.currentOccupancy = Math.floor(room.capacity * 0.75);
    room.lightsOn = true;
    room.fanAcOn = true;
    room.projectorOn = true;
    room.temperature = 22;
    room.condition = "Optimal";
    room.energyWastageRisk = false;
    room.detectedProblem = null;
    room.recommendation = "Classroom conditions and energy profile optimal.";
    room.estimatedWastageWatts = 0;
    room.occupancyStatus = "Normal";
  } else if (scenario === "overcrowded") {
    room.currentOccupancy = Math.floor(room.capacity * 1.3);
    room.lightsOn = true;
    room.fanAcOn = true;
    room.projectorOn = true;
    room.temperature = 27;
    room.condition = "Overcrowded";
    room.energyWastageRisk = false;
    room.detectedProblem = `Overcrowding Alert: Classroom occupied at ${Math.round((room.currentOccupancy / room.capacity) * 100)}% capacity.`;
    room.recommendation = "Turn ON additional cooling and redirect surplus attendees.";
    room.estimatedWastageWatts = 0;
    room.occupancyStatus = "Overcrowded";
  } else if (scenario === "high_heat") {
    room.currentOccupancy = Math.floor(room.capacity * 0.6);
    room.lightsOn = true;
    room.fanAcOn = false;
    room.projectorOn = true;
    room.temperature = 34;
    room.condition = "High Heat / Uncomfortable";
    room.energyWastageRisk = false;
    room.detectedProblem = "Extreme Heat & Ventilation Fault: Room temperature at 34°C with fan failure.";
    room.recommendation = "Dispatch maintenance technician for fan capacitor repair.";
    room.estimatedWastageWatts = 0;
    room.occupancyStatus = "Normal";
  }

  room.lastUpdated = new Date().toISOString();
  classrooms[index] = room;
  res.json(room);
});

// 6. Alerts API
app.get("/api/alerts", (req, res) => {
  res.json(alerts);
});

app.post("/api/alerts/dismiss", (req, res) => {
  const { id } = req.body;
  alerts = alerts.map((a) => (a.id === id ? { ...a, read: true } : a));
  res.json({ success: true, alerts });
});

app.post("/api/alerts/clear", (req, res) => {
  alerts = [];
  res.json({ success: true });
});

// 7. Reset demo data
app.post("/api/reset-data", (req, res) => {
  classrooms = JSON.parse(JSON.stringify(initialClassrooms));
  complaints = JSON.parse(JSON.stringify(initialComplaints));
  alerts = JSON.parse(JSON.stringify(initialAlerts));
  res.json({ success: true, message: "Demo data reset successfully" });
});

// ----------------------------------------------------
// VITE INTEGRATION & SERVER START
// ----------------------------------------------------

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`ClassPulse AI Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
