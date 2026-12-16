import { useEffect, useState } from "react";
import { MoreHorizontal, Plus, Search } from "lucide-react";
import { useNavigate } from "react-router-dom";
import ConfirmActionModal from "@/components/admin/ConfirmActionModal";
import CreateUserModal from "@/components/admin/CreateUserModal";
import EditUserModal from "@/components/admin/EditUserModal";
import {
  deleteAdminUser,
  formatDateTime,
  listAdminUsers,
  revokeUserSessions,
  sendUserPasswordReset,
  setUserBlocked,
  type AdminUser,
} from "@/lib/admin";

type ActionKind = "block" | "unblock" | "revoke" | "reset" | "delete";

interface PendingAction {
  kind: ActionKind;
  user: AdminUser;
}

const ACTION_COPY: Record<ActionKind, { title: string; description: string; confirm: string; danger: boolean }> = {
  block: {
    title: "Bloquear usuário",
    description: "O usuário não poderá entrar nem continuar usando a conta até ser desbloqueado.",
    confirm: "Bloquear",
    danger: true,
  },
  unblock: {
    title: "Desbloquear usuário",
    description: "O usuário voltará a conseguir entrar na conta.",
    confirm: "Desbloquear",
    danger: false,
  },
  revoke: {
    title: "Encerrar sessões",
    description: "Todos os dispositivos conectados a esta conta serão desconectados.",
    confirm: "Encerrar sessões",
    danger: true,
  },
  reset: {
    title: "Redefinir senha",
    description: "Um e-mail com o link para criar uma nova senha será enviado ao usuário. Nenhuma senha atual é exibida.",
    confirm: "Enviar e-mail",
    danger: false,
  },
  delete: {
    title: "Remover usuário",
    description: "A conta e todos os dados associados (projetos, documentos, arquivos e configurações) serão apagados permanentemente.",
    confirm: "Remover definitivamente",
    danger: true,
  },
};

