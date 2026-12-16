import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useLanguage } from "@/context/LanguageContext";
import { Plus, StickyNote, Pin, Search, Trash2, Star } from "lucide-react";
import type { Note } from "@/types/database";
import EmptyState from "@/components/ui/EmptyState";

const CATEGORIES = ["geral", "trabalho", "estudo", "ideias", "pessoal"];

export default function Notes() {
  const { t } = useLanguage();
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("todas");
  const [selected, setSelected] = useState<Note | null>(null);

  useEffect(() => { loadNotes(); }, []);

  async function loadNotes() {
    setLoading(true);
    const { data } = await supabase.from("notes").select("*").order("pinned", { ascending: false }).order("updated_at", { ascending: false });
    setNotes((data as Note[]) ?? []);
    setLoading(false);
  }

  async function createNote() {
    const { data } = await supabase.from("notes").insert({ title: t("notes.new"), content: "" }).select().maybeSingle();
    if (data) {
      const n = data as Note;
      setNotes([n, ...notes]);
      setSelected(n);
    }
  }

  async function updateNote(patch: Partial<Note>) {
    if (!selected) return;
    await supabase.from("notes").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", selected.id);
    const updated = { ...selected, ...patch };
    setSelected(updated);
    setNotes(notes.map((n) => (n.id === updated.id ? updated : n)));
  }

  async function deleteNote(id: string) {
    await supabase.from("notes").delete().eq("id", id);
    setNotes(notes.filter((n) => n.id !== id));
    if (selected?.id === id) setSelected(null);
  }

  async function togglePin(n: Note) {
    await supabase.from("notes").update({ pinned: !n.pinned }).eq("id", n.id);
    setNotes(notes.map((x) => (x.id === n.id ? { ...x, pinned: !n.pinned } : x)));
  }

  async function toggleFavorite(n: Note) {
    await supabase.from("notes").update({ favorite: !n.favorite }).eq("id", n.id);
    setNotes(notes.map((x) => (x.id === n.id ? { ...x, favorite: !n.favorite } : x)));
  }

  const filtered = notes
    .filter((n) => activeCategory === "todas" || n.category === activeCategory)
    .filter((n) => n.title.toLowerCase().includes(search.toLowerCase()) || n.content.toLowerCase().includes(search.toLowerCase()));

  const pinned = filtered.filter((n) => n.pinned);
  const others = filtered.filter((n) => !n.pinned);

  const catLabel = (c: string) => c === "todas" ? t("c.all") : t(`notes.cat_${c}`);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{t("notes.title")}</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{t("notes.subtitle")}</p>
        </div>
        <button onClick={createNote} className="btn-primary">
          <Plus size={18} />
          {t("notes.new")}
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            className="input pl-10"
            placeholder={t("notes.search")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-1.5 overflow-x-auto">
          {["todas", ...CATEGORIES].map((c) => (
            <button
              key={c}
              onClick={() => setActiveCategory(c)}
              className={`px-3 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${
                activeCategory === c
                  ? "bg-brand-600 text-white"
                  : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700"
              }`}
            >
              {catLabel(c)}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => <div key={i} className="h-32 rounded-2xl bg-gray-100 dark:bg-gray-800 animate-pulse" />)}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<StickyNote size={28} />}
          title={search ? t("notes.noResults") : t("notes.createFirst")}
          description={t("notes.emptyDesc")}
          action={!search && <button onClick={createNote} className="btn-primary"><Plus size={18} />{t("notes.createBtn")}</button>}
        />
      ) : (
        <div className="space-y-6">
          {pinned.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 flex items-center gap-1">
                <Pin size={12} /> {t("notes.pinned")}
              </p>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {pinned.map((n) => <NoteCard key={n.id} note={n} onClick={() => setSelected(n)} onPin={togglePin} onFav={toggleFavorite} onDelete={deleteNote} t={t} />)}
              </div>
            </div>
          )}
          {others.length > 0 && (
            <div>
              {pinned.length > 0 && <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">{t("notes.others")}</p>}
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {others.map((n) => <NoteCard key={n.id} note={n} onClick={() => setSelected(n)} onPin={togglePin} onFav={toggleFavorite} onDelete={deleteNote} t={t} />)}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Editor drawer */}
      {selected && (
        <div className="fixed inset-0 z-40 flex justify-end animate-fade-in">
          <div className="absolute inset-0 bg-black/20 dark:bg-black/50 backdrop-blur-sm" onClick={() => setSelected(null)} />
          <div className="relative w-full max-w-md h-full bg-white dark:bg-gray-900 border-l border-gray-200 dark:border-gray-800 flex flex-col animate-slide-in">
            <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-800">
              <div className="flex items-center gap-2">
                <button onClick={() => togglePin(selected)} className={`p-1.5 rounded-lg transition-all ${selected.pinned ? "text-brand-600 bg-brand-50 dark:bg-brand-950/30" : "text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"}`}>
                  <Pin size={16} />
                </button>
                <button onClick={() => toggleFavorite(selected)} className={`p-1.5 rounded-lg transition-all ${selected.favorite ? "text-amber-500 bg-amber-50 dark:bg-amber-950/30" : "text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"}`}>
                  <Star size={16} />
                </button>
              </div>
              <div className="flex items-center gap-1">
                <button onClick={() => deleteNote(selected.id)} className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition-all">
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <input
                value={selected.title}
                onChange={(e) => updateNote({ title: e.target.value })}
                className="w-full text-lg font-semibold bg-transparent focus:outline-none text-gray-900 dark:text-white"
              />
              <div>
                <label className="label">{t("notes.category")}</label>
                <select
                  value={selected.category}
                  onChange={(e) => updateNote({ category: e.target.value })}
                  className="input"
                >
                  {CATEGORIES.map((c) => <option key={c} value={c}>{t(`notes.cat_${c}`)}</option>)}
                </select>
              </div>
              <textarea
                value={selected.content}
                onChange={(e) => updateNote({ content: e.target.value })}
                placeholder={t("notes.writePlaceholder")}
                className="w-full min-h-[40vh] bg-transparent focus:outline-none text-sm text-gray-800 dark:text-gray-200 resize-none leading-relaxed"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function NoteCard({ note, onClick, onPin, onFav, onDelete, t }: {
  note: Note;
  onClick: () => void;
  onPin: (n: Note) => void;
  onFav: (n: Note) => void;
  onDelete: (id: string) => void;
  t: (k: string) => string;
}) {
  return (
    <div className="card p-4 group hover:shadow-md transition-all cursor-pointer relative animate-slide-up" onClick={onClick}>
      <div className="flex items-start justify-between mb-2">
        <h3 className="font-medium text-sm text-gray-900 dark:text-white truncate">{note.title}</h3>
        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-all">
          <button onClick={(e) => { e.stopPropagation(); onPin(note); }} className="p-1 rounded text-gray-400 hover:text-brand-600" aria-label="Pin">
            <Pin size={14} />
          </button>
          <button onClick={(e) => { e.stopPropagation(); onFav(note); }} className="p-1 rounded text-gray-400 hover:text-amber-500" aria-label="Favorite">
            <Star size={14} />
          </button>
          <button onClick={(e) => { e.stopPropagation(); onDelete(note.id); }} className="p-1 rounded text-gray-400 hover:text-red-500" aria-label="Delete">
            <Trash2 size={14} />
          </button>
        </div>
      </div>
      <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-3">{note.content || t("notes.noContent")}</p>
      <div className="flex items-center gap-2 mt-3">
        <span className="badge bg-gray-100 dark:bg-gray-800 text-gray-500">{t(`notes.cat_${note.category}`)}</span>
        {note.pinned && <Pin size={12} className="text-brand-500" />}
        {note.favorite && <Star size={12} className="text-amber-500 fill-amber-500" />}
      </div>
    </div>
  );
}
