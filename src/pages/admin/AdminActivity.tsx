import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { formatDateTime, getActivityFeed, type AdminActivityFeed } from "@/lib/admin";

const ADMIN_ACTION_LABELS: Record<string, string> = {
  admin_password_changed: "Senha administrativa alterada",
  user_blocked: "Usuário bloqueado",
  user_unblocked: "Usuário desbloqueado",
  user_sessions_revoked: "Sessões encerradas",
  user_created: "Usuário criado",
  user_deleted: "Usuário removido",
  user_name_updated: "Nome do usuário alterado",
  password_reset_requested: "Redefinição de senha enviada",
  file_record_deleted: "Registro de arquivo removido",
};

const AUTH_EVENT_LABELS: Record<string, string> = {
  login: "Login",
  logout: "Logout",
  login_failure: "Tentativa de login malsucedida",
  user_signedup: "Cadastro",
  user_modified: "Conta alterada",
  user_updated_password: "Senha alterada",
  user_recovery_requested: "Recuperação de senha solicitada",
  token_refreshed: "Sessão renovada",
};

export default function AdminActivity() {
  const [feed, setFeed] = useState<AdminActivityFeed | null>(null);
  const [error, setError] = useState(false);
  const [searchParams] = useSearchParams();
  const [filter, setFilter] = useState(searchParams.get("q") ?? "");

  useEffect(() => {
    let active = true;
    getActivityFeed()
      .then((data) => active && setFeed(data))
      .catch(() => active && setError(true));
    return () => {
      active = false;
    };
  }, []);

  const adminActions = useMemo(() => {
    const term = filter.trim().toLowerCase();
    if (!feed) return [];
    return feed.admin_actions.filter(
      (row) =>
        !term ||
        (row.target_email ?? "").toLowerCase().includes(term) ||
        (row.admin_email ?? "").toLowerCase().includes(term),
    );
  }, [feed, filter]);

  if (error) return <p className="text-sm text-red-600">Não foi possível carregar a atividade.</p>;
  if (!feed) return <div className="h-64 rounded-2xl bg-gray-100 animate-pulse" />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Atividade e segurança</h1>
        <p className="text-sm text-gray-500 mt-1">Registros de acessos e ações administrativas. Endereços IP não são armazenados.</p>
      </div>

      <section className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h2 className="font-semibold text-gray-900">Ações administrativas</h2>
          <div className="relative sm:w-72">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              className="input pl-9"
              placeholder="Filtrar por e-mail"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              aria-label="Filtrar ações por e-mail"
            />
          </div>
        </div>
        <div className="card overflow-hidden">
          {adminActions.length === 0 ? (
            <p className="text-sm text-gray-400 p-5">Nenhuma ação encontrada.</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {adminActions.map((row, i) => (
                <li key={`${row.action}-${row.created_at}-${i}`} className="px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-900">{ADMIN_ACTION_LABELS[row.action] ?? row.action}</p>
                    <p className="text-xs text-gray-500 truncate">
                      Por {row.admin_email ?? "administrador removido"}
                      {row.target_email ? ` · Usuário: ${row.target_email}` : ""}
                    </p>
                  </div>
                  <span className="text-xs text-gray-400 shrink-0">{formatDateTime(row.created_at)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-semibold text-gray-900">Eventos de autenticação</h2>
        <div className="card overflow-hidden">
          {feed.auth_events.length === 0 ? (
            <p className="text-sm text-gray-400 p-5">Nenhum evento registrado.</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {feed.auth_events.map((row, i) => (
                <li key={`${row.action}-${row.created_at}-${i}`} className="px-4 py-3 flex items-center justify-between gap-4">
                  <span className={`text-sm ${row.action === "login_failure" ? "text-red-600" : "text-gray-700"}`}>
                    {AUTH_EVENT_LABELS[row.action] ?? row.action}
                  </span>
                  <span className="text-xs text-gray-400 shrink-0">{formatDateTime(row.created_at)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
