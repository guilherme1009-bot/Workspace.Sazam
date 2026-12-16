import { useEffect, useState } from "react";
import { Mail, Loader2, Clock, CheckCircle2, XCircle, ShieldCheck } from "lucide-react";
import {
  cancelMyGmailRequest,
  getMyGmailAccess,
  requestGmailAccess,
  type GmailAccessRequest,
  type GmailAccessStatus,
} from "@/lib/gmailAccess";
import { formatDateTime } from "@/lib/admin";

const STATUS_VIEW: Record<
  Exclude<GmailAccessStatus, "none">,
  { label: string; icon: typeof Clock; tone: string; message: string }
> = {
  pending: {
    label: "Pendente",
    icon: Clock,
    tone: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-900",
    message: "Sua solicitação foi enviada e aguarda análise do administrador.",
  },
  authorized: {
    label: "Autorizado",
    icon: CheckCircle2,
    tone: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-900",
    message:
      "Você foi autorizado! O administrador precisa adicionar seu e-mail aos usuários de teste no Google Cloud antes da conexão. Depois disso, clique em conectar.",
  },
  denied: {
    label: "Recusado",
    icon: XCircle,
    tone: "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/30 dark:text-red-400 dark:border-red-900",
    message: "Sua solicitação foi recusada pelo administrador. Você pode enviar uma nova solicitação.",
  },
};

export default function GmailAccessGate({
  onAuthorizedConnect,
}: {
  onAuthorizedConnect: () => void;
}) {
  const [request, setRequest] = useState<GmailAccessRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getMyGmailAccess()
      .then((r) => {
        if (!active) return;
        setRequest(r);
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const status: GmailAccessStatus = request?.status ?? "none";

  async function handleRequest() {
    setSubmitting(true);
    setError(null);
    try {
      await requestGmailAccess();
      setRequest(await getMyGmailAccess());
    } catch (err) {
      setError(
        err instanceof Error && err.message === "duplicate"
          ? "Você já tem uma solicitação em análise."
          : "Não foi possível enviar a solicitação. Tente novamente."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCancel() {
    setSubmitting(true);
    setError(null);
    try {
      await cancelMyGmailRequest();
      setRequest(null);
    } catch {
      setError("Não foi possível cancelar a solicitação. Tente novamente.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[calc(100vh-8rem)]">
        <Loader2 size={28} className="animate-spin text-gray-400" />
      </div>
    );
  }

  const view = status !== "none" ? STATUS_VIEW[status] : null;
  const StatusIcon = view?.icon;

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

        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Solicitar acesso ao Gmail</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
          O acesso à integração Gmail está temporariamente controlado durante a fase de testes do
          Sazam Workspace. Solicite autorização ao administrador.
        </p>

        {view && StatusIcon && (
          <div className={`mb-5 rounded-xl border px-4 py-3 flex items-start gap-3 text-left ${view.tone}`}>
            <StatusIcon size={18} className="shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="text-sm font-semibold">{view.label}</p>
              <p className="text-xs mt-0.5">{view.message}</p>
              {request?.resolved_at && status !== "pending" && (
                <p className="text-xs mt-1 opacity-80">Analisado em {formatDateTime(request.resolved_at)}</p>
              )}
              {status === "pending" && request && (
                <p className="text-xs mt-1 opacity-80">Enviada em {formatDateTime(request.created_at)}</p>
              )}
            </div>
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 text-sm">
            {error}
          </div>
        )}

        <div className="space-y-2">
          {status === "none" && (
            <button onClick={handleRequest} disabled={submitting} className="btn-primary w-full">
              {submitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Enviando…
                </>
              ) : (
                <>
                  <Mail size={16} />
                  Solicitar acesso
                </>
              )}
            </button>
          )}

          {status === "pending" && (
            <button onClick={handleCancel} disabled={submitting} className="btn-secondary w-full">
              {submitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Cancelando…
                </>
              ) : (
                "Cancelar solicitação"
              )}
            </button>
          )}

          {status === "authorized" && (
            <button onClick={onAuthorizedConnect} className="btn-primary w-full">
              <ShieldCheck size={16} />
              Conectar minha conta
            </button>
          )}

          {status === "denied" && (
            <button onClick={handleRequest} disabled={submitting} className="btn-primary w-full">
              {submitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Enviando…
                </>
              ) : (
                <>
                  <Mail size={16} />
                  Solicitar novamente
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
