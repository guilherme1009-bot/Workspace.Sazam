import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ShieldCheck, X, ArrowRight } from "lucide-react";
import { getMyGmailAccess, type GmailAccessRequest } from "@/lib/gmailAccess";

const POLL_MS = 30_000;

function dismissKey(id: string) {
  return `gmail_authorized_notice_dismissed_${id}`;
}

export default function GmailAuthorizedNotice() {
  const [request, setRequest] = useState<GmailAccessRequest | null>(null);
  const [show, setShow] = useState(false);

  useEffect(() => {
    let active = true;

    async function check() {
      try {
        const latest = await getMyGmailAccess();
        if (!active) return;
        setRequest(latest);
        if (latest?.status === "authorized" && !localStorage.getItem(dismissKey(latest.id))) {
          setShow(true);
        }
      } catch {
        // silencioso: sem notificação se a verificação falhar
      }
    }

    check();
    const timer = window.setInterval(check, POLL_MS);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  function dismiss() {
    if (request) localStorage.setItem(dismissKey(request.id), "1");
    setShow(false);
  }

  if (!show || request?.status !== "authorized") return null;

  return (
    <div className="fixed inset-x-0 top-0 z-[100] flex justify-center px-4 pt-4 pointer-events-none">
      <div className="pointer-events-auto w-full max-w-xl rounded-2xl border-2 border-emerald-300 bg-white dark:bg-gray-900 shadow-2xl shadow-emerald-500/20 overflow-hidden animate-slide-down">
        <div className="h-1.5 bg-gradient-to-r from-emerald-400 via-emerald-500 to-emerald-400" />
        <div className="p-5 sm:p-6 flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-950/50 flex items-center justify-center shrink-0">
            <ShieldCheck size={26} className="text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">
              Acesso ao Gmail autorizado!
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              O administrador liberou seu acesso à integração Gmail. Conecte sua conta Google para
              começar a usar seus e-mails no Sazam Workspace.
            </p>
            <div className="flex flex-wrap gap-2 mt-4">
              <Link
                to="/gmail"
                onClick={dismiss}
                className="btn-primary"
              >
                Conectar Gmail
                <ArrowRight size={16} />
              </Link>
              <button onClick={dismiss} className="btn-ghost">
                Agora não
              </button>
            </div>
          </div>
          <button
            onClick={dismiss}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all shrink-0"
            aria-label="Fechar notificação"
          >
            <X size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
