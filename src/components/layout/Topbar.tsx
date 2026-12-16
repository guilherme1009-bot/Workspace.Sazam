import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Bell, Command, Menu } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { supabase } from "@/lib/supabase";

interface GlobalSearchResult {
  type: string;
  id: string;
  title: string;
  link: string;
}

interface TopbarProps {
  onMenuOpen?: () => void;
}

export default function Topbar({ onMenuOpen }: TopbarProps) {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GlobalSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
      if (e.key === "Escape") setSearchOpen(false);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  useEffect(() => {
    if (searchOpen && inputRef.current) inputRef.current.focus();
  }, [searchOpen]);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    let active = true;
    setSearching(true);
    (async () => {
      const q = `%${query}%`;
      const [projects, documents, notes, tasks] = await Promise.all([
        supabase.from("projects").select("id, name").ilike("name", q).limit(5),
        supabase.from("documents").select("id, title").ilike("title", q).limit(5),
        supabase.from("notes").select("id, title").ilike("title", q).limit(5),
        supabase.from("tasks").select("id, title").ilike("title", q).limit(5),
      ]);
      if (!active) return;
      const r: GlobalSearchResult[] = [];
      (projects.data ?? []).forEach((p: { id: string; name: string }) =>
        r.push({ type: "project", id: p.id, title: p.name, link: `/projects/${p.id}` })
      );
      (documents.data ?? []).forEach((d: { id: string; title: string }) =>
        r.push({ type: "document", id: d.id, title: d.title, link: `/documents/${d.id}` })
      );
      (notes.data ?? []).forEach((n: { id: string; title: string }) =>
        r.push({ type: "note", id: n.id, title: n.title, link: "/notes" })
      );
      (tasks.data ?? []).forEach((tk: { id: string; title: string }) =>
        r.push({ type: "task", id: tk.id, title: tk.title, link: "/tasks" })
      );
      setResults(r);
      setSearching(false);
    })();
    return () => { active = false; };
  }, [query]);

  return (
    <>
      <header className="h-16 sticky top-0 z-30 glass border-b border-gray-200/60 dark:border-gray-800/60 flex items-center px-3 sm:px-4 gap-2 sm:gap-3">
        <button onClick={onMenuOpen} className="lg:hidden p-2 rounded-lg text-gray-600 hover:bg-gray-100" aria-label="Abrir menu">
          <Menu size={20} />
        </button>
        <div className="flex-1 flex items-center gap-3">
          <button
            onClick={() => setSearchOpen(true)}
            className="flex items-center gap-2 px-3 py-2 rounded-xl bg-gray-50 border border-gray-200 text-gray-400 text-sm hover:bg-gray-100 transition-all w-full max-w-md"
          >
            <Search size={16} />
            <span>{t("top.search")}</span>
            <kbd className="ml-auto hidden sm:flex items-center gap-1 text-xs bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded px-1.5 py-0.5">
              <Command size={11} /> K
            </kbd>
          </button>
        </div>

        <button
          className="p-2 rounded-lg text-gray-500 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800 transition-all relative"
          aria-label={t("top.notifications")}
        >
          <Bell size={18} />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-brand-500 rounded-full" />
        </button>
      </header>

      {/* Search modal */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh] px-4 animate-fade-in">
          <div
            className="absolute inset-0 bg-black/20 dark:bg-black/50 backdrop-blur-sm"
            onClick={() => setSearchOpen(false)}
          />
          <div className="relative w-full max-w-xl card shadow-2xl overflow-hidden">
            <div className="flex items-center gap-3 px-4 border-b border-gray-200 dark:border-gray-800">
              <Search size={18} className="text-gray-400" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("top.searchTitle")}
                className="flex-1 bg-transparent py-4 text-sm focus:outline-none text-gray-900 dark:text-white"
              />
              <kbd className="text-xs text-gray-400">ESC</kbd>
            </div>
            <div className="max-h-80 overflow-y-auto p-2">
              {searching && (
                <p className="text-sm text-gray-400 p-4 text-center">{t("top.searching")}</p>
              )}
              {!searching && query && results.length === 0 && (
                <p className="text-sm text-gray-400 p-4 text-center">{t("top.noResults")}</p>
              )}
              {!searching && !query && (
                <p className="text-sm text-gray-400 p-4 text-center">{t("top.typeToSearch")}</p>
              )}
              {results.map((r) => (
                <button
                  key={`${r.type}-${r.id}`}
                  onClick={() => { navigate(r.link); setSearchOpen(false); setQuery(""); }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 text-left transition-all"
                >
                  <span className="badge bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300">
                    {r.type === "project" ? t("top.typeProject") : r.type === "document" ? t("top.typeDocument") : r.type === "note" ? t("top.typeNote") : t("top.typeTask")}
                  </span>
                  <span className="text-sm text-gray-700 dark:text-gray-200 truncate">{r.title}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
