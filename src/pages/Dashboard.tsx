import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import {
  Sparkles,
  FolderKanban,
  FileText,
  StickyNote,
  CheckSquare,
  Calendar as CalendarIcon,
  ArrowRight,
  TrendingUp,
  Clock,
} from "lucide-react";
import type { Project, Document, Note, Task, CalendarEvent } from "@/types/database";

export default function Dashboard() {
  const { profile } = useAuth();
  const { t, lang } = useLanguage();
  const [projects, setProjects] = useState<Project[]>([]);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [prompt, setPrompt] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      const [p, d, n, tk, e] = await Promise.all([
        supabase.from("projects").select("*").order("updated_at", { ascending: false }).limit(4),
        supabase.from("documents").select("*").order("updated_at", { ascending: false }).limit(4),
        supabase.from("notes").select("*").order("updated_at", { ascending: false }).limit(4),
        supabase.from("tasks").select("*").order("created_at", { ascending: false }).limit(6),
        supabase.from("events").select("*").order("start_time", { ascending: true }).limit(5),
      ]);
      if (!active) return;
      setProjects(p.data as Project[] ?? []);
      setDocuments(d.data as Document[] ?? []);
      setNotes(n.data as Note[] ?? []);
      setTasks(tk.data as Task[] ?? []);
      setEvents(e.data as CalendarEvent[] ?? []);
      setLoading(false);
    })();
    return () => { active = false; };
  }, []);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? t("dash.greetingMorning") : hour < 18 ? t("dash.greetingAfternoon") : t("dash.greetingEvening");
  const pendingTasks = tasks.filter((tk) => tk.status !== "done");
  const today = new Date().toISOString().slice(0, 10);
  const todayEvents = events.filter((e) => e.start_time.slice(0, 10) === today);

  const locale = lang === "pt-BR" ? "pt-BR" : "en-US";

  function formatDate(iso: string) {
    const d = new Date(iso);
    const now = new Date();
    const diff = (now.getTime() - d.getTime()) / 1000;
    if (diff < 60) return t("c.now");
    if (diff < 3600) return t("c.hAgo", { n: Math.floor(diff / 60) });
    if (diff < 86400) return t("c.hAgo", { n: Math.floor(diff / 3600) });
    if (diff < 604800) return t("c.dAgo", { n: Math.floor(diff / 86400) });
    return d.toLocaleDateString(locale);
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Hero */}
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            {greeting}, {profile?.full_name?.split(" ")[0] || (lang === "pt-BR" ? "usuário" : "user")}.
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            {t("dash.welcome")}
          </p>
        </div>

        {/* AI prompt */}
        <Link
          to="/ai"
          className="block group"
        >
          <div className="card p-1.5 flex items-center gap-2 hover:border-brand-300 dark:hover:border-brand-700 transition-all">
            <div className="w-10 h-10 rounded-xl bg-gray-900 flex items-center justify-center shrink-0">
              <Sparkles size={20} className="text-white" />
            </div>
            <input
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={t("dash.promptPlaceholder")}
              className="flex-1 bg-transparent px-2 py-2.5 text-sm focus:outline-none text-gray-900 dark:text-white"
              onFocus={(e) => e.target.blur()}
            />
            <div className="btn-primary opacity-90 group-hover:opacity-100">
              <ArrowRight size={16} />
              <span className="hidden sm:inline">{t("dash.askAI")}</span>
            </div>
          </div>
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={<FolderKanban size={20} />} label={t("dash.projects")} value={projects.length} link="/projects" />
        <StatCard icon={<FileText size={20} />} label={t("dash.documents")} value={documents.length} link="/documents" />
        <StatCard icon={<CheckSquare size={20} />} label={t("dash.pendingTasks")} value={pendingTasks.length} link="/tasks" />
        <StatCard icon={<CalendarIcon size={20} />} label={t("dash.eventsToday")} value={todayEvents.length} link="/calendar" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Recent projects */}
        <div className="lg:col-span-2 space-y-6">
          <Section title={t("dash.recentProjects")} link="/projects" icon={<FolderKanban size={18} />} t={t}>
            {loading ? <Skeleton /> : projects.length === 0 ? (
              <EmptyHint text={t("dash.noProjects")} />
            ) : (
              <div className="grid sm:grid-cols-2 gap-3">
                {projects.map((p) => (
                  <Link
                    key={p.id}
                    to={`/projects/${p.id}`}
                    className="card p-4 hover:shadow-md transition-all group"
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0"
                        style={{ backgroundColor: p.color }}
                      >
                        <FolderKanban size={18} />
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium text-sm text-gray-900 dark:text-white truncate group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
                          {p.name}
                        </p>
                        <p className="text-xs text-gray-400">{formatDate(p.updated_at)}</p>
                      </div>
                    </div>
                    {p.description && (
                      <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2">{p.description}</p>
                    )}
                  </Link>
                ))}
              </div>
            )}
          </Section>

          <Section title={t("dash.recentDocs")} link="/documents" icon={<FileText size={18} />} t={t}>
            {loading ? <Skeleton /> : documents.length === 0 ? (
              <EmptyHint text={t("dash.noDocs")} />
            ) : (
              <div className="space-y-2">
                {documents.map((d) => (
                  <Link
                    key={d.id}
                    to={`/documents/${d.id}`}
                    className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800/60 transition-all group"
                  >
                    <FileText size={18} className="text-gray-400 shrink-0" />
                    <span className="flex-1 text-sm text-gray-700 dark:text-gray-200 truncate group-hover:text-brand-600 dark:group-hover:text-brand-400">
                      {d.title}
                    </span>
                    <span className="text-xs text-gray-400">{formatDate(d.updated_at)}</span>
                  </Link>
                ))}
              </div>
            )}
          </Section>
        </div>

        {/* Sidebar content */}
        <div className="space-y-6">
          <Section title={t("dash.pendingTasksSection")} link="/tasks" icon={<Clock size={18} />} t={t}>
            {loading ? <Skeleton /> : pendingTasks.length === 0 ? (
              <EmptyHint text={t("dash.allCaughtUp")} />
            ) : (
              <div className="space-y-2">
                {pendingTasks.slice(0, 5).map((tk) => (
                  <div key={tk.id} className="flex items-center gap-3 p-3 rounded-xl bg-gray-50 dark:bg-gray-800/40">
                    <span className={`badge ${priorityColor(tk.priority)}`}>
                      {t(`tasks.prio_${tk.priority}`)}
                    </span>
                    <span className="flex-1 text-sm text-gray-700 dark:text-gray-200 truncate">{tk.title}</span>
                  </div>
                ))}
              </div>
            )}
          </Section>

          <Section title={t("dash.daySummary")} icon={<TrendingUp size={18} />} t={t}>
            <div className="card p-4 space-y-3">
              <Row label={t("dash.activeProjects")} value={projects.filter((p) => p.status === "active").length} />
              <Row label={t("dash.createdDocs")} value={documents.length} />
              <Row label={t("dash.notes")} value={notes.length} />
              <Row label={t("dash.completedTasks")} value={tasks.filter((tk) => tk.status === "done").length} />
            </div>
          </Section>

          <Section title={t("dash.aiSuggestions")} icon={<Sparkles size={18} />} t={t}>
            <div className="space-y-2">
              {[
                t("dash.sugg1"),
                t("dash.sugg2"),
                t("dash.sugg3"),
              ].map((s) => (
                <Link
                  key={s}
                  to="/ai"
                  className="block p-3 rounded-xl border border-gray-200 bg-white text-sm text-gray-700 hover:border-brand-300 hover:bg-gray-50 transition-all"
                >
                  {s}
                </Link>
              ))}
            </div>
          </Section>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, link }: { icon: React.ReactNode; label: string; value: number; link: string }) {
  return (
    <Link to={link} className="card p-4 hover:shadow-md transition-all group">
      <div className="flex items-center justify-between mb-2">
        <div className="w-10 h-10 rounded-xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center text-gray-500 dark:text-gray-400 group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
          {icon}
        </div>
      </div>
      <p className="text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
      <p className="text-xs text-gray-500 dark:text-gray-400">{label}</p>
    </Link>
  );
}

function Section({ title, link, icon, children, t }: { title: string; link?: string; icon: React.ReactNode; children: React.ReactNode; t: (k: string) => string }) {
  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-semibold text-sm text-gray-900 dark:text-white flex items-center gap-2">
          <span className="text-gray-400">{icon}</span>
          {title}
        </h2>
        {link && (
          <Link to={link} className="text-xs text-brand-600 dark:text-brand-400 font-medium hover:underline">
            {t("dash.viewAll")}
          </Link>
        )}
      </div>
      {children}
    </div>
  );
}

function Row({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm text-gray-500 dark:text-gray-400">{label}</span>
      <span className="text-sm font-semibold text-gray-900 dark:text-white">{value}</span>
    </div>
  );
}

function EmptyHint({ text }: { text: string }) {
  return <p className="text-sm text-gray-400 py-6 text-center">{text}</p>;
}

function Skeleton() {
  return <div className="h-20 rounded-xl bg-gray-100 dark:bg-gray-800 animate-pulse" />;
}

function priorityColor(p: string) {
  switch (p) {
    case "alta": return "bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-400";
    case "media": return "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400";
    default: return "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400";
  }
}
