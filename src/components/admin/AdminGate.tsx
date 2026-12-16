import { useEffect, useState, type ReactNode } from "react";
import { useAuth } from "@/context/AuthContext";
import { getAdminStatus, type AdminStatus } from "@/lib/admin";
import AdminLogin from "@/pages/admin/AdminLogin";
import AdminPasswordChange from "@/pages/admin/AdminPasswordChange";
import { LogOut, ShieldAlert, Loader2 } from "lucide-react";

type GateState =
  | { kind: "loading" }
  | { kind: "error" }
  | { kind: "ready"; status: AdminStatus };

export default function AdminGate({ children }: { children: ReactNode }) {
  const { session, loading: authLoading, signOut } = useAuth();
  const [gate, setGate] = useState<GateState>({ kind: "loading" });
  const [retryKey, setRetryKey] = useState(0);
  const userId = session?.user.id ?? null;

  useEffect(() => {
    if (!userId) return;
    let active = true;
    setGate({ kind: "loading" });
    getAdminStatus()
      .then((status) => {
        if (active) setGate({ kind: "ready", status });
      })
      .catch(() => {
        if (active) setGate({ kind: "error" });
      });
    return () => {
      active = false;
    };
  }, [userId, retryKey]);

  if (authLoading) return <CenteredSpinner />;
  if (!session) return <AdminLogin />;
  if (gate.kind === "loading") return <CenteredSpinner />;

  if (gate.kind === "error") {
    return (
      <Notice
        title="Não foi possível verificar o acesso"
        description="Tente novamente em instantes."
        actionLabel="Tentar novamente"
        onAction={() => setRetryKey((k) => k + 1)}
        onSignOut={signOut}
      />
    );
  }

  if (!gate.status.is_admin) {
    return (
      <Notice
        title="Acesso restrito"
        description="Esta área é exclusiva da administração do SAZAM Workspace."
        onSignOut={signOut}
      />
    );
  }

  if (gate.status.must_change_password) {
    return (
      <AdminPasswordChange
        onDone={() => setGate({ kind: "ready", status: { ...gate.status, must_change_password: false } })}
      />
    );
  }

  return <>{children}</>;
}

function CenteredSpinner() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <Loader2 className="animate-spin text-brand-600" size={28} />
    </div>
  );
}

function Notice({
  title,
  description,
  actionLabel,
  onAction,
  onSignOut,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  onSignOut: () => Promise<void>;
}) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="card w-full max-w-sm p-6 text-center">
        <div className="mx-auto w-12 h-12 rounded-xl bg-gray-100 flex items-center justify-center text-gray-700 mb-4">
          <ShieldAlert size={22} />
        </div>
        <h1 className="text-lg font-semibold text-gray-900">{title}</h1>
        <p className="text-sm text-gray-500 mt-1 mb-6">{description}</p>
        <div className="flex flex-col gap-2">
          {actionLabel && onAction && (
            <button onClick={onAction} className="btn-primary">
              {actionLabel}
            </button>
          )}
          <button onClick={() => onSignOut()} className="btn-secondary">
            <LogOut size={16} />
            Sair
          </button>
        </div>
      </div>
    </div>
  );
}
