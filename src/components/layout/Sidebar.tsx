import { NavLink, Link, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import {
  Home,
  Sparkles,
  FolderKanban,
  FileText,
  StickyNote,
  FolderClosed,
  CheckSquare,
  Calendar,
  Mail,
  Table2,
  Presentation as PresentationIcon,
  Star,
  Trash2,
  Settings as SettingsIcon,
  User,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useState } from "react";

const NAV = [
  { to: "/", key: "nav.home", icon: Home, end: true },
  { to: "/ai", key: "nav.ai", icon: Sparkles },
  { to: "/projects", key: "nav.projects", icon: FolderKanban },
  { to: "/documents", key: "nav.documents", icon: FileText },
  { to: "/notes", key: "nav.notes", icon: StickyNote },
  { to: "/files", key: "nav.files", icon: FolderClosed },
  { to: "/gmail", key: "nav.gmail", icon: Mail },
  { to: "/tasks", key: "nav.tasks", icon: CheckSquare },
  { to: "/calendar", key: "nav.calendar", icon: Calendar },
  { to: "/sheets", key: "nav.sheets", icon: Table2 },
  { to: "/slides", key: "nav.slides", icon: PresentationIcon },
];

const NAV_FOOTER = [
  { to: "/settings", key: "nav.settings", icon: SettingsIcon },
];

interface SidebarProps {
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}

export default function Sidebar({ mobileOpen = false, onMobileClose }: SidebarProps) {
  const { profile } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={`${mobileOpen ? "fixed inset-y-0 left-0 z-50 w-64 shadow-xl" : "hidden"} lg:flex ${collapsed ? "lg:w-16" : "lg:w-60"} shrink-0 flex-col border-r border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 transition-all duration-200 h-screen lg:sticky top-0`}
    >
      {/* Logo */}
      <div className="flex items-center justify-center px-4 h-24 border-b border-gray-200 dark:border-gray-800">
        {collapsed ? (
          <img src="/logoworkspacehorizomtal.svg" alt="Sazam Workspace" className="h-6 w-12 object-contain shrink-0" />
        ) : (
          <img src="/logoworkspacehorizomtal.svg" alt="Sazam Workspace" className="h-10 w-auto max-w-[180px] object-contain" />
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-2 py-4 space-y-1" onClick={onMobileClose}>
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => `nav-item ${isActive ? "nav-item-active" : ""}`}
            title={collapsed ? t(item.key) : undefined}
          >
            <item.icon size={18} className="shrink-0" />
            {!collapsed && <span className="truncate">{t(item.key)}</span>}
          </NavLink>
        ))}

        {!collapsed && (
          <div className="pt-4 pb-2 px-3">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">{t("nav.library")}</p>
          </div>
        )}

        <NavLink to="/favorites" className={({ isActive }) => `nav-item ${isActive ? "nav-item-active" : ""}`} title={collapsed ? t("nav.favorites") : undefined}>
          <Star size={18} className="shrink-0" />
          {!collapsed && <span>{t("nav.favorites")}</span>}
        </NavLink>
        <NavLink to="/trash" className={({ isActive }) => `nav-item ${isActive ? "nav-item-active" : ""}`} title={collapsed ? t("nav.trash") : undefined}>
          <Trash2 size={18} className="shrink-0" />
          {!collapsed && <span>{t("nav.trash")}</span>}
        </NavLink>
      </nav>

      {/* Footer */}
      <div className="px-2 py-3 border-t border-gray-200 dark:border-gray-800 space-y-1">
        {NAV_FOOTER.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => `nav-item ${isActive ? "nav-item-active" : ""}`}
            title={collapsed ? t(item.key) : undefined}
          >
            <item.icon size={18} className="shrink-0" />
            {!collapsed && <span>{t(item.key)}</span>}
          </NavLink>
        ))}

        <Link to="/settings" className="nav-item" title={collapsed ? t("nav.profile") : undefined}>
          <div className="w-6 h-6 rounded-full bg-gray-900 flex items-center justify-center shrink-0">
            <User size={14} className="text-white" />
          </div>
          {!collapsed && (
            <span className="truncate flex-1">{profile?.full_name || t("nav.profile")}</span>
          )}
        </Link>

        <button
          onClick={() => setCollapsed(!collapsed)}
          className="nav-item w-full"
          aria-label={collapsed ? t("nav.expand") : t("nav.collapse")}
        >
          {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
          {!collapsed && <span>{t("nav.collapse")}</span>}
        </button>
      </div>

      {/* Suppress unused location var in build */}
      <span className="hidden">{location.pathname}</span>
    </aside>
  );
}
