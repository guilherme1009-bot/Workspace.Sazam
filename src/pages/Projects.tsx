import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import { useLanguage } from "@/context/LanguageContext";
import { Plus, FolderKanban, Search, Trash2 } from "lucide-react";
import type { Project } from "@/types/database";
import Modal from "@/components/ui/Modal";
import EmptyState from "@/components/ui/EmptyState";

const COLORS = ["#2563eb", "#7c3aed", "#059669", "#dc2626", "#ea580c", "#0891b2", "#db2777", "#4f46e5"];
const ICONS = ["folder", "code", "book", "briefcase", "rocket", "palette", "music", "graduation"];

export default function Projects() {
  const { t, lang } = useLanguage();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: "", description: "", color: COLORS[0], icon: "folder" });

  useEffect(() => {
    loadProjects();
  }, []);

  async function loadProjects() {
    setLoading(true);
    const { data } = await supabase.from("projects").select("*").order("updated_at", { ascending: false });
    setProjects((data as Project[]) ?? []);
    setLoading(false);
  }

  async function createProject() {
    if (!form.name.trim()) return;
    const { data } = await supabase
      .from("projects")
      .insert({ name: form.name, description: form.description, color: form.color, icon: form.icon })
      .select()
      .maybeSingle();
    if (data) {
      setProjects([data as Project, ...projects]);
      setForm({ name: "", description: "", color: COLORS[0], icon: "folder" });
      setModalOpen(false);
    }
  }

  async function deleteProject(id: string) {
    await supabase.from("projects").delete().eq("id", id);
    setProjects(projects.filter((p) => p.id !== id));
  }

  const filtered = projects.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase())
  );

  const locale = lang === "pt-BR" ? "pt-BR" : "en-US";

  function formatDate(iso: string) {
    const d = new Date(iso);
    const now = new Date();
    const diff = (now.getTime() - d.getTime()) / 1000;
    if (diff < 60) return t("c.now");
    if (diff < 3600) return t("c.minAgo", { n: Math.floor(diff / 60) });
    if (diff < 86400) return t("c.hAgo", { n: Math.floor(diff / 3600) });
    if (diff < 604800) return t("c.dAgo", { n: Math.floor(diff / 86400) });
    return d.toLocaleDateString(locale);
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{t("proj.title")}</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            {t("proj.subtitle")}
          </p>
        </div>
        <button onClick={() => setModalOpen(true)} className="btn-primary">
          <Plus size={18} />
          {t("proj.new")}
        </button>
      </div>

      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          className="input pl-10"
          placeholder={t("proj.search")}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-32 rounded-2xl bg-gray-100 dark:bg-gray-800 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<FolderKanban size={28} />}
          title={search ? t("proj.noResults") : t("proj.createFirst")}
          description={t("proj.emptyDesc")}
          action={
            !search && (
              <button onClick={() => setModalOpen(true)} className="btn-primary">
                <Plus size={18} />
                {t("proj.createBtn")}
              </button>
            )
          }
        />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((p) => (
            <div key={p.id} className="card p-5 group hover:shadow-md transition-all animate-slide-up">
              <div className="flex items-start justify-between mb-3">
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center text-white shrink-0"
                  style={{ backgroundColor: p.color }}
                >
                  <FolderKanban size={20} />
                </div>
                <button
                  onClick={() => deleteProject(p.id)}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 opacity-0 group-hover:opacity-100 transition-all"
                  aria-label={t("c.delete")}
                >
                  <Trash2 size={16} />
                </button>
              </div>
              <Link to={`/projects/${p.id}`}>
                <h3 className="font-semibold text-gray-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
                  {p.name}
                </h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 line-clamp-2">
                  {p.description || t("proj.noDescription")}
                </p>
              </Link>
              <div className="flex items-center gap-2 mt-4">
                <span className={`badge ${p.status === "active" ? "bg-green-100 text-green-700 dark:bg-green-950/40 dark:text-green-400" : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"}`}>
                  {p.status === "active" ? t("proj.active") : t("proj.archived")}
                </span>
                <span className="text-xs text-gray-400 ml-auto">{formatDate(p.updated_at)}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={t("proj.modalNew")}
        footer={
          <>
            <button onClick={() => setModalOpen(false)} className="btn-secondary">{t("c.cancel")}</button>
            <button onClick={createProject} className="btn-primary">{t("c.create")}</button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="label">{t("c.name")}</label>
            <input
              className="input"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder={t("proj.namePlaceholder")}
              autoFocus
            />
          </div>
          <div>
            <label className="label">{t("c.description")}</label>
            <textarea
              className="input min-h-20 resize-none"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder={t("proj.descPlaceholder")}
            />
          </div>
          <div>
            <label className="label">{t("proj.color")}</label>
            <div className="flex flex-wrap gap-2">
              {COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => setForm({ ...form, color: c })}
                  className={`w-8 h-8 rounded-lg transition-all ${form.color === c ? "ring-2 ring-offset-2 ring-gray-400 dark:ring-offset-gray-900 scale-110" : ""}`}
                  style={{ backgroundColor: c }}
                  aria-label={`${t("proj.color")} ${c}`}
                />
              ))}
            </div>
          </div>
          <div>
            <label className="label">{t("proj.icon")}</label>
            <div className="flex flex-wrap gap-2">
              {ICONS.map((ic) => (
                <button
                  key={ic}
                  onClick={() => setForm({ ...form, icon: ic })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${form.icon === ic ? "bg-brand-100 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300" : "bg-gray-100 dark:bg-gray-800 text-gray-500"}`}
                >
                  {ic}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
