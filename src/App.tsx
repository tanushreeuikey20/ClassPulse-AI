import React, { useState, useEffect } from "react";
import {
  Classroom,
  Complaint,
  AlertItem,
  NavigationTab,
  UserRole,
  ComplaintStatus,
} from "./types";
import {
  fetchClassrooms,
  fetchComplaints,
  fetchAlerts,
  updateComplaintStatus,
  deleteComplaint,
  dismissAlert,
  resetAllData,
  updateClassroomAppliance,
} from "./services/api";
import { Navbar } from "./components/Navbar";
import { Sidebar } from "./components/Sidebar";
import { StudentDashboard } from "./components/StudentDashboard";
import { AdminDashboard } from "./components/AdminDashboard";
import { ClassroomMonitor } from "./components/ClassroomMonitor";
import { SubmitComplaint } from "./components/SubmitComplaint";
import { ComplaintsList } from "./components/ComplaintsList";
import { AnalyticsView } from "./components/AnalyticsView";
import { SettingsView } from "./components/SettingsView";
import { ClassroomManagementView } from "./components/ClassroomManagementView";
import { AlertsDrawer } from "./components/AlertsDrawer";
import { ComplaintDetailModal } from "./components/ComplaintDetailModal";
import { Loader2 } from "lucide-react";

