import { useState } from "react";
import type { Editor } from "@tiptap/react";
import { generateResponse, getAIErrorMessage, type AIAction } from "@/lib/ai";
import { marked } from "marked";
import {
  Sparkles,
  Wand2,
  FileText,
  Check,
  Languages,
  Maximize2,
  PenLine,
  FileSignature,
  Presentation,
  ClipboardList,
  Loader2,
  Copy,
  X,
  AlertCircle,
  RefreshCw,
  Edit3,
} from "lucide-react";

interface ElisaAIPanelProps {
  editor: Editor | null;
  documentTitle: string;
  fullContent: string;
  onInsertContent: (html: string) => void;
  onReplaceSelection: (html: string) => void;
}

interface AIActionItem {
  action: AIAction;
  label: string;
  icon: typeof Wand2;
  desc: string;
  category: "text" | "document";
}

const AI_ACTIONS: AIActionItem[] = [
  { action: "write", label: "Escrever texto", icon: PenLine, desc: "Gera texto sobre qualquer tema", category: "text" },
  { action: "improve", label: "Melhorar texto", icon: Wand2, desc: "Torna o texto mais claro e fluído", category: "text" },
  { action: "correct", label: "Corrigir ortografia", icon: Check, desc: "Corrige erros gramaticais", category: "text" },
  { action: "rewrite", label: "Reescrever", icon: RefreshCw, desc: "Reescreve com palavras diferentes", category: "text" },
  { action: "translate", label: "Traduzir", icon: Languages, desc: "Traduz para inglês", category: "text" },
  { action: "summarize", label: "Resumir", icon: FileText, desc: "Cria um resumo conciso", category: "text" },
  { action: "expand", label: "Expandir", icon: Maximize2, desc: "Adiciona detalhes e contexto", category: "text" },
  { action: "report", label: "Criar relatório", icon: FileText, desc: "Relatório profissional completo", category: "document" },
  { action: "contract", label: "Criar contrato", icon: FileSignature, desc: "Contrato jurídico formal", category: "document" },
  { action: "proposal", label: "Criar proposta comercial", icon: FileText, desc: "Proposta comercial persuasiva", category: "document" },
  { action: "presentation", label: "Criar apresentação", icon: Presentation, desc: "Slides estruturados", category: "document" },
  { action: "minutes", label: "Gerar ata de reunião", icon: ClipboardList, desc: "Ata completa de reunião", category: "document" },
];

