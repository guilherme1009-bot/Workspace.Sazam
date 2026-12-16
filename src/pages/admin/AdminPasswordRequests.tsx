import { useEffect, useState } from "react";
import { KeyRound } from "lucide-react";
import ConfirmActionModal from "@/components/admin/ConfirmActionModal";
import {
  approvePasswordRequest,
  denyPasswordRequest,
  formatDateTime,
  listPasswordRequests,
  type PasswordRequest,
} from "@/lib/admin";

type Decision = "approve" | "deny";

interface PendingDecision {
  decision: Decision;
  request: PasswordRequest;
}

const COPY: Record<Decision, { title: string; description: string; confirm: string; danger: boolean }> = {
  approve: {
    title: "Liberar redefinição de senha",
    description: "Um e-mail com o link para criar uma nova senha será enviado para o usuário. O link expira em pouco tempo.",
    confirm: "Liberar e enviar e-mail",
    danger: false,
  },
  deny: {
    title: "Recusar pedido",
    description: "O pedido será recusado e nenhum e-mail será enviado. O usuário pode pedir novamente depois.",
    confirm: "Recusar pedido",
    danger: true,
  },
};

export default function AdminPasswordRequests() {
  const [requests, setRequests] = useState<PasswordRequest[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [pending, setPending] = useState<PendingDecision | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    listPasswordRequests()
      .then((rows) => {
        if (!active) return;
        setRequests(rows);
        setLoadError(false);
      })
      .catch(() => {
        if (active) setLoadError(true);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const runDecision = async () => {
    if (!pending) return;
    setBusy(true);
    setActionError(null);
    try {
      const { decision, request } = pending;
      if (decision === "approve") await approvePasswordRequest(request.id);
      else await denyPasswordRequest(request.id);
      setNotice(decision === "approve" ? `E-mail enviado para ${request.email}.` : `Pedido de ${request.email} recusado.`);
      setPending(null);
      setReloadKey((k) => k + 1);
    } catch {
      setActionError("Não foi possível concluir. Tente novamente.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Redefinições de senha</h1>
        <p className="text-sm text-gray-500 mt-1">
          Pedidos feitos por usuários que esqueceram a senha. Libere somente quando a identidade estiver confirmada.
        </p>
      </div>

      {notice && <p className="text-sm text-brand-700 bg-brand-50 rounded-xl px-4 py-2.5">{notice}</p>}
      {loadError && <p className="text-sm text-red-600">Não foi possível carregar os pedidos.</p>}
      {requests === null && !loadError && <div className="h-40 rounded-2xl bg-gray-100 animate-pulse" />}
      {requests && requests.length === 0 && (
        <p className="text-sm text-gray-400 py-10 text-center">Nenhum pedido pendente.</p>
      )}

      {requests && requests.length > 0 && (
        <ul className="space-y-3">
          {requests.map((request) => (
            <li key={request.id} className="card p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-gray-100 flex items-center justify-center text-gray-600 shrink-0">
                  <KeyRound size={16} />
                </div>
                <div className="min-w-0">
                  <p className="font-medium text-gray-900 truncate">{request.full_name || "Sem nome"}</p>
                  <p className="text-xs text-gray-500 truncate">{request.email}</p>
                  <p className="text-xs text-gray-400 mt-0.5">Pedido em {formatDateTime(request.created_at)}</p>
                </div>
              </div>
              <div className="flex gap-2 sm:shrink-0">
                <button
                  onClick={() => { setNotice(null); setActionError(null); setPending({ decision: "deny", request }); }}
                  className="btn-secondary"
                >
                  Recusar
                </button>
                <button
                  onClick={() => { setNotice(null); setActionError(null); setPending({ decision: "approve", request }); }}
                  className="btn-primary"
                >
                  Liberar
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {pending && (
        <ConfirmActionModal
          key={`${pending.decision}-${pending.request.id}`}
          open
          title={COPY[pending.decision].title}
          description={COPY[pending.decision].description}
          confirmLabel={COPY[pending.decision].confirm}
          danger={COPY[pending.decision].danger}
          busy={busy}
          error={actionError}
          onConfirm={runDecision}
          onClose={() => setPending(null)}
        />
      )}
    </div>
  );
}
