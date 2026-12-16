import { useEffect, useState } from "react";
import { Users, UserCheck, UserPlus, Ban, Activity, FileText, HardDrive } from "lucide-react";
import { getDashboardStats, formatBytes, formatDateTime, type AdminStats } from "@/lib/admin";

export default function AdminDashboard() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    getDashboardStats()
      .then((data) => active && setStats(data))
      .catch(() => active && setError(true));
    return () => {
      active = false;
    };
  }, []);

  if (error) {
    return <p className="text-sm text-red-600">Não foi possível carregar os indicadores. Atualize a página para tentar novamente.</p>;
  }
  if (!stats) {
    return <div className="h-64 rounded-2xl bg-gray-100 animate-pulse" />;
  }

  const cards = [
    { label: "Usuários cadastrados", value: stats.total_users, icon: Users },
    { label: "Usuários ativos (30 dias)", value: stats.active_users_30d, icon: UserCheck },
    { label: "Novos cadastros (7 dias)", value: stats.new_users_7d, icon: UserPlus },
    { label: "Usuários bloqueados", value: stats.blocked_users, icon: Ban },
    { label: "Sessões ativas", value: stats.active_sessions, icon: Activity },
    { label: "Arquivos armazenados", value: stats.files_count, icon: FileText },
    { label: "Espaço utilizado", value: formatBytes(stats.storage_bytes), icon: HardDrive },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Visão geral</h1>
        <p className="text-sm text-gray-500 mt-1">Indicadores reais da plataforma.</p>
      </div>

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        {cards.map((card) => (
          <div key={card.label} className="card p-4 sm:p-5">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs sm:text-sm text-gray-500">{card.label}</p>
              <card.icon size={16} className="text-brand-600 shrink-0" />
            </div>
            <p className="text-xl sm:text-2xl font-semibold text-gray-900">{card.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card p-5">
          <h2 className="font-semibold text-gray-900 mb-3">Acessos recentes</h2>
          {stats.recent_logins.length === 0 ? (
            <p className="text-sm text-gray-400">Nenhum acesso registrado ainda.</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {stats.recent_logins.map((item) => (
                <li key={`${item.email}-${item.last_sign_in_at}`} className="py-2.5 flex items-center justify-between gap-3">
                  <span className="text-sm text-gray-700 truncate">{item.email}</span>
                  <span className="text-xs text-gray-400 shrink-0">{formatDateTime(item.last_sign_in_at)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card p-5">
          <h2 className="font-semibold text-gray-900 mb-3">Ações administrativas recentes</h2>
          {stats.recent_admin_actions.length === 0 ? (
            <p className="text-sm text-gray-400">Nenhuma ação administrativa registrada.</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {stats.recent_admin_actions.map((item) => (
                <li key={`${item.action}-${item.created_at}`} className="py-2.5 flex items-center justify-between gap-3">
                  <span className="text-sm text-gray-700">{item.action}</span>
                  <span className="text-xs text-gray-400 shrink-0">{formatDateTime(item.created_at)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
