export type ComplaintCategory =
  | 'Electrical'
  | 'Fan/AC'
  | 'Projector'
  | 'Furniture'
  | 'Cleanliness'
  | 'Water Leakage'
  | 'Wi-Fi/Technical'
  | 'Other';

export type ComplaintPriority = 'Low' | 'Medium' | 'High' | 'Critical';

export type ComplaintStatus = 'Pending' | 'Assigned' | 'In Progress' | 'Resolved';

export type Department =
  | 'Maintenance'
  | 'Electrical Wing'
  | 'IT & AV Support'
  | 'Housekeeping'
  | 'Estate & Civil'
  | 'Administration';

export interface Complaint {
  id: string;
  roomNumber: string;
  category: ComplaintCategory;
  priority: ComplaintPriority;
  department: Department;
  summary: string;
  description: string;
  studentName?: string;
  studentRoll?: string;
  timestamp: string;
  status: ComplaintStatus;
  imageUrl?: string;
  assignedTo?: string;
  technicianNotes?: string;
  resolvedAt?: string;
  aiAnalyzed: boolean;
  aiConfidence?: number;
  energyImpact?: string;
}

export type ClassroomCondition =
  | 'Optimal'
  | 'Energy Wastage'
  | 'Overcrowded'
  | 'Empty & Safe'
  | 'Equipment Fault'
  | 'High Heat / Uncomfortable';

export type OccupancyStatus = 'Empty' | 'Normal' | 'Near Capacity' | 'Overcrowded';

export interface Classroom {
  id: string;
  roomNumber: string;
  name: string;
  building: string;
  floor: string;
  capacity: number;
  currentOccupancy: number;
  occupancyStatus: OccupancyStatus;
  condition: ClassroomCondition;
  lightsOn: boolean;
  fanAcOn: boolean;
  fanOn?: boolean;
  acOn?: boolean;
  projectorOn: boolean;
  temperature: number; // in Celsius
  noiseLevelDb: number; // in decibels
  wifiStatus: 'Strong' | 'Moderate' | 'Weak' | 'Down';
  detectedProblem: string | null;
  recommendation: string | null;
  energyWastageRisk: boolean;
  estimatedWastageWatts: number;
  lastUpdated: string;
  currentSubject?: string;
  facultyName?: string;
  snapshotUrl?: string;
}

export interface AlertItem {
  id: string;
  type: 'critical_complaint' | 'energy_wastage' | 'overcrowding' | 'equipment_fault' | 'general';
  severity: 'critical' | 'high' | 'medium' | 'low';
  title: string;
  message: string;
  roomNumber: string;
  timestamp: string;
  read: boolean;
  actionRequired?: string;
}

export type NavigationTab =
  | 'dashboard'
  | 'monitor'
  | 'classrooms'
  | 'submit'
  | 'complaints'
  | 'analytics'
  | 'settings';

export type UserRole = 'student' | 'admin' | 'faculty';
