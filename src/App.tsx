import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import type { Lang } from "@/i18n/translations";
import Landing from "@/pages/Landing";
import AuthPage from "@/pages/AuthPage";
import PrivacyPolicy from "@/pages/PrivacyPolicy";
import TermsOfService from "@/pages/TermsOfService";
import AppLayout from "@/components/layout/AppLayout";
import Dashboard from "@/pages/Dashboard";
import Projects from "@/pages/Projects";
import ProjectDetail from "@/pages/ProjectDetail";
import Documents from "@/pages/Documents";
import DocumentEditor from "@/pages/DocumentEditor";
import Notes from "@/pages/Notes";
import Tasks from "@/pages/Tasks";
import AIChat from "@/pages/AIChat";
import Calendar from "@/pages/Calendar";
import Sheets from "@/pages/Sheets";
import Slides from "@/pages/Slides";
import Files from "@/pages/Files";
import Gmail from "@/pages/Gmail";
import Settings from "@/pages/Settings";
import NewPassword from "@/pages/NewPassword";
import AdminGate from "@/components/admin/AdminGate";
import AdminLayout from "@/components/admin/AdminLayout";
import AdminDashboard from "@/pages/admin/AdminDashboard";
import AdminUsers from "@/pages/admin/AdminUsers";
import AdminFiles from "@/pages/admin/AdminFiles";
import AdminActivity from "@/pages/admin/AdminActivity";
import AdminPasswordRequests from "@/pages/admin/AdminPasswordRequests";
import AdminGmailRequests from "@/pages/admin/AdminGmailRequests";

function AdminRoutes() {
  return (
    <AdminGate>
      <Routes>
        <Route element={<AdminLayout />}>
          <Route path="/adm" element={<AdminDashboard />} />
          <Route path="/adm/usuarios" element={<AdminUsers />} />
          <Route path="/adm/arquivos" element={<AdminFiles />} />
          <Route path="/adm/atividade" element={<AdminActivity />} />
          <Route path="/adm/redefinicoes" element={<AdminPasswordRequests />} />
          <Route path="/adm/gmail" element={<AdminGmailRequests />} />
          <Route path="*" element={<Navigate to="/adm" replace />} />
        </Route>
      </Routes>
    </AdminGate>
  );
}

function ProtectedRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/projects" element={<Projects />} />
        <Route path="/projects/:id" element={<ProjectDetail />} />
        <Route path="/documents" element={<Documents />} />
        <Route path="/documents/:id" element={<DocumentEditor />} />
        <Route path="/notes" element={<Notes />} />
        <Route path="/tasks" element={<Tasks />} />
        <Route path="/ai" element={<AIChat />} />
        <Route path="/calendar" element={<Calendar />} />
        <Route path="/sheets" element={<Sheets />} />
        <Route path="/slides" element={<Slides />} />
        <Route path="/files" element={<Files />} />
        <Route path="/gmail" element={<Gmail />} />
        <Route path="/settings" element={<Settings />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  const { session, loading, profile, passwordRecovery } = useAuth();
  const { t, setLang } = useLanguage();
  const location = useLocation();

  useEffect(() => {
    if (profile?.language && (profile.language === "pt-BR" || profile.language === "en-US")) {
      setLang(profile.language as Lang);
    }
  }, [profile?.language, setLang]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-3 border-brand-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-gray-500 dark:text-gray-400">{t("app.loading")}</p>
        </div>
      </div>
    );
  }

  if (passwordRecovery) {
    return <NewPassword />;
  }

  if (location.pathname === "/adm" || location.pathname.startsWith("/adm/")) {
    return <AdminRoutes />;
  }

  if (!session) {
    return (
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/privacidade" element={<PrivacyPolicy />} />
        <Route path="/termos" element={<TermsOfService />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    );
  }

  return <ProtectedRoutes />;
}
