import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { supabase } from "@/lib/supabase";
import {
  Presentation as PresentationIcon,
  Plus,
  Trash2,
  ArrowLeft,
  Save,
  Search,
  Loader2,
  Pencil,
  Check,
  X,
  Play,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  Palette,
  LayoutTemplate,
  Sparkles,
  Copy,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import type { Presentation, PresentationData, Slide, SlideLayout } from "@/types/database";
import {
  THEMES,
  TEMPLATES,
  getTheme,
  createFromTemplate,
  createSlide,
  newSlideId,
  parseAiPresentation,
  STOCK_IMAGES,
  type Theme as ThemeType,
} from "@/lib/slides";
import { generateResponse, getAIErrorMessage } from "@/lib/ai";
import { useLanguage } from "@/context/LanguageContext";
import Modal from "@/components/ui/Modal";
import EmptyState from "@/components/ui/EmptyState";

type View = "list" | "editor";

export default function Slides() {
  const { t: tr, lang } = useLanguage();
  const [view, setView] = useState<View>("list");
  const [presentations, setPresentations] = useState<Presentation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newTemplate, setNewTemplate] = useState("blank");
  const [active, setActive] = useState<Presentation | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error } = await supabase
      .from("presentations")
      .select("*")
      .order("updated_at", { ascending: false });
    if (error) setError(error.message);
    else setPresentations((data as Presentation[]) ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCreate() {
    const name = newName.trim() || (lang === "pt-BR" ? "Apresentação sem título" : "Untitled presentation");
    const data = createFromTemplate(newTemplate);
    const { data: row, error } = await supabase
      .from("presentations")
      .insert({ name, data })
      .select()
      .maybeSingle();
    if (error) {
      setError(error.message);
      return;
    }
    const p = row as Presentation;
    setPresentations([p, ...presentations]);
    setCreateOpen(false);
    setNewName("");
    setNewTemplate("blank");
    setActive(p);
    setView("editor");
  }

  async function handleDelete(id: string) {
    const { error } = await supabase.from("presentations").delete().eq("id", id);
    if (error) {
      setError(error.message);
      return;
    }
    setPresentations(presentations.filter((p) => p.id !== id));
  }

  function open(p: Presentation) {
    setActive(p);
    setView("editor");
  }

  async function handleSave(updated: PresentationData, newName?: string) {
    if (!active) return;
    const updates: Record<string, unknown> = { data: updated };
    if (newName !== undefined) updates.name = newName;
    const { data, error } = await supabase
      .from("presentations")
      .update(updates)
      .eq("id", active.id)
      .select()
      .maybeSingle();
    if (error) {
      setError(error.message);
      return;
    }
    if (data) {
      const u = data as Presentation;
      setActive(u);
      setPresentations((prev) => prev.map((p) => (p.id === u.id ? u : p)));
    }
  }

  const filtered = presentations.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase())
  );

  if (view === "editor" && active) {
    return (
      <SlidesEditor
        presentation={active}
        onBack={() => {
          setView("list");
          setActive(null);
          load();
        }}
        onSave={handleSave}
      />
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{tr("slides.title")}</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            {tr("slides.subtitle")}
          </p>
        </div>
        <button onClick={() => setCreateOpen(true)} className="btn-primary">
          <Plus size={18} />
          {tr("slides.new")}
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 text-sm">
          {error}
        </div>
      )}

      <div className="relative max-w-md">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          className="input pl-9 text-sm"
          placeholder={tr("slides.search")}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-28 rounded-2xl bg-gray-100 dark:bg-gray-800 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<PresentationIcon size={28} />}
          title={search ? tr("slides.noResults") : tr("slides.empty")}
          description={search ? (lang === "pt-BR" ? "Tente outro termo de busca." : "Try another search term.") : tr("slides.emptyDesc")}
          action={
            !search ? (
              <button onClick={() => setCreateOpen(true)} className="btn-primary">
                <Plus size={18} />
                {tr("slides.new")}
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((p) => {
            const theme = getTheme(p.data.theme);
            const first = p.data.slides[0];
            return (
              <div
                key={p.id}
                className="card p-4 group hover:shadow-md transition-all animate-slide-up flex flex-col gap-3"
              >
                <div
                  className="flex items-start gap-3 cursor-pointer"
                  onClick={() => open(p)}
                >
                  <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                    style={{ backgroundColor: theme.bgAccent, color: theme.accent }}
                  >
                    <PresentationIcon size={22} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                      {p.name}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {tr("slides.slideCount", { n: p.data.slides.length })} · {theme.label}
                      {first ? ` · ${first.title || (lang === "pt-BR" ? "Sem título" : "Untitled")}` : ""}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all">
                  <button
                    onClick={() => open(p)}
                    className="p-1.5 rounded-lg text-gray-400 hover:text-brand-600 text-xs"
                  >
                    {tr("c.open")}
                  </button>
                  <button
                    onClick={() => handleDelete(p.id)}
                    className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 text-xs ml-auto"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={createOpen}
        onClose={() => {
          setCreateOpen(false);
          setNewName("");
          setNewTemplate("blank");
        }}
        title={tr("slides.modalNew")}
        footer={
          <>
            <button
              onClick={() => {
                setCreateOpen(false);
                setNewName("");
                setNewTemplate("blank");
              }}
              className="btn-secondary"
            >
              {tr("c.cancel")}
            </button>
            <button onClick={handleCreate} className="btn-primary">
              <Plus size={16} />
              {tr("c.create")}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {tr("slides.modalDesc")}
          </p>
          <div>
            <label className="label">{tr("c.name")}</label>
            <input
              className="input"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder={tr("proj.namePlaceholder")}
              autoFocus
              onKeyDown={(e) => {
                if (e.key === "Enter") handleCreate();
              }}
            />
          </div>
          <div>
            <label className="label">{tr("slides.template")}</label>
            <div className="grid sm:grid-cols-2 gap-2">
              {TEMPLATES.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setNewTemplate(t.id)}
                  className={`text-left p-3 rounded-xl border transition-all ${
                    newTemplate === t.id
                      ? "border-brand-500 bg-brand-50 dark:bg-brand-950/30"
                      : "border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600"
                  }`}
                >
                  <p className="text-sm font-medium text-gray-900 dark:text-white">{t.label}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{t.description}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}

// ===================== Editor =====================

interface EditorProps {
  presentation: Presentation;
  onBack: () => void;
  onSave: (data: PresentationData, newName?: string) => Promise<void>;
}

export function SlidesEditor({ presentation, onBack, onSave }: EditorProps) {
  const { t: tr, lang } = useLanguage();
  const [data, setData] = useState<PresentationData>(
    presentation.data?.slides?.length
      ? presentation.data
      : { theme: "azure", template: "blank", slides: [createSlide("title")] }
  );
  const [current, setCurrent] = useState(0);
  const [name, setName] = useState(presentation.name);
  const [renaming, setRenaming] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [dirty, setDirty] = useState(false);
  const [presenting, setPresenting] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiTopic, setAiTopic] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [imageOpen, setImageOpen] = useState(false);

  const theme = getTheme(data.theme);
  const slide = data.slides[current];

  const updateSlide = useCallback(
    (patch: Partial<Slide>) => {
      setData((prev) => {
        const slides = prev.slides.map((s, i) => (i === current ? { ...s, ...patch } : s));
        return { ...prev, slides };
      });
      setDirty(true);
    },
    [current]
  );

  function addSlide(layout: SlideLayout = "title-body") {
    const s = createSlide(layout);
    setData((prev) => {
      const slides = [...prev.slides];
      slides.splice(current + 1, 0, s);
      return { ...prev, slides };
    });
    setCurrent(current + 1);
    setDirty(true);
  }

  function duplicateSlide() {
    const copy: Slide = { ...slide, id: newSlideId() };
    setData((prev) => {
      const slides = [...prev.slides];
      slides.splice(current + 1, 0, copy);
      return { ...prev, slides };
    });
    setCurrent(current + 1);
    setDirty(true);
  }

  function deleteSlide() {
    if (data.slides.length <= 1) return;
    setData((prev) => {
      const slides = prev.slides.filter((_, i) => i !== current);
      return { ...prev, slides };
    });
    setCurrent(Math.max(0, current - 1));
    setDirty(true);
  }

  function moveSlide(dir: -1 | 1) {
    const target = current + dir;
    if (target < 0 || target >= data.slides.length) return;
    setData((prev) => {
      const slides = [...prev.slides];
      [slides[current], slides[target]] = [slides[target], slides[current]];
      return { ...prev, slides };
    });
    setCurrent(target);
    setDirty(true);
  }

  function setTheme(themeId: string) {
    setData((prev) => ({ ...prev, theme: themeId }));
    setDirty(true);
    setThemeOpen(false);
  }

  function setLayout(layout: SlideLayout) {
    updateSlide({ layout });
  }

  async function handleSave() {
    setSaving(true);
    await onSave(data, renaming ? name : undefined);
    setSaving(false);
    setSavedAt(new Date());
    setDirty(false);
    setRenaming(false);
  }

  async function handleGenerateAi() {
    const topic = aiTopic.trim();
    if (!topic) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await generateResponse({
        action: "presentation",
        prompt: topic,
      });
      const parsed = parseAiPresentation(res.content);
      setData(parsed);
      setCurrent(0);
      setDirty(true);
      setAiOpen(false);
      setAiTopic("");
    } catch (err) {
      setAiError(getAIErrorMessage(err));
    } finally {
      setAiLoading(false);
    }
  }

  if (presenting) {
    return (
      <PresentMode
        data={data}
        startIndex={current}
        onExit={() => setPresenting(false)}
      />
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-4">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3 min-w-0">
          <button onClick={onBack} className="btn-secondary shrink-0">
            <ArrowLeft size={18} />
            <span className="hidden sm:inline">{tr("slides.back")}</span>
          </button>
          {renaming ? (
            <div className="flex items-center gap-1">
              <input
                className="input text-lg font-bold py-1 px-2"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSave();
                  if (e.key === "Escape") setRenaming(false);
                }}
              />
              <button
                onClick={() => setRenaming(false)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-900 dark:hover:text-white"
              >
                <X size={16} />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 min-w-0">
              <h1 className="text-xl font-bold text-gray-900 dark:text-white truncate">{name}</h1>
              <button
                onClick={() => setRenaming(true)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-brand-600 transition-all shrink-0"
                aria-label={lang === "pt-BR" ? "Renomear" : "Rename"}
              >
                <Pencil size={16} />
              </button>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <button onClick={() => setAiOpen(true)} className="btn-secondary">
            <Sparkles size={16} />
            <span className="hidden sm:inline">{tr("slides.generateAi")}</span>
          </button>
          <button onClick={() => setPresenting(true)} className="btn-secondary">
            <Play size={16} />
            <span className="hidden sm:inline">{tr("slides.present")}</span>
          </button>
          <button onClick={handleSave} disabled={saving} className="btn-primary">
            {saving ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                {tr("slides.saving")}
              </>
            ) : (
              <>
                <Save size={16} />
                {tr("slides.save")}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Status bar */}
      <div className="flex items-center gap-2 text-xs text-gray-400">
        {dirty ? (
          <span className="text-amber-500">{tr("slides.unsaved")}</span>
        ) : savedAt ? (
          <span className="flex items-center gap-1 text-green-500">
            <Check size={12} />
            {tr("slides.savedAt", { time: savedAt.toLocaleTimeString(lang === "pt-BR" ? "pt-BR" : "en-US") })}
          </span>
        ) : (
          <span>{tr("slides.ready")}</span>
        )}
      </div>

      <div className="grid lg:grid-cols-[180px_1fr] gap-4">
        {/* Slide list */}
        <aside className="space-y-2 lg:max-h-[calc(100vh-16rem)] lg:overflow-y-auto pr-1">
          {data.slides.map((s, i) => (
            <button
              key={s.id}
              onClick={() => setCurrent(i)}
              className={`w-full text-left rounded-lg border p-2 transition-all ${
                i === current
                  ? "border-brand-500 ring-1 ring-brand-500"
                  : "border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600"
              }`}
            >
              <div
                className="rounded h-16 flex items-center justify-center text-[10px] font-semibold mb-1 px-1"
                style={{
                  backgroundColor: theme.bg,
                  color: theme.heading,
                  fontFamily: theme.font,
                }}
              >
                <span className="truncate">{s.title || `${lang === "pt-BR" ? "Slide" : "Slide"} ${i + 1}`}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-gray-400">{i + 1}</span>
                <span className="text-[10px] text-gray-400 capitalize">
                  {s.layout === "title-body" ? tr("slides.layoutBody") : s.layout === "title-bullets" ? tr("slides.layoutBullets") : s.layout === "title-image" ? tr("slides.layoutImage") : tr("slides.layoutTitle")}
                </span>
              </div>
            </button>
          ))}
          <button
            onClick={() => addSlide("title-body")}
            className="w-full rounded-lg border border-dashed border-gray-300 dark:border-gray-600 p-2 text-xs text-gray-500 hover:border-brand-500 hover:text-brand-600 transition-all flex items-center justify-center gap-1"
          >
            <Plus size={14} />
            {tr("slides.newSlide")}
          </button>
        </aside>

        {/* Canvas */}
        <div className="space-y-3">
          {/* Layout + theme controls */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-gray-100 dark:bg-gray-800">
              {(
                [
                  { id: "title", label: tr("slides.layoutTitle") },
                  { id: "title-body", label: tr("slides.layoutBody") },
                  { id: "title-bullets", label: tr("slides.layoutBullets") },
                  { id: "title-image", label: tr("slides.layoutImage") },
                ] as { id: SlideLayout; label: string }[]
              ).map((l) => (
                <button
                  key={l.id}
                  onClick={() => setLayout(l.id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-all ${
                    slide.layout === l.id
                      ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm"
                      : "text-gray-500 hover:text-gray-900 dark:hover:text-white"
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
            <button onClick={() => setThemeOpen(true)} className="btn-secondary !py-1.5 !px-2.5 text-xs">
              <Palette size={14} />
              {tr("slides.theme")}: {theme.label}
            </button>
            <button
              onClick={() => setImageOpen(true)}
              className="btn-secondary !py-1.5 !px-2.5 text-xs"
              disabled={slide.layout !== "title-image"}
            >
              <ImageIcon size={14} />
              {tr("slides.image")}
            </button>
            <div className="ml-auto flex items-center gap-1">
              <button onClick={() => moveSlide(-1)} disabled={current === 0} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-900 dark:hover:text-white disabled:opacity-30">
                <ArrowUp size={16} />
              </button>
              <button
                onClick={() => moveSlide(1)}
                disabled={current === data.slides.length - 1}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-900 dark:hover:text-white disabled:opacity-30"
              >
                <ArrowDown size={16} />
              </button>
              <button onClick={duplicateSlide} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-900 dark:hover:text-white" title={tr("slides.duplicate")}>
                <Copy size={16} />
              </button>
              <button
                onClick={deleteSlide}
                disabled={data.slides.length <= 1}
                className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 disabled:opacity-30"
                title={tr("slides.deleteSlide")}
              >
                <Trash2 size={16} />
              </button>
            </div>
          </div>

          {/* Slide preview */}
          <SlideCanvas
            slide={slide}
            theme={theme}
            onChange={updateSlide}
          />

          <div className="flex items-center justify-between text-xs text-gray-400">
            <span>
              {tr("slides.slideOf", { n: current + 1, total: data.slides.length })}
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrent(Math.max(0, current - 1))}
                disabled={current === 0}
                className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-30"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                onClick={() => setCurrent(Math.min(data.slides.length - 1, current + 1))}
                disabled={current === data.slides.length - 1}
                className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-30"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Theme modal */}
      <Modal open={themeOpen} onClose={() => setThemeOpen(false)} title={lang === "pt-BR" ? "Escolher tema" : "Choose theme"}>
        <div className="grid sm:grid-cols-2 gap-3">
          {THEMES.map((t) => (
            <button
              key={t.id}
              onClick={() => setTheme(t.id)}
              className={`text-left rounded-xl border-2 p-3 transition-all ${
                data.theme === t.id ? "border-brand-500" : "border-gray-200 dark:border-gray-700"
              }`}
            >
              <div className="flex items-center gap-2 mb-2">
                <span className="w-5 h-5 rounded-full border" style={{ backgroundColor: t.accent }} />
                <span className="text-sm font-medium text-gray-900 dark:text-white">{t.label}</span>
              </div>
              <div className="rounded-lg p-2 text-xs" style={{ backgroundColor: t.bg, color: t.text }}>
                <p style={{ color: t.heading }} className="font-semibold">{lang === "pt-BR" ? "Título do slide" : "Slide title"}</p>
                <p style={{ color: t.muted }}>{lang === "pt-BR" ? "Corpo do texto" : "Body text"}</p>
              </div>
            </button>
          ))}
        </div>
      </Modal>

      {/* Image modal */}
      <Modal open={imageOpen} onClose={() => setImageOpen(false)} title={tr("slides.imageModal")}>
        <div className="space-y-3">
          <div>
            <label className="label">{tr("slides.imageUrl")}</label>
            <input
              className="input"
              placeholder="https://…"
              value={slide.image ?? ""}
              onChange={(e) => updateSlide({ image: e.target.value })}
            />
          </div>
          <div>
            <label className="label">{tr("slides.chooseImage")}</label>
            <div className="grid grid-cols-3 gap-2">
              {STOCK_IMAGES.map((url) => (
                <button
                  key={url}
                  onClick={() => updateSlide({ image: url })}
                  className={`rounded-lg overflow-hidden border-2 ${
                    slide.image === url ? "border-brand-500" : "border-transparent"
                  }`}
                >
                  <img src={url} alt="" className="w-full h-16 object-cover" />
                </button>
              ))}
            </div>
          </div>
          {slide.image && (
            <button onClick={() => updateSlide({ image: null })} className="text-xs text-red-500 hover:underline">
              {tr("slides.removeImage")}
            </button>
          )}
        </div>
      </Modal>

      {/* AI modal */}
      <Modal
        open={aiOpen}
        onClose={() => {
          setAiOpen(false);
          setAiError(null);
        }}
        title={tr("slides.aiModal")}
        footer={
          <>
            <button
              onClick={() => {
                setAiOpen(false);
                setAiError(null);
              }}
              className="btn-secondary"
            >
              {tr("c.cancel")}
            </button>
            <button onClick={handleGenerateAi} disabled={aiLoading || !aiTopic.trim()} className="btn-primary">
              {aiLoading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  {tr("slides.aiGenerating")}
                </>
              ) : (
                <>
                  <Sparkles size={16} />
                  {tr("slides.aiGenerate")}
                </>
              )}
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {tr("slides.aiDesc")}
          </p>
          <div>
            <label className="label">{tr("slides.aiTopic")}</label>
            <input
              className="input"
              placeholder={tr("slides.aiTopicPlaceholder")}
              value={aiTopic}
              onChange={(e) => setAiTopic(e.target.value)}
              autoFocus
              onKeyDown={(e) => {
                if (e.key === "Enter") handleGenerateAi();
              }}
            />
          </div>
          {aiError && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 text-sm">
              {aiError}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}

// ===================== Slide canvas =====================

interface CanvasProps {
  slide: Slide;
  theme: ThemeType;
  onChange: (patch: Partial<Slide>) => void;
}

function SlideCanvas({ slide, theme, onChange }: CanvasProps) {
  const { t: tr, lang } = useLanguage();
  const bullets = useMemo(
    () =>
      slide.layout === "title-bullets"
        ? slide.body.split("\n").map((l) => l.replace(/^[-•]\s?/, "").trim()).filter(Boolean)
        : [],
    [slide.layout, slide.body]
  );

  const wrapper: React.CSSProperties = {
    backgroundColor: theme.bg,
    color: theme.text,
    fontFamily: theme.font,
  };
  const titleStyle: React.CSSProperties = {
    color: theme.heading,
    borderBottom: `3px solid ${theme.accent}`,
  };

  return (
    <div
      className="rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden aspect-video w-full"
      style={wrapper}
    >
      <div className="h-full p-[6%] flex flex-col">
        {slide.layout === "title" ? (
          <div className="h-full flex flex-col items-center justify-center text-center gap-2">
            <input
              className="w-full bg-transparent text-center text-3xl sm:text-4xl font-bold outline-none"
              style={{ color: theme.heading }}
              value={slide.title}
              onChange={(e) => onChange({ title: e.target.value })}
              placeholder={tr("slides.titlePlaceholder")}
            />
            <input
              className="w-full max-w-[80%] bg-transparent text-center text-base sm:text-lg outline-none"
              style={{ color: theme.muted }}
              value={slide.body}
              onChange={(e) => onChange({ body: e.target.value })}
              placeholder={tr("slides.subtitlePlaceholder")}
            />
          </div>
        ) : slide.layout === "title-image" ? (
          <div className="h-full flex flex-col gap-3">
            <input
              className="w-full bg-transparent text-2xl sm:text-3xl font-bold outline-none pb-2"
              style={titleStyle}
              value={slide.title}
              onChange={(e) => onChange({ title: e.target.value })}
              placeholder={tr("slides.titlePlaceholder")}
            />
            <div className="flex-1 min-h-0 rounded-lg overflow-hidden bg-black/5 flex items-center justify-center">
              {slide.image ? (
                <img src={slide.image} alt="" className="w-full h-full object-cover" />
              ) : (
                <div className="text-sm" style={{ color: theme.muted }}>
                  {tr("slides.noImage")}
                </div>
              )}
            </div>
          </div>
        ) : slide.layout === "title-bullets" ? (
          <div className="h-full flex flex-col gap-3">
            <input
              className="w-full bg-transparent text-2xl sm:text-3xl font-bold outline-none pb-2"
              style={titleStyle}
              value={slide.title}
              onChange={(e) => onChange({ title: e.target.value })}
              placeholder={tr("slides.titlePlaceholder")}
            />
            <textarea
              className="w-full flex-1 bg-transparent text-base sm:text-lg outline-none resize-none leading-relaxed"
              value={slide.body}
              onChange={(e) => onChange({ body: e.target.value })}
              placeholder={tr("slides.bulletsPlaceholder")}
            />
            <ul className="text-sm opacity-70 space-y-1" style={{ color: theme.muted }}>
              {bullets.slice(0, 3).map((b, i) => (
                <li key={i} className="flex items-center gap-2">
                  <span style={{ color: theme.accent }}>●</span>
                  <span className="truncate">{b}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="h-full flex flex-col gap-3">
            <input
              className="w-full bg-transparent text-2xl sm:text-3xl font-bold outline-none pb-2"
              style={titleStyle}
              value={slide.title}
              onChange={(e) => onChange({ title: e.target.value })}
              placeholder={tr("slides.titlePlaceholder")}
            />
            <textarea
              className="w-full flex-1 bg-transparent text-base sm:text-lg outline-none resize-none leading-relaxed"
              value={slide.body}
              onChange={(e) => onChange({ body: e.target.value })}
              placeholder={tr("slides.bodyPlaceholder")}
            />
          </div>
        )}
      </div>
    </div>
  );
}

// ===================== Present mode =====================

interface PresentProps {
  data: PresentationData;
  startIndex: number;
  onExit: () => void;
}

const PRESENT_W = 1280;
const PRESENT_H = 720;

function PresentMode({ data, startIndex, onExit }: PresentProps) {
  const { lang } = useLanguage();
  const [idx, setIdx] = useState(startIndex);
  const [scale, setScale] = useState(1);
  const [showControls, setShowControls] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);
  const onExitRef = useRef(onExit);
  onExitRef.current = onExit;
  const hideTimer = useRef<number | null>(null);

  const theme = getTheme(data.theme);
  const slide = data.slides[idx];

  const handleExit = useCallback(() => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    onExitRef.current();
  }, []);

  // Enter real browser fullscreen on mount
  useEffect(() => {
    const el = containerRef.current as
      | (HTMLDivElement & {
          webkitRequestFullscreen?: () => Promise<void>;
        })
      | null;
    if (!el) return;
    const req = el.requestFullscreen?.bind(el) ?? el.webkitRequestFullscreen?.bind(el);
    if (req) req().catch(() => {});
  }, []);

  // Keyboard navigation + leave when fullscreen is exited
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        handleExit();
      } else if (e.key === "ArrowRight" || e.key === " " || e.key === "PageDown") {
        e.preventDefault();
        setIdx((i) => Math.min(data.slides.length - 1, i + 1));
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault();
        setIdx((i) => Math.max(0, i - 1));
      }
    }
    function onFsChange() {
      if (!document.fullscreenElement) onExitRef.current();
    }
    window.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onFsChange);
    document.addEventListener("webkitfullscreenchange", onFsChange);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onFsChange);
      document.removeEventListener("webkitfullscreenchange", onFsChange);
    };
  }, [data.slides.length, handleExit]);

  // Scale the 16:9 stage to fill any resolution
  useEffect(() => {
    function update() {
      const el = containerRef.current;
      if (!el) return;
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (w && h) setScale(Math.min(w / PRESENT_W, h / PRESENT_H));
    }
    update();
    const ro = new ResizeObserver(update);
    if (containerRef.current) ro.observe(containerRef.current);
    window.addEventListener("resize", update);
    document.addEventListener("fullscreenchange", update);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", update);
      document.removeEventListener("fullscreenchange", update);
    };
  }, []);

  // Auto-hide controls like Google Slides
  const revealControls = useCallback(() => {
    setShowControls(true);
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setShowControls(false), 2500);
  }, []);

  useEffect(() => {
    revealControls();
    return () => {
      if (hideTimer.current) window.clearTimeout(hideTimer.current);
    };
  }, [revealControls]);

  const bullets = useMemo(
    () =>
      slide.layout === "title-bullets"
        ? slide.body.split("\n").map((l) => l.replace(/^[-•]\s?/, "").trim()).filter(Boolean)
        : [],
    [slide]
  );

  const goNext = () => setIdx((i) => Math.min(data.slides.length - 1, i + 1));
  const goPrev = () => setIdx((i) => Math.max(0, i - 1));

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-black"
      onMouseMove={revealControls}
      onClick={goNext}
    >
      <div
        style={{
          width: PRESENT_W,
          height: PRESENT_H,
          transform: `scale(${scale})`,
          transformOrigin: "center center",
          backgroundColor: theme.bg,
          color: theme.text,
          fontFamily: theme.font,
          position: "relative",
          boxShadow: "0 0 40px rgba(0,0,0,0.4)",
        }}
      >
        <div className="h-full" style={{ padding: 80 }}>
          {slide.layout === "title" ? (
            <div className="h-full flex flex-col items-center justify-center text-center gap-4">
              <h1 style={{ color: theme.heading, fontSize: 64, fontWeight: 700, lineHeight: 1.1 }}>
                {slide.title}
              </h1>
              {slide.body && (
                <p style={{ color: theme.muted, fontSize: 28 }}>{slide.body}</p>
              )}
            </div>
          ) : slide.layout === "title-image" ? (
            <div className="h-full flex flex-col gap-5">
              <h1
                style={{
                  color: theme.heading,
                  fontSize: 48,
                  fontWeight: 700,
                  paddingBottom: 12,
                  borderBottom: `4px solid ${theme.accent}`,
                }}
              >
                {slide.title}
              </h1>
              <div className="flex-1 min-h-0 rounded-lg overflow-hidden">
                {slide.image ? (
                  <img src={slide.image} alt="" className="w-full h-full object-cover" />
                ) : (
                  <div
                    className="w-full h-full flex items-center justify-center"
                    style={{ color: theme.muted, fontSize: 24 }}
                  >
                    {lang === "pt-BR" ? "Sem imagem" : "No image"}
                  </div>
                )}
              </div>
            </div>
          ) : slide.layout === "title-bullets" ? (
            <div className="h-full flex flex-col gap-8">
              <h1
                style={{
                  color: theme.heading,
                  fontSize: 48,
                  fontWeight: 700,
                  paddingBottom: 12,
                  borderBottom: `4px solid ${theme.accent}`,
                }}
              >
                {slide.title}
              </h1>
              <ul className="space-y-5" style={{ color: theme.text, fontSize: 32, lineHeight: 1.3 }}>
                {bullets.map((b, i) => (
                  <li key={i} className="flex items-start gap-4">
                    <span style={{ color: theme.accent }}>●</span>
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="h-full flex flex-col gap-8">
              <h1
                style={{
                  color: theme.heading,
                  fontSize: 48,
                  fontWeight: 700,
                  paddingBottom: 12,
                  borderBottom: `4px solid ${theme.accent}`,
                }}
              >
                {slide.title}
              </h1>
              <p style={{ fontSize: 28, lineHeight: 1.5, whiteSpace: "pre-wrap" }}>{slide.body}</p>
            </div>
          )}
        </div>
      </div>

      {/* Controls (auto-hide, click stops propagation) */}
      <div
        onClick={(e) => e.stopPropagation()}
        className={`absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-2 transition-opacity duration-300 ${
          showControls ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
      >
        <button
          onClick={goPrev}
          disabled={idx === 0}
          className="p-2.5 rounded-full bg-white/15 text-white backdrop-blur disabled:opacity-30 hover:bg-white/25"
          title={lang === "pt-BR" ? "Anterior" : "Previous"}
        >
          <ChevronLeft size={22} />
        </button>
        <span className="text-sm text-white bg-white/15 backdrop-blur px-3.5 py-1.5 rounded-full">
          {idx + 1} / {data.slides.length}
        </span>
        <button
          onClick={goNext}
          disabled={idx === data.slides.length - 1}
          className="p-2.5 rounded-full bg-white/15 text-white backdrop-blur disabled:opacity-30 hover:bg-white/25"
          title={lang === "pt-BR" ? "Próximo" : "Next"}
        >
          <ChevronRight size={22} />
        </button>
        <button
          onClick={handleExit}
          className="ml-2 p-2.5 rounded-full bg-white/15 text-white backdrop-blur hover:bg-white/25"
          title={lang === "pt-BR" ? "Sair (Esc)" : "Exit (Esc)"}
        >
          <X size={22} />
        </button>
      </div>
    </div>
  );
}