export default function AdminUsers() {
  const [search, setSearch] = useState("");
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<AdminUser | null>(null);
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      listAdminUsers(search.trim())
        .then((rows) => {
          if (!active) return;
          setUsers(rows);
          setLoadError(false);
        })
        .catch(() => {
          if (active) setLoadError(true);
        });
    }, 250);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [search, reloadKey]);

  const reload = () => setReloadKey((k) => k + 1);

  const runAction = async () => {
    if (!pending) return;
    setBusy(true);
    setActionError(null);
    try {
      const { kind, user } = pending;
      if (kind === "block") await setUserBlocked(user.user_id, true);
      if (kind === "unblock") await setUserBlocked(user.user_id, false);
      if (kind === "revoke") await revokeUserSessions(user.user_id);
      if (kind === "reset") await sendUserPasswordReset(user.user_id);
      if (kind === "delete") await deleteAdminUser(user.user_id, user.email);
      setNotice(`${ACTION_COPY[kind].title}: concluído para ${user.email}.`);
      setPending(null);
      reload();
    } catch {
      setActionError("Não foi possível concluir a ação. Tente novamente.");
    } finally {
      setBusy(false);
    }
  };

  const openPending = (kind: ActionKind, user: AdminUser) => {
    setOpenMenu(null);
    setNotice(null);
    setActionError(null);
    setPending({ kind, user });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Usuários</h1>
          <p className="text-sm text-gray-500 mt-1">Pesquise, crie e gerencie as contas da plataforma.</p>
        </div>
        <button onClick={() => setCreating(true)} className="btn-primary self-start sm:self-auto">
          <Plus size={16} />
          Criar usuário
        </button>
      </div>

      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          className="input pl-9"
          placeholder="Buscar por nome ou e-mail"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Buscar usuários"
        />
      </div>

      {notice && <p className="text-sm text-brand-700 bg-brand-50 rounded-xl px-4 py-2.5">{notice}</p>}
      {loadError && <p className="text-sm text-red-600">Não foi possível carregar os usuários.</p>}

      {users === null && !loadError && <div className="h-48 rounded-2xl bg-gray-100 animate-pulse" />}

      {users && users.length === 0 && <p className="text-sm text-gray-400 py-10 text-center">Nenhum usuário encontrado.</p>}

      {users && users.length > 0 && (
        <>
          <div className="hidden md:block card">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Usuário</th>
                  <th className="px-4 py-3 font-medium">Cadastro</th>
                  <th className="px-4 py-3 font-medium">Último acesso</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">ID</th>
                  <th className="px-4 py-3 w-12" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {users.map((user) => (
                  <tr key={user.user_id} className="hover:bg-gray-50/70 transition-colors">
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-900">{user.full_name || "Sem nome"}</p>
                      <p className="text-xs text-gray-500">{user.email}</p>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{formatDateTime(user.created_at)}</td>
                    <td className="px-4 py-3 text-gray-600">{formatDateTime(user.last_sign_in_at)}</td>
                    <td className="px-4 py-3"><StatusBadge user={user} /></td>
                    <td className="px-4 py-3 font-mono text-xs text-gray-500" title={user.user_id}>{user.user_id.slice(0, 8)}…</td>
                    <td className="px-4 py-3 relative">
                      <RowMenu
                        user={user}
                        open={openMenu === user.user_id}
                        onToggle={() => setOpenMenu(openMenu === user.user_id ? null : user.user_id)}
                        onEdit={() => { setOpenMenu(null); setEditing(user); }}
                        onActivity={() => { setOpenMenu(null); navigate(`/adm/atividade?q=${encodeURIComponent(user.email)}`); }}
                        onAction={(kind) => openPending(kind, user)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="md:hidden space-y-3">
            {users.map((user) => (
              <li key={user.user_id} className="card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-gray-900 truncate">{user.full_name || "Sem nome"}</p>
                    <p className="text-xs text-gray-500 truncate">{user.email}</p>
                  </div>
                  <StatusBadge user={user} />
                </div>
                <dl className="grid grid-cols-2 gap-2 text-xs text-gray-500 mt-3">
                  <div><dt>Cadastro</dt><dd className="text-gray-700">{formatDateTime(user.created_at)}</dd></div>
                  <div><dt>Último acesso</dt><dd className="text-gray-700">{formatDateTime(user.last_sign_in_at)}</dd></div>
                </dl>
                <div className="mt-3 flex justify-end">
                  <RowMenu
                    user={user}
                    open={openMenu === user.user_id}
                    onToggle={() => setOpenMenu(openMenu === user.user_id ? null : user.user_id)}
                    onEdit={() => { setOpenMenu(null); setEditing(user); }}
                        onActivity={() => { setOpenMenu(null); navigate(`/adm/atividade?q=${encodeURIComponent(user.email)}`); }}
                    onAction={(kind) => openPending(kind, user)}
                  />
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      <CreateUserModal open={creating} onClose={() => setCreating(false)} onCreated={reload} />
      <EditUserModal user={editing} onClose={() => setEditing(null)} onSaved={() => { setNotice("Dados do usuário atualizados."); reload(); }} />

      {pending && (
        <ConfirmActionModal
          key={`${pending.kind}-${pending.user.user_id}`}
          open
          title={ACTION_COPY[pending.kind].title}
          description={ACTION_COPY[pending.kind].description}
          confirmLabel={ACTION_COPY[pending.kind].confirm}
          danger={ACTION_COPY[pending.kind].danger}
          typedConfirmation={pending.kind === "delete" ? pending.user.email : undefined}
          busy={busy}
          error={actionError}
          onConfirm={runAction}
          onClose={() => setPending(null)}
        />
      )}
    </div>
  );
}

function StatusBadge({ user }: { user: AdminUser }) {
  if (user.is_admin_user) return <span className="badge bg-brand-50 text-brand-700">Administrador</span>;
  if (user.is_blocked) return <span className="badge bg-red-50 text-red-700">Bloqueado</span>;
  return <span className="badge bg-emerald-50 text-emerald-700">Ativo</span>;
}

function RowMenu({
  user,
  open,
  onToggle,
  onEdit,
  onActivity,
  onAction,
}: {
  user: AdminUser;
  open: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onActivity: () => void;
  onAction: (kind: ActionKind) => void;
}) {
  const item = "w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-lg transition-colors";
  const danger = "w-full text-left px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors";
  return (
    <div className="relative inline-block">
      <button onClick={onToggle} className="p-2 rounded-lg text-gray-500 hover:bg-gray-100" aria-label="Ações do usuário" aria-expanded={open}>
        <MoreHorizontal size={18} />
      </button>
      {open && (
        <div className="absolute right-0 z-20 mt-1 w-56 card p-1.5 shadow-lg">
          <button className={item} onClick={onEdit}>Editar dados</button>
          <button className={item} onClick={onActivity}>Ver atividade</button>
          <button className={item} onClick={() => onAction("reset")}>Redefinir senha</button>
          <button className={item} onClick={() => onAction("revoke")}>Encerrar sessões</button>
          {!user.is_admin_user && (
            <>
              <button className={item} onClick={() => onAction(user.is_blocked ? "unblock" : "block")}>
                {user.is_blocked ? "Desbloquear" : "Bloquear"}
              </button>
              <button className={danger} onClick={() => onAction("delete")}>Remover usuário</button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
