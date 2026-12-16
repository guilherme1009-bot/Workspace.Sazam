import { useEffect, useState, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { generateResponse, getAIErrorMessage } from "@/lib/ai";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  Sparkles,
  Plus,
  Send,
  Trash2,
  Star,
  MessageSquare,
  Loader2,
  Copy,
  Download,
  Search as SearchIcon,
} from "lucide-react";
import type { Conversation, Message } from "@/types/database";

const PROMPTS = [
  "Resumir um documento",
  "Criar um plano de estudos",
  "Escrever um e-mail profissional",
  "Explicar um conceito técnico",
  "Traduzir texto para inglês",
];

export default function AIChat() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoadading] = useState(true);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => { loadConversations(); }, []);

  useEffect(() => {
    if (activeId) loadMessages(activeId);
  }, [activeId]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages]);

  async function loadConversations() {
    setLoadading(true);
    const { data } = await supabase.from("conversations").select("*").order("updated_at", { ascending: false });
    const list = (data as Conversation[]) ?? [];
    setConversations(list);
    if (list.length > 0 && !activeId) setActiveId(list[0].id);
    setLoadading(false);
  }

  async function loadMessages(convId: string) {
    const { data } = await supabase.from("messages").select("*").eq("conversation_id", convId).order("created_at", { ascending: true });
    setMessages((data as Message[]) ?? []);
  }

  async function newConversation() {
    const { data } = await supabase.from("conversations").insert({ title: "Nova conversa" }).select().maybeSingle();
    if (data) {
      const c = data as Conversation;
      setConversations([c, ...conversations]);
      setActiveId(c.id);
      setMessages([]);
    }
  }

  async function deleteConversation(id: string) {
    await supabase.from("conversations").delete().eq("id", id);
    const remaining = conversations.filter((c) => c.id !== id);
    setConversations(remaining);
    if (activeId === id) {
      setActiveId(remaining[0]?.id ?? null);
      setMessages([]);
    }
  }

  async function toggleFav(c: Conversation) {
    await supabase.from("conversations").update({ favorite: !c.favorite }).eq("id", c.id);
    setConversations(conversations.map((x) => (x.id === c.id ? { ...x, favorite: !x.favorite } : x)));
  }

  async function send(text?: string) {
    const content = (text ?? input).trim();
    if (!content || busy) return;
    if (!activeId) await newConversation();
    const convId = activeId ?? conversations[0]?.id;
    if (!convId) return;

    setInput("");
    setBusy(true);
    setError(null);

    // Optimistic user message
    const userMsg: Message = {
      id: `temp-${Date.now()}`,
      user_id: "",
      conversation_id: convId,
      role: "user",
      content,
      created_at: new Date().toISOString(),
    };
    setMessages((m) => [...m, userMsg]);

    await supabase.from("messages").insert({ conversation_id: convId, role: "user", content });

    // Update conversation title if it's the first message
    if (conversations.find((c) => c.id === convId)?.title === "Nova conversa") {
      const title = content.slice(0, 40);
      await supabase.from("conversations").update({ title }).eq("id", convId);
      setConversations(conversations.map((c) => (c.id === convId ? { ...c, title } : c)));
    }

    try {
      const res = await generateResponse({
        action: "chat",
        prompt: content,
        history: messages.map((m) => ({ role: m.role, content: m.content })),
      });

      await supabase.from("messages").insert({ conversation_id: convId, role: "assistant", content: res.content });

      const aiMsg: Message = {
        id: `temp-ai-${Date.now()}`,
        user_id: "",
        conversation_id: convId,
        role: "assistant",
        content: res.content,
        created_at: new Date().toISOString(),
      };
      setMessages((m) => [...m, aiMsg]);
    } catch (err) {
      const message = getAIErrorMessage(err);
      setError(message);
    }
    setBusy(false);
  }

  function exportConversation() {
    const md = messages.map((m) => `**${m.role === "user" ? "Você" : "Sazam AI"}:**\n\n${m.content}`).join("\n\n---\n\n");
    const blob = new Blob([md], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `conversa-${Date.now()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const filteredConvs = conversations.filter((c) => c.title.toLowerCase().includes(search.toLowerCase()));
  const favConvs = filteredConvs.filter((c) => c.favorite);

  return (
    <div className="flex h-[calc(100vh-8rem)] gap-4">
      {/* Conversation list */}
      <div className="w-64 shrink-0 hidden md:flex flex-col card overflow-hidden">
        <div className="p-3 border-b border-gray-200 dark:border-gray-800">
          <button onClick={newConversation} className="btn-primary w-full">
            <Plus size={16} />
            Nova conversa
          </button>
        </div>
        <div className="p-3 border-b border-gray-200 dark:border-gray-800">
          <div className="relative">
            <SearchIcon size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input className="input pl-9 text-sm py-2" placeholder="Buscar…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {favConvs.length > 0 && (
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-2 py-1">Favoritas</p>
          )}
          {favConvs.map((c) => (
            <ConvItem key={c.id} conv={c} active={c.id === activeId} onClick={() => setActiveId(c.id)} onDelete={deleteConversation} onFav={toggleFav} />
          ))}
          {favConvs.length > 0 && filteredConvs.length > favConvs.length && (
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-2 py-1 mt-2">Outras</p>
          )}
          {filteredConvs.filter((c) => !c.favorite).map((c) => (
            <ConvItem key={c.id} conv={c} active={c.id === activeId} onClick={() => setActiveId(c.id)} onDelete={deleteConversation} onFav={toggleFav} />
          ))}
          {loading && <p className="text-xs text-gray-400 text-center py-4">Carregando…</p>}
          {!loading && conversations.length === 0 && <p className="text-xs text-gray-400 text-center py-4">Nenhuma conversa.</p>}
        </div>
      </div>

      {/* Chat area */}
      <div className="flex-1 flex flex-col card overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gray-900 flex items-center justify-center">
              <Sparkles size={16} className="text-white" />
            </div>
            <div>
              <p className="font-semibold text-sm text-gray-900 dark:text-white">
                {conversations.find((c) => c.id === activeId)?.title || "Sazam AI"}
              </p>
              <p className="text-xs text-gray-400">Central de inteligência</p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button onClick={exportConversation} className="btn-ghost text-xs" disabled={messages.length === 0}>
              <Download size={14} />
              <span className="hidden sm:inline">Exportar</span>
            </button>
            <button onClick={newConversation} className="md:hidden btn-ghost text-xs">
              <Plus size={14} />
            </button>
          </div>
        </div>

        <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-6">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center">
              <div className="w-16 h-16 rounded-2xl bg-gray-900 flex items-center justify-center mb-4">
                <Sparkles size={28} className="text-white" />
              </div>
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-1">Sazam AI</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 max-w-sm mb-6">
                Tecnologia que trabalha com você. Pergunte qualquer coisa ou use um prompt sugerido.
              </p>
              <div className="flex flex-wrap gap-2 justify-center max-w-lg">
                {PROMPTS.map((p) => (
                  <button key={p} onClick={() => send(p)} className="px-3 py-2 rounded-xl bg-gray-100 dark:bg-gray-800 text-sm text-gray-700 dark:text-gray-300 hover:bg-brand-50 dark:hover:bg-brand-950/30 hover:text-brand-700 dark:hover:text-brand-300 transition-all">
                    {p}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((m) => <ChatBubble key={m.id} message={m} />)
          )}
          {busy && (
            <div className="flex gap-3 animate-fade-in">
              <div className="w-8 h-8 rounded-lg bg-gray-900 flex items-center justify-center shrink-0">
                <Sparkles size={16} className="text-white" />
              </div>
              <div className="flex items-center gap-2 py-2">
                <Loader2 size={16} className="animate-spin text-brand-500" />
                <span className="text-sm text-gray-400">Pensando…</span>
              </div>
            </div>
          )}
          {error && (
            <div className="flex gap-3 animate-fade-in">
              <div className="w-8 h-8 rounded-lg bg-red-100 dark:bg-red-950/40 flex items-center justify-center shrink-0">
                <Sparkles size={16} className="text-red-500" />
              </div>
              <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 rounded-2xl rounded-tl-md px-4 py-3 max-w-[80%]">
                <p className="text-sm font-medium mb-1">Erro</p>
                <p className="text-sm">{error}</p>
              </div>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-gray-200 dark:border-gray-800">
          <div className="flex items-end gap-2">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              placeholder="Escreva sua mensagem… (Enter para enviar, Shift+Enter para nova linha)"
              rows={1}
              className="flex-1 input resize-none min-h-44px max-h-32 py-2.5"
              style={{ minHeight: "44px" }}
            />
            <button onClick={() => send()} disabled={busy || !input.trim()} className="btn-primary shrink-0 h-11 w-11 p-0">
              <Send size={18} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ConvItem({ conv, active, onClick, onDelete, onFav }: {
  conv: Conversation;
  active: boolean;
  onClick: () => void;
  onDelete: (id: string) => void;
  onFav: (c: Conversation) => void;
}) {
  return (
    <div className={`group flex items-center gap-2 px-3 py-2 rounded-xl cursor-pointer transition-all ${active ? "bg-brand-50 dark:bg-brand-950/30 text-brand-700 dark:text-brand-300" : "hover:bg-gray-100 dark:hover:bg-gray-800/60 text-gray-700 dark:text-gray-300"}`} onClick={onClick}>
      <MessageSquare size={14} className="shrink-0 text-gray-400" />
      <span className="flex-1 text-sm truncate">{conv.title}</span>
      <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-all">
        <button onClick={(e) => { e.stopPropagation(); onFav(conv); }} className="p-0.5 rounded text-gray-400 hover:text-amber-500" aria-label="Favoritar">
          <Star size={13} className={conv.favorite ? "fill-amber-500 text-amber-500" : ""} />
        </button>
        <button onClick={(e) => { e.stopPropagation(); onDelete(conv.id); }} className="p-0.5 rounded text-gray-400 hover:text-red-500" aria-label="Excluir">
          <Trash2 size={13} />
        </button>
      </div>
    </div>
  );
}

function ChatBubble({ message }: { message: Message }) {
  const isUser = message.role === "user";
  return (
    <div className={`flex gap-3 animate-slide-up ${isUser ? "flex-row-reverse" : ""}`}>
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${isUser ? "bg-gray-200 dark:bg-gray-700" : "bg-gray-900"}`}>
        {isUser ? <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">Você</span> : <Sparkles size={16} className="text-white" />}
      </div>
      <div className={`max-w-[80%] ${isUser ? "bg-brand-600 text-white rounded-2xl rounded-tr-md" : "bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200 rounded-2xl rounded-tl-md"} px-4 py-3`}>
        {isUser ? (
          <p className="text-sm whitespace-pre-wrap">{message.content}</p>
        ) : (
          <div className="prose-sazam text-sm">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content}</ReactMarkdown>
          </div>
        )}
        {!isUser && (
          <div className="flex items-center gap-1 mt-2 pt-2 border-t border-gray-200 dark:border-gray-700">
            <button onClick={() => navigator.clipboard.writeText(message.content)} className="p-1 rounded text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-all" aria-label="Copiar">
              <Copy size={12} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
