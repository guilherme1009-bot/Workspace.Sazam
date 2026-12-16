import { useState, useEffect, useCallback } from "react";
import {
  Mail,
  Search,
  Star,
  Archive,
  Trash2,
  Send,
  Inbox,
  PenSquare,
  Paperclip,
  ChevronLeft,
  Clock,
  AlertCircle,
  Loader2,
  RefreshCw,
  LogOut,
  MailOpen,
  Sparkles,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";
import GmailAccessGate from "@/components/gmail/GmailAccessGate";
import { getMyGmailAccess, type GmailAccessRequest } from "@/lib/gmailAccess";
import {
  listMessages,
  sendMessage,
  markAsRead,
  toggleStar,
  trashMessage,
  archiveMessage,
  getUserProfile,
  type GmailMessage,
} from "@/lib/gmail";

type Folder = "INBOX" | "STARRED" | "SENT" | "DRAFTS" | "TRASH";

const FOLDERS: { key: Folder; label: string; icon: typeof Inbox }[] = [
  { key: "INBOX", label: "Caixa de Entrada", icon: Inbox },
  { key: "STARRED", label: "Com Estrela", icon: Star },
  { key: "SENT", label: "Enviados", icon: Send },
  { key: "DRAFTS", label: "Rascunhos", icon: PenSquare },
  { key: "TRASH", label: "Lixeira", icon: Trash2 },
];

export default function Gmail() {
  const { session, signInWithGoogle } = useAuth();
  const accessToken = (session?.provider_token as string | undefined) ?? null;
  const hasGoogleIdentity = !!session?.user?.app_metadata?.provider?.includes("google");

  const [userEmail, setUserEmail] = useState<string>("");
  const [needsGmailScope, setNeedsGmailScope] = useState(false);

  const [emails, setEmails] = useState<GmailMessage[]>([]);
  const [activeFolder, setActiveFolder] = useState<Folder>("INBOX");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [composing, setComposing] = useState(false);
  const [loadingEmails, setLoadingEmails] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);

  const [composeTo, setComposeTo] = useState("");
  const [composeSubject, setComposeSubject] = useState("");
  const [composeBody, setComposeBody] = useState("");
  const [sending, setSending] = useState(false);
  const [accessRequest, setAccessRequest] = useState<GmailAccessRequest | null>(null);
  const [accessLoading, setAccessLoading] = useState(true);

  const accessAuthorized = accessRequest?.status === "authorized";

  useEffect(() => {
    let active = true;
    getMyGmailAccess()
      .then((r) => {
        if (active) {
          setAccessRequest(r);
          setAccessLoading(false);
        }
      })
      .catch(() => {
        if (active) setAccessLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const loadEmails = useCallback(
    async (token: string, folder: Folder) => {
      setLoadingEmails(true);
      setEmailError(null);
      try {
        const { messages } = await listMessages(token, folder, 30);
        setEmails(messages);
        if (messages.length > 0 && !selectedId) setSelectedId(messages[0].id);
      } catch (err) {
        const message = err instanceof Error ? err.message : "Erro ao carregar e-mails";
        setEmailError(message);
        if (message.includes("401") || message.includes("unauthorized")) {
          setNeedsGmailScope(true);
        }
      } finally {
        setLoadingEmails(false);
      }
    },
    [selectedId]
  );

  useEffect(() => {
    if (accessToken) {
      getUserProfile(accessToken)
        .then((profile) => {
          setUserEmail(profile.emailAddress);
          setNeedsGmailScope(false);
        })
        .catch(() => {
          setNeedsGmailScope(true);
        });
    }
  }, [accessToken]);

  useEffect(() => {
    if (accessToken && !needsGmailScope) {
      loadEmails(accessToken, activeFolder);
    }
  }, [accessToken, activeFolder, needsGmailScope, loadEmails]);

  async function handleConnect() {
    setConnecting(true);
    const { error } = await signInWithGoogle({ next: "/gmail", gmail: true });
    if (error) {
      setEmailError(error);
      setConnecting(false);
    }
  }

  async function handleRefresh() {
    if (accessToken) loadEmails(accessToken, activeFolder);
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
  }

  function openEmail(id: string) {
    setSelectedId(id);
    const email = emails.find((e) => e.id === id);
    if (email && email.unread && accessToken) {
      markAsRead(accessToken, id).catch(() => {});
      setEmails(emails.map((e) => (e.id === id ? { ...e, unread: false } : e)));
    }
  }

  async function handleToggleStar(id: string) {
    const email = emails.find((e) => e.id === id);
    if (!email || !accessToken) return;
    const newStarred = !email.starred;
    setEmails(emails.map((e) => (e.id === id ? { ...e, starred: newStarred } : e)));
    try {
      await toggleStar(accessToken, id, newStarred);
    } catch {
      setEmails(emails.map((e) => (e.id === id ? { ...e, starred: !newStarred } : e)));
    }
  }

  async function handleArchive(id: string) {
    if (!accessToken) return;
    setEmails(emails.filter((e) => e.id !== id));
    if (selectedId === id) setSelectedId(null);
    try {
      await archiveMessage(accessToken, id);
    } catch {
      handleRefresh();
    }
  }

  async function handleDelete(id: string) {
    if (!accessToken) return;
    setEmails(emails.filter((e) => e.id !== id));
    if (selectedId === id) setSelectedId(null);
    try {
      await trashMessage(accessToken, id);
    } catch {
      handleRefresh();
    }
  }

  async function handleSendEmail() {
    if (!accessToken || !composeTo.trim() || !composeSubject.trim()) return;
    setSending(true);
    try {
      await sendMessage(accessToken, composeTo, composeSubject, composeBody);
      setComposing(false);
      setComposeTo("");
      setComposeSubject("");
      setComposeBody("");
      if (activeFolder === "SENT") handleRefresh();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro ao enviar e-mail";
      setEmailError(message);
    } finally {
      setSending(false);
    }
  }

  function startReply(email: GmailMessage) {
    setComposeTo(email.fromEmail);
    setComposeSubject(email.subject.startsWith("Re:") ? email.subject : `Re: ${email.subject}`);
    setComposeBody(`\n\n---\nEm ${email.date}, ${email.from} escreveu:\n> ${email.body.slice(0, 200)}`);
    setComposing(true);
  }

  const filteredEmails = emails.filter(
    (e) =>
      e.subject.toLowerCase().includes(search.toLowerCase()) ||
      e.from.toLowerCase().includes(search.toLowerCase()) ||
      e.snippet.toLowerCase().includes(search.toLowerCase())
  );

  const selected = emails.find((e) => e.id === selectedId) ?? null;
  const unreadCount = emails.filter((e) => e.unread).length;

  if (!accessToken || needsGmailScope) {
    if (accessLoading) {
      return (
        <div className="flex items-center justify-center min-h-[calc(100vh-8rem)]">
          <Loader2 size={28} className="animate-spin text-gray-400" />
        </div>
      );
    }
    if (!accessAuthorized) {
      return <GmailAccessGate onAuthorizedConnect={handleConnect} />;
    }
    return (
      <ConnectScreen
        onConnect={handleConnect}
        connecting={connecting}
        error={emailError}
        hasGoogleIdentity={hasGoogleIdentity}
        needsGmailScope={needsGmailScope}
      />
    );
  }

  return (
    <div className="flex h-[calc(100vh-8rem)] gap-4">
      {/* Folder sidebar */}
      <div className="w-56 shrink-0 hidden lg:flex flex-col card overflow-hidden">
        <div className="p-3">
          <button onClick={() => setComposing(true)} className="btn-primary w-full">
            <PenSquare size={16} />
            Escrever
          </button>
        </div>
        <div className="px-3 pb-2">
          <div className="rounded-lg bg-gray-50 dark:bg-gray-800/40 px-3 py-2">
            <p className="text-xs text-gray-400">Conta conectada</p>
            <p className="text-xs font-medium text-gray-700 dark:text-gray-300 truncate">{userEmail}</p>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-2 pb-3 space-y-0.5">
          {FOLDERS.map((f) => {
            const count = f.key === "INBOX" ? unreadCount : 0;
            return (
              <button
                key={f.key}
                onClick={() => {
                  setActiveFolder(f.key);
                  setSelectedId(null);
                }}
                className={`nav-item w-full ${activeFolder === f.key ? "nav-item-active" : ""}`}
              >
                <f.icon size={18} className="shrink-0" />
                <span className="flex-1 text-left truncate">{f.label}</span>
                {count > 0 && <span className="badge bg-brand-100 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300">{count}</span>}
              </button>
            );
          })}
        </div>
        <div className="p-2 border-t border-gray-200 dark:border-gray-800">
          <button onClick={handleSignOut} className="nav-item w-full text-red-500 hover:text-red-600">
            <LogOut size={18} className="shrink-0" />
            <span>Sair da conta</span>
          </button>
        </div>
      </div>

      {/* Email list */}
      <div className="w-80 shrink-0 flex flex-col card overflow-hidden">
        <div className="p-3 border-b border-gray-200 dark:border-gray-800">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              className="input pl-9 text-sm py-2"
              placeholder="Buscar e-mails…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
        <div className="flex items-center justify-between px-4 py-2 border-b border-gray-100 dark:border-gray-800/60">
          <p className="text-xs text-gray-400">
            {loadingEmails ? "Carregando…" : `${filteredEmails.length} e-mails`}
          </p>
          <button onClick={handleRefresh} className="p-1 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-all" aria-label="Atualizar">
            <RefreshCw size={14} className={loadingEmails ? "animate-spin" : ""} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">
          {emailError && (
            <div className="m-3 p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 text-xs">
              {emailError}
            </div>
          )}
          {filteredEmails.length === 0 && !loadingEmails ? (
            <div className="flex flex-col items-center justify-center h-full text-center px-6">
              <Mail size={32} className="text-gray-300 dark:text-gray-600 mb-3" />
              <p className="text-sm text-gray-400">Nenhum e-mail aqui.</p>
            </div>
          ) : (
            filteredEmails.map((email) => (
              <button
                key={email.id}
                onClick={() => openEmail(email.id)}
                className={`w-full text-left px-4 py-3 border-b border-gray-100 dark:border-gray-800/60 transition-all hover:bg-gray-50 dark:hover:bg-gray-800/40 ${
                  selectedId === email.id ? "bg-brand-50 dark:bg-brand-950/20" : ""
                }`}
              >
                <div className="flex items-start gap-2">
                  <button
                    onClick={(e) => { e.stopPropagation(); handleToggleStar(email.id); }}
                    className="mt-0.5 shrink-0"
                    aria-label="Favoritar"
                  >
                    <Star
                      size={16}
                      className={email.starred ? "fill-amber-500 text-amber-500" : "text-gray-300 dark:text-gray-600"}
                    />
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-between justify-between gap-2">
                      <p className={`text-sm truncate ${email.unread ? "font-semibold text-gray-900 dark:text-white" : "text-gray-600 dark:text-gray-400"}`}>
                        {email.from}
                      </p>
                      <span className="text-xs text-gray-400 shrink-0">{email.date}</span>
                    </div>
                    <p className={`text-sm truncate mt-0.5 ${email.unread ? "font-medium text-gray-800 dark:text-gray-200" : "text-gray-500 dark:text-gray-500"}`}>
                      {email.subject}
                    </p>
                    <p className="text-xs text-gray-400 truncate mt-0.5">{email.preview}</p>
                    <div className="flex items-center gap-1.5 mt-1.5">
                      {email.unread && <span className="w-2 h-2 rounded-full bg-brand-500" />}
                      {email.important && (
                        <span className="badge bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400">
                          <AlertCircle size={10} />
                          Importante
                        </span>
                      )}
                      {email.hasAttachment && <Paperclip size={12} className="text-gray-400" />}
                    </div>
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Email detail / composer */}
      <div className="flex-1 flex flex-col card overflow-hidden">
        {composing ? (
          <ComposeView
            to={composeTo}
            subject={composeSubject}
            body={composeBody}
            setTo={setComposeTo}
            setSubject={setComposeSubject}
            setBody={setComposeBody}
            onSend={handleSendEmail}
            onCancel={() => setComposing(false)}
            sending={sending}
          />
        ) : selected ? (
          <EmailDetail
            email={selected}
            onStar={() => handleToggleStar(selected.id)}
            onArchive={() => handleArchive(selected.id)}
            onDelete={() => handleDelete(selected.id)}
            onReply={() => startReply(selected)}
          />
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center px-6">
            <div className="w-16 h-16 rounded-2xl bg-gray-900 flex items-center justify-center mb-4">
              <Mail size={28} className="text-white" />
            </div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-1">Gmail</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 max-w-sm">
              Selecione um e-mail para ler ou clique em "Escrever" para enviar uma nova mensagem.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function ConnectScreen({
  onConnect,
  connecting,
  error,
  hasGoogleIdentity,
  needsGmailScope,
}: {
  onConnect: () => void;
  connecting: boolean;
  error: string | null;
  hasGoogleIdentity: boolean;
  needsGmailScope: boolean;
}) {
  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-8rem)]">
      <div className="card p-8 max-w-md w-full text-center">
        <div className="w-16 h-16 rounded-2xl bg-white shadow-lg flex items-center justify-center mx-auto mb-6 border border-gray-100">
          <svg width="40" height="40" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
          </svg>
        </div>
        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
          {needsGmailScope ? "Autorizar acesso ao Gmail" : "Conectar Gmail"}
        </h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
          {needsGmailScope
            ? "Sua conta Google não concedeu acesso ao Gmail. Conecte novamente para autorizar a leitura e envio de e-mails."
            : hasGoogleIdentity
              ? "Conecte com sua conta Google para acessar seus e-mails."
              : "Conecte sua conta Google para ler, enviar e gerenciar seus e-mails diretamente do Sazam Workspace."}
        </p>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 text-sm">
            {error}
          </div>
        )}

        <button onClick={onConnect} disabled={connecting} className="btn-primary w-full">
          {connecting ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              Conectando…
            </>
          ) : (
            <>
              <Mail size={16} />
              Conectar com Google
            </>
          )}
        </button>

        <div className="mt-6 space-y-2 text-left">
          <div className="flex items-center gap-2 text-xs text-gray-400">
            <MailOpen size={14} className="text-brand-500" />
            Ler e-mails da caixa de entrada
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-400">
            <Send size={14} className="text-brand-500" />
            Enviar e-mails diretamente do Sazam
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-400">
            <Star size={14} className="text-brand-500" />
            Favoritar, arquivar e excluir mensagens
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-400">
            <Sparkles size={14} className="text-brand-500" />
            Acesso seguro via Google OAuth
          </div>
        </div>
      </div>
    </div>
  );
}

function EmailDetail({
  email,
  onStar,
  onArchive,
  onDelete,
  onReply,
}: {
  email: GmailMessage;
  onStar: () => void;
  onArchive: () => void;
  onDelete: () => void;
  onReply: () => void;
}) {
  return (
    <>
      <div className="flex items-center justify-between p-3 border-b border-gray-200 dark:border-gray-800">
        <div className="flex items-center gap-1">
          <button onClick={onReply} className="btn-ghost text-xs">
            <Send size={14} />
            <span className="hidden sm:inline">Responder</span>
          </button>
          <button onClick={onArchive} className="btn-ghost text-xs">
            <Archive size={14} />
            <span className="hidden sm:inline">Arquivar</span>
          </button>
          <button onClick={onDelete} className="btn-ghost text-xs hover:text-red-500">
            <Trash2 size={14} />
            <span className="hidden sm:inline">Excluir</span>
          </button>
        </div>
        <button onClick={onStar} className="btn-ghost text-xs">
          <Star size={14} className={email.starred ? "fill-amber-500 text-amber-500" : ""} />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-6">
        <h1 className="text-xl font-bold text-gray-900 dark:text-white mb-4">{email.subject}</h1>
        <div className="flex items-center gap-3 pb-4 border-b border-gray-100 dark:border-gray-800">
          <div className="w-10 h-10 rounded-full bg-gray-900 flex items-center justify-center shrink-0">
            <span className="text-sm font-semibold text-white">
              {email.from.charAt(0).toUpperCase()}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-gray-900 dark:text-white">{email.from}</p>
            <p className="text-xs text-gray-400">{email.fromEmail}</p>
          </div>
          <div className="flex items-center gap-1 text-xs text-gray-400">
            <Clock size={12} />
            {email.date}
          </div>
        </div>
        <div className="pt-4">
          <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">
            {email.body}
          </p>
          {email.hasAttachment && (
            <div className="mt-6 space-y-2">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Anexos</p>
              {email.attachments.map((att) => (
                <div key={att.id} className="p-3 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/40 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-brand-100 dark:bg-brand-950/40 flex items-center justify-center">
                    <Paperclip size={18} className="text-brand-600 dark:text-brand-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{att.filename}</p>
                    <p className="text-xs text-gray-400">{Math.round(att.size / 1024)} KB</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function ComposeView({
  to,
  subject,
  body,
  setTo,
  setSubject,
  setBody,
  onSend,
  onCancel,
  sending,
}: {
  to: string;
  subject: string;
  body: string;
  setTo: (v: string) => void;
  setSubject: (v: string) => void;
  setBody: (v: string) => void;
  onSend: () => void;
  onCancel: () => void;
  sending: boolean;
}) {
  return (
    <>
      <div className="flex items-center justify-between p-3 border-b border-gray-200 dark:border-gray-800">
        <p className="text-sm font-semibold text-gray-900 dark:text-white">Novo e-mail</p>
        <button onClick={onCancel} className="btn-ghost text-xs">
          <ChevronLeft size={14} />
          Cancelar
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        <div>
          <label className="label">Para</label>
          <input
            className="input"
            placeholder="destinatario@email.com"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </div>
        <div>
          <label className="label">Assunto</label>
          <input
            className="input"
            placeholder="Assunto do e-mail"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          />
        </div>
        <div>
          <label className="label">Mensagem</label>
          <textarea
            className="input resize-none min-h-48"
            placeholder="Escreva sua mensagem…"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={10}
          />
        </div>
      </div>
      <div className="flex items-center justify-between p-4 border-t border-gray-200 dark:border-gray-800">
        <button className="btn-ghost text-sm" disabled>
          <Paperclip size={16} />
          Anexar
        </button>
        <button onClick={onSend} disabled={!to.trim() || !subject.trim() || sending} className="btn-primary">
          {sending ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              Enviando…
            </>
          ) : (
            <>
              <Send size={16} />
              Enviar
            </>
          )}
        </button>
      </div>
    </>
  );
}
