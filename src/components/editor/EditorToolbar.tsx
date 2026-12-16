import { useState, useRef, useEffect } from "react";
import type { Editor } from "@tiptap/react";
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  List,
  ListOrdered,
  Heading1,
  Heading2,
  Heading3,
  Quote,
  Code,
  Link as LinkIcon,
  Image as ImageIcon,
  Table,
  Undo2,
  Redo2,
  Highlighter,
  Type,
} from "lucide-react";

interface EditorToolbarProps {
  editor: Editor | null;
}

const FONT_SIZES = [
  { label: "Pequena", value: "12px" },
  { label: "Normal", value: "16px" },
  { label: "Média", value: "20px" },
  { label: "Grande", value: "24px" },
  { label: "Muito grande", value: "32px" },
];

const TEXT_COLORS = [
  "#111827", "#374151", "#6b7280", "#ef4444",
  "#f97316", "#f59e0b", "#22c55e", "#3366ff",
  "#8b5cf6", "#ec4899", "#64748b", "#ffffff",
];

export default function EditorToolbar({ editor }: EditorToolbarProps) {
  const [showFontMenu, setShowFontMenu] = useState(false);
  const [showColorMenu, setShowColorMenu] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [showLinkInput, setShowLinkInput] = useState(false);
  const fontRef = useRef<HTMLDivElement>(null);
  const colorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (fontRef.current && !fontRef.current.contains(e.target as Node)) setShowFontMenu(false);
      if (colorRef.current && !colorRef.current.contains(e.target as Node)) setShowColorMenu(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  if (!editor) return null;

  const isActive = (name: string, attrs?: Record<string, unknown>) =>
    editor.isActive(name, attrs);

  const run = (fn: () => void) => {
    fn();
    editor.commands.focus();
  };

  const setLink = () => {
    if (linkUrl) {
      editor.chain().focus().extendMarkRange("link").setLink({ href: linkUrl }).run();
    } else {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
    }
    setShowLinkInput(false);
    setLinkUrl("");
  };

  const addTable = () => {
    editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
  };

  const addImage = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        editor.chain().focus().setImage({ src: reader.result as string }).run();
      };
      reader.readAsDataURL(file);
    };
    input.click();
  };

  const btn = (active: boolean): string =>
    `p-1.5 rounded-lg transition-all ${
      active
        ? "bg-brand-100 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300"
        : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
    }`;

  const Divider = () => <div className="w-px h-6 bg-gray-200 dark:bg-gray-700 mx-1 shrink-0" />;

  return (
    <div className="flex items-center gap-0.5 flex-wrap px-3 py-2 border-b border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/50">
      {/* Undo / Redo */}
      <button onClick={() => run(() => editor.chain().undo().run())} disabled={!editor.can().undo()} className={btn(false)} title="Desfazer">
        <Undo2 size={16} />
      </button>
      <button onClick={() => run(() => editor.chain().redo().run())} disabled={!editor.can().redo()} className={btn(false)} title="Refazer">
        <Redo2 size={16} />
      </button>

      <Divider />

      {/* Headings */}
      <button onClick={() => run(() => editor.chain().toggleHeading({ level: 1 }).run())} className={btn(isActive("heading", { level: 1 }))} title="Título 1">
        <Heading1 size={16} />
      </button>
      <button onClick={() => run(() => editor.chain().toggleHeading({ level: 2 }).run())} className={btn(isActive("heading", { level: 2 }))} title="Título 2">
        <Heading2 size={16} />
      </button>
      <button onClick={() => run(() => editor.chain().toggleHeading({ level: 3 }).run())} className={btn(isActive("heading", { level: 3 }))} title="Título 3">
        <Heading3 size={16} />
      </button>

      <Divider />

      {/* Font size dropdown */}
      <div className="relative" ref={fontRef}>
        <button onClick={() => setShowFontMenu(!showFontMenu)} className={btn(false)} title="Tamanho da fonte">
          <Type size={16} />
        </button>
        {showFontMenu && (
          <div className="absolute top-full left-0 mt-1 w-40 card shadow-xl z-50 py-1 animate-slide-up">
            {FONT_SIZES.map((f) => (
              <button
                key={f.value}
                onClick={() => {
                  editor.chain().focus().setMark("textStyle", { fontSize: f.value }).run();
                  setShowFontMenu(false);
                }}
                className="w-full text-left px-3 py-1.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
                style={{ fontSize: f.value }}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Color dropdown */}
      <div className="relative" ref={colorRef}>
        <button onClick={() => setShowColorMenu(!showColorMenu)} className={btn(false)} title="Cor do texto">
          <div className="flex items-center gap-1">
            <Type size={16} />
            <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: editor.getAttributes("textStyle").color || "#111827" }} />
          </div>
        </button>
        {showColorMenu && (
          <div className="absolute top-full left-0 mt-1 w-44 card shadow-xl z-50 p-2 animate-slide-up">
            <div className="grid grid-cols-6 gap-1.5">
              {TEXT_COLORS.map((color) => (
                <button
                  key={color}
                  onClick={() => {
                    editor.chain().focus().setColor(color).run();
                    setShowColorMenu(false);
                  }}
                  className="w-6 h-6 rounded-md border border-gray-200 dark:border-gray-700 hover:scale-110 transition-transform"
                  style={{ backgroundColor: color }}
                  title={color}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      <Divider />

      {/* Inline formatting */}
      <button onClick={() => run(() => editor.chain().toggleBold().run())} className={btn(isActive("bold"))} title="Negrito (Ctrl+B)">
        <Bold size={16} />
      </button>
      <button onClick={() => run(() => editor.chain().toggleItalic().run())} className={btn(isActive("italic"))} title="Itálico (Ctrl+I)">
        <Italic size={16} />
      </button>
      <button onClick={() => run(() => editor.chain().toggleUnderline().run())} className={btn(isActive("underline"))} title="Sublinhado">
        <Underline size={16} />
      </button>
      <button onClick={() => run(() => editor.chain().toggleStrike().run())} className={btn(isActive("strike"))} title="Tachado">
        <Strikethrough size={16} />
      </button>
      <button onClick={() => run(() => editor.chain().toggleHighlight().run())} className={btn(isActive("highlight"))} title="Destaque">
        <Highlighter size={16} />
      </button>

      <Divider />

      {/* Alignment */}
      <button onClick={() => run(() => editor.chain().setTextAlign("left").run())} className={btn(isActive("textAlign", { textAlign: "left" }))} title="Alinhar à esquerda">
        <AlignLeft size={16} />
      </button>
      <button onClick={() => run(() => editor.chain().setTextAlign("center").run())} className={btn(isActive("textAlign", { textAlign: "center" }))} title="Centralizar">
        <AlignCenter size={16} />
      </button>
      <button onClick={() => run(() => editor.chain().setTextAlign("right").run())} className={btn(isActive("textAlign", { textAlign: "right" }))} title="Alinhar à direita">
        <AlignRight size={16} />
      </button>
      <button onClick={() => run(() => editor.chain().setTextAlign("justify").run())} className={btn(isActive("textAlign", { textAlign: "justify" }))} title="Justificar">
        <AlignJustify size={16} />
      </button>

      <Divider />

      {/* Lists */}
      <button onClick={() => run(() => editor.chain().toggleBulletList().run())} className={btn(isActive("bulletList"))} title="Lista com marcadores">
        <List size={16} />
      </button>
      <button onClick={() => run(() => editor.chain().toggleOrderedList().run())} className={btn(isActive("orderedList"))} title="Lista numerada">
        <ListOrdered size={16} />
      </button>

      <Divider />

      {/* Block elements */}
      <button onClick={() => run(() => editor.chain().toggleBlockquote().run())} className={btn(isActive("blockquote"))} title="Citação">
        <Quote size={16} />
      </button>
      <button onClick={() => run(() => editor.chain().toggleCodeBlock().run())} className={btn(isActive("codeBlock"))} title="Código">
        <Code size={16} />
      </button>

      <Divider />

      {/* Link */}
      <div className="relative">
        <button
          onClick={() => {
            const prev = editor.getAttributes("link").href;
            setLinkUrl(prev || "");
            setShowLinkInput(!showLinkInput);
          }}
          className={btn(isActive("link"))}
          title="Inserir link"
        >
          <LinkIcon size={16} />
        </button>
        {showLinkInput && (
          <div className="absolute top-full left-0 mt-1 w-56 card shadow-xl z-50 p-2 animate-slide-up">
            <input
              type="url"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && setLink()}
              placeholder="https://..."
              className="input text-xs py-1.5"
              autoFocus
            />
            <div className="flex gap-1 mt-1.5">
              <button onClick={setLink} className="btn-primary text-xs py-1 flex-1">Aplicar</button>
              <button onClick={() => { setShowLinkInput(false); setLinkUrl(""); }} className="btn-ghost text-xs py-1">Cancelar</button>
            </div>
          </div>
        )}
      </div>

      {/* Image */}
      <button onClick={addImage} className={btn(false)} title="Inserir imagem">
        <ImageIcon size={16} />
      </button>

      {/* Table */}
      <button onClick={addTable} className={btn(false)} title="Inserir tabela">
        <Table size={16} />
      </button>
    </div>
  );
}