export default function App() {
  const [activeTab, setActiveTab] = useState<NavigationTab>("dashboard");
  const [currentRole, setCurrentRole] = useState<UserRole>("student");

  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Modals & Panels
  const [alertsOpen, setAlertsOpen] = useState<boolean>(false);
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const [isResetting, setIsResetting] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  // Quick report pre-fill state for transition from dashboard to submit
  const [prefilledReport, setPrefilledReport] = useState<{
    text: string;
    room: string;
    category: string;
  }>({
    text: "Room 204 fan is not working and the classroom is very hot.",
    room: "204",
    category: "Fan/AC",
  });

  // Initial Data Load
  const loadData = async () => {
    try {
      const [roomsData, complaintsData, alertsData] = await Promise.all([
        fetchClassrooms(),
        fetchComplaints(),
        fetchAlerts(),
      ]);
      setClassrooms(roomsData);
      setComplaints(complaintsData);
      setAlerts(alertsData);
    } catch (err) {
      console.error("Failed to load ClassPulse AI data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();

    // Auto-refresh simulation telemetry every 10 seconds
    const interval = setInterval(() => {
      loadData();
    }, 10000);

    return () => clearInterval(interval);
  }, []);

  const handleUpdateStatus = async (
    id: string,
    newStatus: ComplaintStatus,
    assignee?: string,
    notes?: string
  ) => {
    try {
      const updated = await updateComplaintStatus(id, newStatus, assignee, notes);
      setComplaints((prev) => prev.map((c) => (c.id === id ? updated : c)));
      if (selectedComplaint && selectedComplaint.id === id) {
        setSelectedComplaint(updated);
      }
    } catch (err) {
      console.error("Failed to update status:", err);
    }
  };

  const handleDeleteComplaint = async (id: string) => {
    try {
      await deleteComplaint(id);
      setComplaints((prev) => prev.filter((c) => c.id !== id));
      if (selectedComplaint && selectedComplaint.id === id) {
        setSelectedComplaint(null);
      }
    } catch (err) {
      console.error("Failed to delete complaint:", err);
    }
  };

  const handleDismissAlert = async (id: string) => {
    try {
      await dismissAlert(id);
      setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, read: true } : a)));
    } catch (err) {
      console.error("Failed to dismiss alert:", err);
    }
  };

  const handleClearAllAlerts = async () => {
    try {
      await fetch("/api/alerts/clear", { method: "POST" });
      setAlerts([]);
    } catch (err) {
      console.error("Failed to clear alerts:", err);
    }
  };

  const handleResetData = async () => {
    setIsResetting(true);
    try {
      await resetAllData();
      await loadData();
    } catch (err) {
      console.error("Failed to reset data:", err);
    } finally {
      setIsResetting(false);
    }
  };

  const handleQuickReport = (text: string, room: string, category: string) => {
    setPrefilledReport({ text, room, category });
    setActiveTab("submit");
  };

  const handleSelectRoomForComplaint = (roomNumber: string) => {
    setPrefilledReport({
      text: `Issue reported in Room ${roomNumber}: `,
      room: roomNumber,
      category: "Fan/AC",
    });
    setActiveTab("submit");
  };

  const handleToggleAppliance = async (
    roomId: string,
    key: "lightsOn" | "fanAcOn" | "projectorOn",
    current: boolean
  ) => {
    try {
      const updated = await updateClassroomAppliance(roomId, {
        [key]: !current,
      });
      setClassrooms((prev) => prev.map((c) => (c.id === roomId ? updated : c)));
    } catch (err) {
      console.error("Failed to toggle appliance:", err);
    }
  };

  const pendingComplaintsCount = complaints.filter((c) => c.status === "Pending").length;
  const activeEnergyRisksCount = classrooms.filter((c) => c.energyWastageRisk).length;

  return (
    <div className="flex min-h-screen flex-col bg-[#F3F4F6] font-sans text-slate-900 antialiased selection:bg-indigo-900 selection:text-white">
      {/* Top Navbar */}
      <Navbar
        currentRole={currentRole}
        setCurrentRole={setCurrentRole}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        alerts={alerts}
        onOpenAlerts={() => setAlertsOpen(true)}
        onResetData={handleResetData}
        isResetting={isResetting}
        onToggleMobileMenu={() => setMobileMenuOpen(true)}
      />

      {/* Main App Layout */}
      <div className="flex flex-1">
        {/* Navigation Sidebar */}
        <Sidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          currentRole={currentRole}
          pendingComplaintsCount={pendingComplaintsCount}
          activeEnergyRisksCount={activeEnergyRisksCount}
          classroomCount={classrooms.length}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        {/* Content Container */}
        <main className="flex-1 overflow-x-hidden p-3 sm:p-5 lg:p-6 max-w-[1600px] w-full mx-auto">
          {loading ? (
            <div className="flex h-96 flex-col items-center justify-center gap-3">
              <Loader2 className="h-7 w-7 animate-spin text-indigo-900" />
              <p className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                Initializing ClassPulse AI Node...
              </p>
            </div>
          ) : (
            <>
              {/* 1. Dashboard Tab */}
              {activeTab === "dashboard" && (
                <>
                  {currentRole === "admin" ? (
                    <AdminDashboard
                      classrooms={classrooms}
                      complaints={complaints}
                      onUpdateStatus={handleUpdateStatus}
                      onSelectComplaint={(c) => setSelectedComplaint(c)}
                      setActiveTab={setActiveTab}
                      onSelectRoomForMonitor={() => setActiveTab("monitor")}
                    />
                  ) : (
                    <StudentDashboard
                      classrooms={classrooms}
                      complaints={complaints}
                      setActiveTab={setActiveTab}
                      onSelectComplaint={(c) => setSelectedComplaint(c)}
                      onQuickReport={handleQuickReport}
                      onToggleAppliance={handleToggleAppliance}
                    />
                  )}
                </>
              )}

              {/* 2. Classroom Monitor Tab */}
              {activeTab === "monitor" && (
                <ClassroomMonitor
                  classrooms={classrooms}
                  onRefresh={loadData}
                  onSelectRoomForComplaint={handleSelectRoomForComplaint}
                  onNavigateToManagement={() => setActiveTab("classrooms")}
                />
              )}

              {/* 3. Manage Classrooms Tab */}
              {activeTab === "classrooms" && (
                <ClassroomManagementView
                  classrooms={classrooms}
                  onRefresh={loadData}
                  setActiveTab={setActiveTab}
                  onSelectRoomForMonitor={(roomNum) => {
                    setActiveTab("monitor");
                  }}
                />
              )}

              {/* 4. Submit Complaint Tab */}
              {activeTab === "submit" && (
                <SubmitComplaint
                  classrooms={classrooms}
                  setActiveTab={setActiveTab}
                  onComplaintCreated={loadData}
                  initialPromptText={prefilledReport.text}
                  initialRoom={prefilledReport.room}
                  initialCategory={prefilledReport.category}
                />
              )}

              {/* 5. Complaints Directory Tab */}
              {activeTab === "complaints" && (
                <ComplaintsList
                  complaints={complaints}
                  currentRole={currentRole}
                  setActiveTab={setActiveTab}
                  onSelectComplaint={(c) => setSelectedComplaint(c)}
                  onUpdateStatus={handleUpdateStatus}
                  onDeleteComplaint={handleDeleteComplaint}
                />
              )}

              {/* 6. Analytics Tab */}
              {activeTab === "analytics" && (
                <AnalyticsView
                  classrooms={classrooms}
                  complaints={complaints}
                />
              )}

              {/* 7. Settings Tab */}
              {activeTab === "settings" && (
                <SettingsView
                  onResetData={handleResetData}
                  isResetting={isResetting}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Alerts Slide-over Drawer */}
      <AlertsDrawer
        isOpen={alertsOpen}
        onClose={() => setAlertsOpen(false)}
        alerts={alerts}
        onDismiss={handleDismissAlert}
        onClearAll={handleClearAllAlerts}
        setActiveTab={setActiveTab}
        onSelectRoomForMonitor={() => {
          setActiveTab("monitor");
          setAlertsOpen(false);
        }}
      />

      {/* Complaint Detail & Triage Modal */}
      <ComplaintDetailModal
        complaint={selectedComplaint}
        onClose={() => setSelectedComplaint(null)}
        onUpdateStatus={handleUpdateStatus}
      />
    </div>
  );
}