export default function ElisaAIPanel({
  editor,
  documentTitle,
  fullContent,
  onInsertContent,
  onReplaceSelection,
}: ElisaAIPanelProps) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [customPrompt, setCustomPrompt] = useState("");
  const [activeAction, setActiveAction] = useState<AIAction | null>(null);
  const [scope, setScope] = useState<"selection" | "full">("selection");

  function getSelectedText(): string {
    if (!editor) return "";
    const { from, to } = editor.state.selection;
    if (from === to) return "";
    return editor.state.doc.textBetween(from, to, "\n");
  }

  function hasSelection(): boolean {
    if (!editor) return false;
    const { from, to } = editor.state.selection;
    return from !== to;
  }

  async function runAI(action: AIAction, prompt?: string) {
    setBusy(true);
    setResult(null);
    setError(null);
    setActiveAction(action);

    const selected = getSelectedText();
    const isDocumentAction = ["report", "contract", "proposal", "presentation", "minutes", "write"].includes(action);

    let inputText: string;
    let context: string;

    if (isDocumentAction) {
      inputText = prompt || selected || fullContent || documentTitle;
      context = documentTitle;
    } else if (selected && scope === "selection") {
      inputText = selected;
      context = documentTitle;
    } else {
      inputText = fullContent;
      context = documentTitle;
    }

    if (!inputText && action !== "write") {
      setError("Selecione um texto no documento ou escreva algo para usar a IA.");
      setBusy(false);
      return;
    }

    try {
      const res = await generateResponse({ action, prompt: inputText, context });
      setResult(res.content);
    } catch (err) {
      setError(getAIErrorMessage(err));
    }
    setBusy(false);
  }

  function applyResult(mode: "replace" | "append") {
    if (!result) return;
    const html = marked.parse(result, { async: false }) as string;
    if (mode === "replace" && hasSelection() && scope === "selection") {
      onReplaceSelection(html);
    } else {
      onInsertContent(html);
    }
    setResult(null);
    setActiveAction(null);
  }

  function copyResult() {
    if (result) navigator.clipboard.writeText(result);
  }

  const textActions = AI_ACTIONS.filter((a) => a.category === "text");
  const docActions = AI_ACTIONS.filter((a) => a.category === "document");
  const selectionActive = hasSelection();

  return (
    <div className="flex flex-col h-full bg-white dark:bg-gray-900">
      {/* Header */}
      <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-800 shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gray-900 flex items-center justify-center shrink-0">
            <Sparkles size={16} className="text-white" />
          </div>
          <div>
            <p className="font-semibold text-sm text-gray-900 dark:text-white">Elisa AI</p>
            <p className="text-xs text-gray-400">Assistente de escrita</p>
          </div>
        </div>
      </div>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {/* Scope toggle */}
        {selectionActive && (
          <div className="flex gap-1 p-1 rounded-xl bg-gray-100 dark:bg-gray-800">
            <button
              onClick={() => setScope("selection")}
              className={`flex-1 text-xs py-1.5 rounded-lg font-medium transition-all ${
                scope === "selection" ? "bg-white dark:bg-gray-700 text-brand-700 dark:text-brand-300 shadow-sm" : "text-gray-500"
              }`}
            >
              Texto selecionado
            </button>
            <button
              onClick={() => setScope("full")}
              className={`flex-1 text-xs py-1.5 rounded-lg font-medium transition-all ${
                scope === "full" ? "bg-white dark:bg-gray-700 text-brand-700 dark:text-brand-300 shadow-sm" : "text-gray-500"
              }`}
            >
              Documento inteiro
            </button>
          </div>
        )}

        {/* Status hint */}
        {!selectionActive && !busy && !result && (
          <div className="text-xs text-gray-400 bg-gray-50 dark:bg-gray-800/50 rounded-xl p-3 flex items-start gap-2">
            <Edit3 size={14} className="mt-0.5 shrink-0" />
            <span>Selecione um trecho do documento para editar apenas essa parte, ou use as ações abaixo para gerar conteúdo.</span>
          </div>
        )}

        {/* Custom prompt */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-gray-500 dark:text-gray-400">Pedido personalizado</label>
          <textarea
            value={customPrompt}
            onChange={(e) => setCustomPrompt(e.target.value)}
            placeholder="Ex: escreva uma introdução sobre marketing digital…"
            className="input text-xs py-2 min-h-[60px] resize-none"
          />
          <button
            onClick={() => customPrompt && runAI("write", customPrompt)}
            disabled={!customPrompt || busy}
            className="btn-primary w-full text-xs py-2"
          >
            <Sparkles size={14} />
            Gerar
          </button>
        </div>

        {/* Text actions */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Editar texto</p>
          <div className="space-y-1">
            {textActions.map((a) => (
              <button
                key={a.action}
                onClick={() => runAI(a.action)}
                disabled={busy}
                className="w-full flex items-start gap-2.5 p-2.5 rounded-xl text-left hover:bg-gray-100 dark:hover:bg-gray-800 transition-all disabled:opacity-50 group"
              >
                <div className="w-8 h-8 rounded-lg bg-brand-50 dark:bg-brand-950/30 flex items-center justify-center text-brand-600 dark:text-brand-400 shrink-0 group-hover:scale-105 transition-transform">
                  <a.icon size={15} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-white">{a.label}</p>
                  <p className="text-xs text-gray-400 truncate">{a.desc}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Document generation actions */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Criar documentos</p>
          <div className="space-y-1">
            {docActions.map((a) => (
              <button
                key={a.action}
                onClick={() => runAI(a.action)}
                disabled={busy}
                className="w-full flex items-start gap-2.5 p-2.5 rounded-xl text-left hover:bg-gray-100 dark:hover:bg-gray-800 transition-all disabled:opacity-50 group"
              >
                <div className="w-8 h-8 rounded-lg bg-gray-900 flex items-center justify-center text-white shrink-0 group-hover:scale-105 transition-transform">
                  <a.icon size={15} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-white">{a.label}</p>
                  <p className="text-xs text-gray-400 truncate">{a.desc}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Result / Error / Loading overlay */}
      {(busy || result || error) && (
        <div className="absolute inset-0 bg-white dark:bg-gray-900 flex flex-col animate-fade-in z-10">
          <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <Sparkles size={16} className="text-brand-500" />
              <span className="text-sm font-semibold text-gray-900 dark:text-white">
                {busy ? "Elisa está escrevendo…" : error ? "Erro" : "Resultado"}
              </span>
            </div>
            <button onClick={() => { setResult(null); setError(null); setActiveAction(null); }} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800 transition-all">
              <X size={16} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            {busy && (
              <div className="flex flex-col items-center justify-center h-full gap-3">
                <div className="w-10 h-10 rounded-full bg-brand-50 dark:bg-brand-950/30 flex items-center justify-center">
                  <Loader2 size={20} className="animate-spin text-brand-500" />
                </div>
                <p className="text-sm text-gray-500">Elisa está processando seu pedido…</p>
              </div>
            )}

            {error && !busy && (
              <div className="flex flex-col items-center justify-center h-full gap-3">
                <div className="w-10 h-10 rounded-full bg-red-50 dark:bg-red-950/30 flex items-center justify-center">
                  <AlertCircle size={20} className="text-red-500" />
                </div>
                <p className="text-sm text-red-600 dark:text-red-400 text-center px-4">{error}</p>
                <button onClick={() => { setError(null); if (activeAction) runAI(activeAction); }} className="btn-secondary text-xs">
                  <RefreshCw size={14} /> Tentar novamente
                </button>
              </div>
            )}

            {result && !busy && !error && (
              <div className="space-y-4">
                <div className="prose-sazam text-sm text-gray-700 dark:text-gray-300 max-w-none" dangerouslySetInnerHTML={{ __html: marked.parse(result, { async: false }) as string }} />
              </div>
            )}
          </div>

          {/* Action bar for result */}
          {result && !busy && !error && (
            <div className="px-4 py-3 border-t border-gray-200 dark:border-gray-800 flex items-center gap-2 shrink-0">
              <button onClick={copyResult} className="btn-ghost text-xs py-2" title="Copiar">
                <Copy size={14} />
              </button>
              <div className="flex-1" />
              {selectionActive && scope === "selection" ? (
                <button onClick={() => applyResult("replace")} className="btn-primary text-xs py-2">
                  <Check size={14} />
                  Substituir seleção
                </button>
              ) : (
                <button onClick={() => applyResult("append")} className="btn-primary text-xs py-2">
                  <Check size={14} />
                  Inserir no documento
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
