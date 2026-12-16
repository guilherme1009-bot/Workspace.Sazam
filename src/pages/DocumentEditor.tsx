import { useEffect, useState, useRef, useCallback } from "react";
import { useParams, Link as RouterLink } from "react-router-dom";
import { useEditor } from "@tiptap/react";
import { EditorContent as TiptapEditorContent } from "@tiptap/react";
import type { Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import TextAlign from "@tiptap/extension-text-align";
import Underline from "@tiptap/extension-underline";
import TextStyle from "@tiptap/extension-text-style";
import Color from "@tiptap/extension-color";
import LinkExtension from "@tiptap/extension-link";
import ImageExtension from "@tiptap/extension-image";
import TableExtension from "@tiptap/extension-table";
import TableRowExtension from "@tiptap/extension-table-row";
import TableCellExtension from "@tiptap/extension-table-cell";
import TableHeaderExtension from "@tiptap/extension-table-header";
import Placeholder from "@tiptap/extension-placeholder";
import Highlight from "@tiptap/extension-highlight";
import { marked } from "marked";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/context/AuthContext";
import type { Document, DocumentVersion } from "@/types/database";
import EditorToolbar from "@/components/editor/EditorToolbar";
import { FontSize } from "@/components/editor/FontSize";
import ElisaAIPanel from "@/components/editor/ElisaAIPanel";
import {
  ArrowLeft,
  Save,
  Share2,
  History,
  Download,
  Printer,
  ZoomIn,
  ZoomOut,
  FileText,
  FolderOpen,
  Clock,
  Star,
  Trash2,
  Sparkles,
  Check,
  Loader2,
  X,
  RotateCcw,
} from "lucide-react";

const FOLDERS = [
  { id: "meus", label: "Meus documentos", icon: FileText },
  { id: "recentes", label: "Recentes", icon: Clock },
  { id: "favoritos", label: "Favoritos", icon: Star },
  { id: "compartilhados", label: "Compartilhados", icon: Share2 },
  { id: "modelos", label: "Modelos", icon: FolderOpen },
  { id: "lixeira", label: "Lixeira", icon: Trash2 },
];

const ZOOM_LEVELS = [50, 75, 100, 125, 150, 200];

export default function DocumentEditor() {
  const { id } = useParams<{ id: string }>();
  const { profile } = useAuth();
  const [doc, setDoc] = useState<Document | null>(null);
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [leftSidebarOpen, setLeftSidebarOpen] = useState(true);
  const [rightSidebarOpen, setRightSidebarOpen] = useState(true);
  const [zoom, setZoom] = useState(100);
  const [showRulers, setShowRulers] = useState(true);
  const [showHistory, setShowHistory] = useState(false);
  const [versions, setVersions] = useState<DocumentVersion[]>([]);
  const [docList, setDocList] = useState<Document[]>([]);
  const [activeFolder, setActiveFolder] = useState("meus");
  const [wordCount, setWordCount] = useState(0);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const versionTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
      }),
      Underline,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      TextStyle,
      FontSize,
      Color,
      LinkExtension.configure({ openOnClick: false, HTMLAttributes: { class: "text-brand-600 underline" } }),
      ImageExtension.configure({ inline: false }),
      TableExtension.configure({ resizable: true }),
      TableRowExtension,
      TableCellExtension,
      TableHeaderExtension,
      Highlight.configure({ multicolor: false }),
      Placeholder.configure({ placeholder: "Comece a escrever ou peça ajuda à Elisa AI…" }),
    ],
    content: "",
    onUpdate: ({ editor: ed }) => {
      const text = ed.getText();
      setWordCount(text.trim() ? text.trim().split(/\s+/).length : 0);
      scheduleSave(ed.getHTML());
    },
    editorProps: {
      attributes: {
        class: "prose-sazam-editor outline-none min-h-full",
      },
    },
  });

  // Load document
  useEffect(() => {
    if (!id) return;
    let active = true;
    (async () => {
      const { data } = await supabase.from("documents").select("*").eq("id", id).maybeSingle();
      if (!active) return;
      const d = data as Document | null;
      setDoc(d);
      setTitle(d?.title ?? "");
      if (editor && d) {
        const html = d.content ? (marked.parse(d.content, { async: false }) as string) : "";
        editor.commands.setContent(html);
        const text = editor.getText();
        setWordCount(text.trim() ? text.trim().split(/\s+/).length : 0);
      }
      setLoading(false);
    })();
    return () => { active = false; };
  }, [id, editor]);

  // Load document list for left sidebar
  const loadDocList = useCallback(async () => {
    let q = supabase.from("documents").select("*").order("updated_at", { ascending: false });
    if (activeFolder === "lixeira") {
      q = q.eq("deleted", true);
    } else if (activeFolder === "favoritos") {
      q = q.eq("favorite", true).eq("deleted", false);
    } else {
      q = q.eq("deleted", false);
    }
    const { data } = await q;
    setDocList((data as Document[]) ?? []);
  }, [activeFolder]);

  useEffect(() => {
    loadDocList();
  }, [loadDocList]);

  // Save function
  const scheduleSave = useCallback((html: string) => {
    if (!doc) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    setSaving(true);
    setSaved(false);
    saveTimer.current = setTimeout(async () => {
      const markdown = htmlToMarkdown(html);
      const text = editor?.getText() || "";
      const wc = text.trim() ? text.trim().split(/\s+/).length : 0;
      await supabase
        .from("documents")
        .update({ title, content: markdown, word_count: wc, updated_at: new Date().toISOString() })
        .eq("id", doc.id);
      setSaving(false);
      setSaved(true);
      // Schedule version snapshot every 2 min
      if (versionTimer.current) clearTimeout(versionTimer.current);
      versionTimer.current = setTimeout(() => saveVersion(markdown, wc), 120000);
    }, 800);
  }, [doc, title, editor]);

  // Save title changes
  useEffect(() => {
    if (!doc || !editor) return;
    const html = editor.getHTML();
    scheduleSave(html);
  }, [title]); // eslint-disable-line react-hooks/exhaustive-deps

  async function saveVersion(content: string, wc: number) {
    if (!doc) return;
    await supabase.from("document_versions").insert({
      document_id: doc.id,
      title,
      content,
      word_count: wc,
    });
  }

  async function loadVersions() {
    if (!doc) return;
    const { data } = await supabase
      .from("document_versions")
      .select("*")
      .eq("document_id", doc.id)
      .order("created_at", { ascending: false })
      .limit(20);
    setVersions((data as DocumentVersion[]) ?? []);
    setShowHistory(true);
  }

  async function restoreVersion(v: DocumentVersion) {
    if (!editor) return;
    const html = v.content ? (marked.parse(v.content, { async: false }) as string) : "";
    editor.commands.setContent(html);
    setTitle(v.title);
    setShowHistory(false);
  }

  function handleInsertContent(html: string) {
    if (!editor) return;
    editor.chain().focus().insertContent(html).run();
  }

  function handleReplaceSelection(html: string) {
    if (!editor) return;
    editor.chain().focus().deleteSelection().insertContent(html).run();
  }

  function exportDocument(format: "md" | "html") {
    if (!editor) return;
    let content = "";
    let mime = "";
    let ext = "";
    if (format === "md") {
      content = htmlToMarkdown(editor.getHTML());
      mime = "text/markdown";
      ext = "md";
    } else {
      content = `<html><head><meta charset="utf-8"><title>${title}</title><style>body{font-family:Inter,sans-serif;max-width:800px;margin:40px auto;padding:20px;color:#111}h1{font-size:28px}h2{font-size:22px}h3{font-size:18px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ddd;padding:8px}img{max-width:100%}blockquote{border-left:3px solid #3366ff;padding-left:16px;color:#555;margin-left:0}</style></head><body>${editor.getHTML()}</body></html>`;
      mime = "text/html";
      ext = "html";
    }
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${title || "documento"}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function printDocument() {
    if (!editor) return;
    const printWin = window.open("", "_blank");
    if (!printWin) return;
    printWin.document.write(`<html><head><meta charset="utf-8"><title>${title}</title><style>@page{margin:2cm}body{font-family:Inter,sans-serif;color:#111;line-height:1.6}h1{font-size:28px}h2{font-size:22px}h3{font-size:18px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ddd;padding:8px}img{max-width:100%}blockquote{border-left:3px solid #3366ff;padding-left:16px;color:#555}ul,ol{padding-left:20px}a{color:#3366ff}</style></head><body>${editor.getHTML()}</body></html>`);
    printWin.document.close();
    printWin.focus();
    setTimeout(() => printWin.print(), 300);
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-3 border-brand-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-gray-500">Carregando documento…</p>
        </div>
      </div>
    );
  }

  if (!doc) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950">
        <div className="text-center">
          <p className="text-gray-500 mb-4">Documento não encontrado.</p>
          <RouterLink to="/documents" className="btn-primary">Voltar para Documentos</RouterLink>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-100 dark:bg-gray-950 overflow-hidden">
      {/* Left sidebar — document navigation */}
      {leftSidebarOpen && (
        <aside className="w-56 shrink-0 flex flex-col border-r border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900">
          <div className="flex items-center gap-3 px-4 h-14 border-b border-gray-200 dark:border-gray-800 shrink-0">
            <div className="w-7 h-7 rounded-lg bg-brand-600 flex items-center justify-center shrink-0">
              <svg width="16" height="16" viewBox="0 0 32 32" fill="none">
                <path d="M9 22V10h4.5c2.5 0 4 1.4 4 3.5 0 1.5-.8 2.5-2 3 1.5.4 2.5 1.6 2.5 3.3 0 2.3-1.6 4.2-4.3 4.2H9z" fill="white"/>
                <circle cx="23" cy="11" r="2" fill="white"/>
              </svg>
            </div>
            <div className="overflow-hidden">
              <p className="font-semibold text-xs text-gray-900 dark:text-white leading-tight">Sazam</p>
              <p className="text-[10px] text-gray-400 leading-tight">Documentos</p>
            </div>
          </div>

          <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-1">
            {FOLDERS.map((f) => (
              <button
                key={f.id}
                onClick={() => setActiveFolder(f.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                  activeFolder === f.id
                    ? "bg-brand-50 dark:bg-brand-950/30 text-brand-700 dark:text-brand-300"
                    : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
                }`}
              >
                <f.icon size={15} className="shrink-0" />
                <span className="truncate">{f.label}</span>
              </button>
            ))}

            <div className="pt-3 pb-1 px-3">
              <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Documentos</p>
            </div>

            <div className="space-y-0.5">
              {docList.length === 0 ? (
                <p className="text-xs text-gray-400 px-3 py-2">Nenhum documento.</p>
              ) : (
                docList.slice(0, 15).map((d) => (
                  <RouterLink
                    key={d.id}
                    to={`/documents/${d.id}`}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs transition-all ${
                      d.id === id
                        ? "bg-brand-50 dark:bg-brand-950/30 text-brand-700 dark:text-brand-300 font-medium"
                        : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
                    }`}
                  >
                    <FileText size={13} className="shrink-0" />
                    <span className="truncate">{d.title}</span>
                  </RouterLink>
                ))
              )}
            </div>
          </nav>

          <div className="px-2 py-2 border-t border-gray-200 dark:border-gray-800">
            <RouterLink to="/documents" className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all">
              <ArrowLeft size={15} />
              Voltar à lista
            </RouterLink>
          </div>
        </aside>
      )}

      {/* Main editor area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="h-14 shrink-0 border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 flex items-center px-3 gap-2">
          <button
            onClick={() => setLeftSidebarOpen(!leftSidebarOpen)}
            className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all"
            title={leftSidebarOpen ? "Recolher painel" : "Expandir painel"}
          >
            <FolderOpen size={16} />
          </button>

          {/* Logo */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="w-7 h-7 rounded-lg bg-brand-600 flex items-center justify-center">
              <svg width="15" height="15" viewBox="0 0 32 32" fill="none">
                <path d="M9 22V10h4.5c2.5 0 4 1.4 4 3.5 0 1.5-.8 2.5-2 3 1.5.4 2.5 1.6 2.5 3.3 0 2.3-1.6 4.2-4.3 4.2H9z" fill="white"/>
                <circle cx="23" cy="11" r="2" fill="white"/>
              </svg>
            </div>
          </div>

          {/* Title */}
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Documento sem título"
            className="flex-1 min-w-0 text-sm font-medium bg-transparent focus:outline-none text-gray-900 dark:text-white placeholder-gray-300 dark:placeholder-gray-600"
          />

          {/* Save status */}
          <div className="flex items-center gap-1.5 shrink-0">
            {saving ? (
              <span className="text-xs text-gray-400 flex items-center gap-1">
                <Loader2 size={12} className="animate-spin" /> Salvando…
              </span>
            ) : saved ? (
              <span className="text-xs text-green-500 flex items-center gap-1">
                <Check size={12} /> Salvo automaticamente
              </span>
            ) : null}
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-0.5 shrink-0">
            <button onClick={() => exportDocument("md")} className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all" title="Exportar">
              <Download size={16} />
            </button>
            <button onClick={printDocument} className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all" title="Imprimir">
              <Printer size={16} />
            </button>
            <button onClick={loadVersions} className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all" title="Histórico">
              <History size={16} />
            </button>
            <button className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all" title="Compartilhar">
              <Share2 size={16} />
            </button>
            <div className="w-px h-5 bg-gray-200 dark:bg-gray-700 mx-1" />
            <button
              onClick={() => setRightSidebarOpen(!rightSidebarOpen)}
              className={`p-2 rounded-lg transition-all ${
                rightSidebarOpen
                  ? "bg-brand-50 dark:bg-brand-950/30 text-brand-700 dark:text-brand-300"
                  : "text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
              }`}
              title="Elisa AI"
            >
              <Sparkles size={16} />
            </button>
          </div>
        </header>

        {/* Formatting toolbar */}
        <EditorToolbar editor={editor} />

        {/* Rulers + Page area */}
        <div className="flex-1 overflow-auto bg-gray-100 dark:bg-gray-950 relative">
          {/* Rulers */}
          {showRulers && (
            <>
              {/* Horizontal ruler */}
              <div className="sticky top-0 z-10 h-6 bg-gray-200 dark:bg-gray-800 border-b border-gray-300 dark:border-gray-700 flex">
                <div className="w-16 shrink-0 border-r border-gray-300 dark:border-gray-700" />
                <div
              className="flex-1 flex relative"
              style={{ transform: `scale(${zoom / 100})`, transformOrigin: "top left" }}
            >
              {[...Array(20)].map((_, i) => (
                <div key={i} className="flex-1 border-l border-gray-400 dark:border-gray-600 relative flex items-end pb-0.5">
                  <span className="text-[8px] text-gray-500 ml-0.5">{i + 1}</span>
                </div>
              ))}
            </div>
              </div>
            </>
          )}

          {/* Toolbar row for zoom/rulers */}
          <div className="sticky top-6 z-10 flex items-center gap-2 px-4 py-1.5 bg-gray-50/80 dark:bg-gray-900/80 backdrop-blur-sm border-b border-gray-200 dark:border-gray-800 text-xs">
            <button
              onClick={() => setShowRulers(!showRulers)}
              className="text-gray-500 hover:text-gray-900 dark:hover:text-white flex items-center gap-1"
            >
              <span className="w-3 h-3 rounded-sm border border-gray-400" />
              Réguas
            </button>
            <div className="flex-1" />
            <button
              onClick={() => setZoom(Math.max(ZOOM_LEVELS[0], zoom - 25))}
              className="p-1 rounded text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-700"
            >
              <ZoomOut size={13} />
            </button>
            <span className="text-gray-500 w-10 text-center">{zoom}%</span>
            <button
              onClick={() => setZoom(Math.min(ZOOM_LEVELS[ZOOM_LEVELS.length - 1], zoom + 25))}
              className="p-1 rounded text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-700"
            >
              <ZoomIn size={13} />
            </button>
          </div>

          {/* A4 page */}
          <div className="flex justify-center py-8 px-4">
            <div
              className="bg-white shadow-lg rounded-sm transition-all duration-200"
              style={{
                width: "210mm",
                minHeight: "297mm",
                maxWidth: "210mm",
                padding: "25mm 20mm",
                transform: `scale(${zoom / 100})`,
                transformOrigin: "top center",
              }}
            >
              <div
                className="min-h-[247mm] text-gray-900"
                onClick={() => editor?.commands.focus()}
              >
                <TiptapEditorContent editor={editor} />
              </div>
            </div>
          </div>
        </div>

        {/* Status bar */}
        <footer className="h-7 shrink-0 border-t border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 flex items-center px-4 gap-4 text-[11px] text-gray-500">
          <span>{wordCount} palavras</span>
          <span>·</span>
          <span>PDF · DOCX · ODT compatível</span>
          <div className="flex-1" />
          <span>{profile?.full_name || "Usuário"}</span>
        </footer>
      </div>

      {/* Right sidebar — Elisa AI */}
      {rightSidebarOpen && (
        <aside className="w-72 shrink-0 border-l border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 relative overflow-hidden">
          <ElisaAIPanel
            editor={editor}
            documentTitle={title}
            fullContent={editor?.getText() || ""}
            onInsertContent={handleInsertContent}
            onReplaceSelection={handleReplaceSelection}
          />
        </aside>
      )}

      {/* History modal */}
      {showHistory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="absolute inset-0 bg-black/20 dark:bg-black/50 backdrop-blur-sm" onClick={() => setShowHistory(false)} />
          <div className="relative w-full max-w-lg card shadow-2xl animate-slide-up max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 dark:border-gray-800 shrink-0">
              <div className="flex items-center gap-2">
                <History size={18} className="text-brand-500" />
                <h3 className="font-semibold text-gray-900 dark:text-white">Histórico de versões</h3>
              </div>
              <button onClick={() => setShowHistory(false)} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800 transition-all">
                <X size={18} />
              </button>
            </div>
            <div className="overflow-y-auto p-4 space-y-2 flex-1">
              {versions.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-8">Nenhuma versão salva ainda.</p>
              ) : (
                versions.map((v) => (
                  <div key={v.id} className="card p-3 flex items-center gap-3 hover:shadow-md transition-all">
                    <div className="w-9 h-9 rounded-lg bg-gray-100 dark:bg-gray-800 flex items-center justify-center text-gray-500 shrink-0">
                      <FileText size={16} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{v.title || "Sem título"}</p>
                      <p className="text-xs text-gray-400">
                        {new Date(v.created_at).toLocaleString("pt-BR")} · {v.word_count} palavras
                      </p>
                    </div>
                    <button onClick={() => restoreVersion(v)} className="btn-secondary text-xs py-1.5">
                      <RotateCcw size={13} />
                      Restaurar
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function htmlToMarkdown(html: string): string {
  const tmp = document.createElement("div");
  tmp.innerHTML = html;
  return tmp.innerText || html;
}
