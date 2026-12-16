import { useEffect, useState } from "react";
import { Mail, Copy, CheckCircle2, XCircle, RefreshCw } from "lucide-react";
import ConfirmActionModal from "@/components/admin/ConfirmActionModal";
import { formatDateTime } from "@/lib/admin";
import {
  listAdminGmailRequests,
  setGmailRequestStatus,
  type AdminGmailRequest,
} from "@/lib/gmailAccess";

type Filter = "all" | "pending" | "authorized" | "denied";

interface PendingDecision {
  decision: "authorize" | "deny";
  request: AdminGmailRequest;
}

const FILTERS: { key: Filter; label: string }[] = [
  { key: "pending", label: "Pendentes" },
  { key: "authorized", label: "Autorizados" },
  { key: "denied", label: "Recusados" },
  { key: "all", label: "Histórico" },
];

const STATUS_BADGE: Record<AdminGmailRequest["status"], string> = {
  pending: "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400",
  authorized: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400",
  denied: "bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-400",
};

const STATUS_LABEL: Record<AdminGmailRequest["status"], string> = {
  pending: "Pendente",
  authorized: "Autorizado",
  denied: "Recusado",
};

export default function AdminGmailRequests() {
  const [filter, setFilter] = useState<Filter>("pending");
  const [requests, setRequests] = useState<AdminGmailRequest[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [pending, setPending] = useState<PendingDecision | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [copiedEmail, setCopiedEmail] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setRequests(null);
    setLoadError(false);
    listAdminGmailRequests(filter)()
      .then((rows) => {
        if (!active) return;
        setRequests(rows);
      })
      .catch(() => {
        if (active) setLoadError(true);
      });
    return () => {
      active = false;
    };
  }, [filter, reloadKey]);

  const runDecision = async () => {
    if (!pending) return;
    setBusy(true);
    setActionError(null);
    try {
      const { decision, request } = pending;
      await setGmailRequestStatus(request.id, decision === "authorize" ? "authorized" : "denied");
      setNotice(
        decision === "authorize"
          ? `${request.email} autorizado. Adicione o e-mail manualmente em Google Cloud → Público-alvo → Usuários de teste para liberar a conexão.`
          : `Solicitação de ${request.email} recusada.`
      );
      setPending(null);
      setReloadKey((k) => k + 1);
    } catch {
      setActionError("Não foi possível concluir. Tente novamente.");
    } finally {
      setBusy(false);
    }
  };

  const copyEmail = async (email: string) => {
    try {
      await navigator.clipboard.writeText(email);
      setCopiedEmail(email);
      window.setTimeout(() => setCopiedEmail(null), 2000);
    } catch {
      setCopiedEmail(null);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Solicitações de acesso ao Gmail</h1>
        <p className="text-sm text-gray-500 mt-1">
          Pedidos de usuários para conectar a integração Gmail durante a fase de testes. Autorizar
          aqui NÃO adiciona o usuário aos testadores do Google Cloud — adicione o e-mail manualmente
          em Google Cloud → Público-alvo → Usuários de teste.
        </p>
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="flex gap-1 flex-wrap">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                filter === f.key
                  ? "bg-brand-50 text-brand-700"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <button
          onClick={() => setReloadKey((k) => k + 1)}
          className="p-2 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-all"
          aria-label="Atualizar"
        >
          <RefreshCw size={16} />
        </button>
      </div>

      {notice && (
        <p className="text-sm text-brand-700 bg-brand-50 rounded-xl px-4 py-2.5">{notice}</p>
      )}
      {loadError && <p className="text-sm text-red-600">Não foi possível carregar as solicitações.</p>}
      {requests === null && !loadError && <div className="h-40 rounded-2xl bg-gray-100 animate-pulse" />}
      {requests && requests.length === 0 && (
        <p className="text-sm text-gray-400 py-10 text-center">Nenhuma solicitação nesta visão.</p>
      )}

      {requests && requests.length > 0 && (
        <ul className="space-y-3">
          {requests.map((request) => (
            <li
              key={request.id}
              className="card p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-gray-100 flex items-center justify-center text-gray-600 shrink-0">
                  <Mail size={16} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-gray-900 truncate">
                      {request.full_name || "Sem nome"}
                    </p>
                    <span className={`badge shrink-0 ${STATUS_BADGE[request.status]}`}>
                      {STATUS_LABEL[request.status]}
                    </span>
                  </div>
                  <button
                    onClick={() => copyEmail(request.email)}
                    className="flex items-center gap-1 text-xs text-gray-500 hover:text-brand-600 transition-colors mt-0.5"
                    title="Copiar e-mail"
                  >
                    <span className="truncate">{request.email}</span>
                    {copiedEmail === request.email ? (
                      <CheckCircle2 size={12} className="text-emerald-500 shrink-0" />
                    ) : (
                      <Copy size={12} className="shrink-0" />
                    )}
                  </button>
                  <p className="text-xs text-gray-400 mt-0.5">
                    Solicitado em {formatDateTime(request.created_at)}
                    {request.resolved_at && ` · Analisado em ${formatDateTime(request.resolved_at)}`}
                  </p>
                </div>
              </div>
              {request.status === "pending" && (
                <div className="flex gap-2 sm:shrink-0">
                  <button
                    onClick={() => { setNotice(null); setActionError(null); setPending({ decision: "deny", request }); }}
                    className="btn-secondary"
                  >
                    <XCircle size={14} />
                    Recusar
                  </button>
                  <button
                    onClick={() => { setNotice(null); setActionError(null); setPending({ decision: "authorize", request }); }}
                    className="btn-primary"
                  >
                    <CheckCircle2 size={14} />
                    Autorizar
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {pending && (
        <ConfirmActionModal
          key={`${pending.decision}-${pending.request.id}`}
          open
          title={
            pending.decision === "authorize"
              ? "Autorizar acesso ao Gmail"
              : "Recusar solicitação"
          }
          description={
            pending.decision === "authorize"
              ? `${pending.request.email} poderá tentar conectar o Gmail depois que o e-mail for adicionado em Google Cloud → Público-alvo → Usuários de teste.`
              : `A solicitação de ${pending.request.email} será recusada. O usuário pode solicitar novamente depois.`
          }
          confirmLabel={pending.decision === "authorize" ? "Autorizar" : "Recusar"}
          danger={pending.decision === "deny"}
          busy={busy}
          error={actionError}
          onConfirm={runDecision}
          onClose={() => setPending(null)}
        />
      )}
    </div>
  );
}
