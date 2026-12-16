import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useLanguage } from "@/context/LanguageContext";
import { Plus, CheckSquare, Trash2, LayoutGrid, List, GripVertical } from "lucide-react";
import type { Task } from "@/types/database";
import Modal from "@/components/ui/Modal";
import EmptyState from "@/components/ui/EmptyState";

const COLUMN_IDS = ["todo", "inprogress", "done"];
const PRIORITIES = ["baixa", "media", "alta"];

export default function Tasks() {
  const { t, lang } = useLanguage();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<"kanban" | "list">("kanban");
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ title: "", description: "", priority: "media", due_date: "", status: "todo" });
  const [dragId, setDragId] = useState<string | null>(null);

  useEffect(() => { loadTasks(); }, []);

  async function loadTasks() {
    setLoading(true);
    const { data } = await supabase.from("tasks").select("*").order("created_at", { ascending: false });
    setTasks((data as Task[]) ?? []);
    setLoading(false);
  }

  async function createTask() {
    if (!form.title.trim()) return;
    const insert: Record<string, unknown> = {
      title: form.title,
      description: form.description,
      priority: form.priority,
      status: form.status,
      due_date: form.due_date || null,
    };
    const { data } = await supabase.from("tasks").insert(insert).select().maybeSingle();
    if (data) {
      setTasks([data as Task, ...tasks]);
      setForm({ title: "", description: "", priority: "media", due_date: "", status: "todo" });
      setModalOpen(false);
    }
  }

  async function updateTask(id: string, patch: Partial<Task>) {
    await supabase.from("tasks").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", id);
    setTasks(tasks.map((tk) => (tk.id === id ? { ...tk, ...patch } : tk)));
  }

  async function deleteTask(id: string) {
    await supabase.from("tasks").delete().eq("id", id);
    setTasks(tasks.filter((tk) => tk.id !== id));
  }

  function onDrop(status: string) {
    if (dragId) {
      updateTask(dragId, { status });
      setDragId(null);
    }
  }

  const locale = lang === "pt-BR" ? "pt-BR" : "en-US";

  function formatDate(iso: string) {
    return new Date(iso).toLocaleDateString(locale, { day: "2-digit", month: "short" });
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{t("tasks.title")}</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{t("tasks.subtitle")}</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex bg-gray-100 dark:bg-gray-800 rounded-xl p-0.5">
            <button onClick={() => setView("kanban")} className={`p-2 rounded-lg transition-all ${view === "kanban" ? "bg-white dark:bg-gray-700 text-brand-600 dark:text-brand-400 shadow-sm" : "text-gray-400"}`} aria-label="Kanban">
              <LayoutGrid size={16} />
            </button>
            <button onClick={() => setView("list")} className={`p-2 rounded-lg transition-all ${view === "list" ? "bg-white dark:bg-gray-700 text-brand-600 dark:text-brand-400 shadow-sm" : "text-gray-400"}`} aria-label="List">
              <List size={16} />
            </button>
          </div>
          <button onClick={() => setModalOpen(true)} className="btn-primary">
            <Plus size={18} />
            {t("tasks.new")}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="grid sm:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => <div key={i} className="h-48 rounded-2xl bg-gray-100 dark:bg-gray-800 animate-pulse" />)}
        </div>
      ) : tasks.length === 0 ? (
        <EmptyState
          icon={<CheckSquare size={28} />}
          title={t("tasks.empty")}
          description={t("tasks.emptyDesc")}
          action={<button onClick={() => setModalOpen(true)} className="btn-primary"><Plus size={18} />{t("tasks.createBtn")}</button>}
        />
      ) : view === "kanban" ? (
        <div className="grid sm:grid-cols-3 gap-4">
          {COLUMN_IDS.map((colId) => {
            const colTasks = tasks.filter((tk) => tk.status === colId);
            return (
              <div
                key={colId}
                className="card p-4 min-h-[50vh]"
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => onDrop(colId)}
              >
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-semibold text-sm text-gray-900 dark:text-white">{t(`tasks.col_${colId}`)}</h2>
                  <span className="badge bg-gray-100 dark:bg-gray-800 text-gray-500">{colTasks.length}</span>
                </div>
                <div className="space-y-2">
                  {colTasks.map((tk) => (
                    <div
                      key={tk.id}
                      draggable
                      onDragStart={() => setDragId(tk.id)}
                      className="p-3 rounded-xl bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700/50 group cursor-grab active:cursor-grabbing hover:shadow-sm transition-all"
                    >
                      <div className="flex items-start gap-2">
                        <GripVertical size={14} className="text-gray-300 dark:text-gray-600 mt-0.5 shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 dark:text-white">{tk.title}</p>
                          {tk.description && <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 line-clamp-2">{tk.description}</p>}
                          <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                            <span className={`badge ${priorityColor(tk.priority)}`}>{t(`tasks.prio_${tk.priority}`)}</span>
                            {tk.due_date && <span className="badge bg-gray-100 dark:bg-gray-800 text-gray-500">{formatDate(tk.due_date)}</span>}
                          </div>
                          {tk.progress > 0 && (
                            <div className="mt-2">
                              <div className="h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                                <div className="h-full bg-brand-500 rounded-full transition-all" style={{ width: `${tk.progress}%` }} />
                              </div>
                            </div>
                          )}
                        </div>
                        <button onClick={() => deleteTask(tk.id)} className="p-1 rounded text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all" aria-label={t("c.delete")}>
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                  {colTasks.length === 0 && <p className="text-xs text-gray-400 text-center py-4">{t("tasks.dropHere")}</p>}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="card divide-y divide-gray-200 dark:divide-gray-800">
          {tasks.map((tk) => (
            <div key={tk.id} className="flex items-center gap-3 p-4 group hover:bg-gray-50 dark:hover:bg-gray-800/40 transition-all">
              <button
                onClick={() => updateTask(tk.id, { status: tk.status === "done" ? "todo" : "done" })}
                className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-all ${
                  tk.status === "done" ? "bg-brand-600 border-brand-600" : "border-gray-300 dark:border-gray-600 hover:border-brand-500"
                }`}
                aria-label={t("tasks.col_done")}
              >
                {tk.status === "done" && <CheckSquare size={12} className="text-white" />}
              </button>
              <div className="flex-1 min-w-0">
                <p className={`text-sm font-medium ${tk.status === "done" ? "text-gray-400 line-through" : "text-gray-900 dark:text-white"}`}>{tk.title}</p>
              </div>
              <span className={`badge ${priorityColor(tk.priority)}`}>{t(`tasks.prio_${tk.priority}`)}</span>
              {tk.due_date && <span className="text-xs text-gray-400 hidden sm:inline">{formatDate(tk.due_date)}</span>}
              <select
                value={tk.status}
                onChange={(e) => updateTask(tk.id, { status: e.target.value })}
                className="text-xs bg-transparent border-0 focus:outline-none text-gray-500 cursor-pointer"
              >
                {COLUMN_IDS.map((c) => <option key={c} value={c}>{t(`tasks.col_${c}`)}</option>)}
              </select>
              <button onClick={() => deleteTask(tk.id)} className="p-1 rounded text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all" aria-label={t("c.delete")}>
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={t("tasks.modalNew")}
        footer={<>
          <button onClick={() => setModalOpen(false)} className="btn-secondary">{t("c.cancel")}</button>
          <button onClick={createTask} className="btn-primary">{t("c.create")}</button>
        </>}
      >
        <div className="space-y-4">
          <div>
            <label className="label">{t("c.title")}</label>
            <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder={t("tasks.taskPlaceholder")} autoFocus />
          </div>
          <div>
            <label className="label">{t("c.description")}</label>
            <textarea className="input min-h-20 resize-none" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">{t("tasks.priority")}</label>
              <select className="input" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                {PRIORITIES.map((p) => <option key={p} value={p}>{t(`tasks.prio_${p}`)}</option>)}
              </select>
            </div>
            <div>
              <label className="label">{t("tasks.dueDate")}</label>
              <input type="date" className="input" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="label">{t("tasks.status")}</label>
            <select className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              {COLUMN_IDS.map((c) => <option key={c} value={c}>{t(`tasks.col_${c}`)}</option>)}
            </select>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function priorityColor(p: string) {
  switch (p) {
    case "alta": return "bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-400";
    case "media": return "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400";
    default: return "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400";
  }
}
