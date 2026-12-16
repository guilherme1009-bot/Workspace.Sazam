import { useState, type FormEvent } from "react";
import Modal from "@/components/ui/Modal";
import { updateUserName, type AdminUser } from "@/lib/admin";

interface EditUserModalProps {
  user: AdminUser | null;
  onClose: () => void;
  onSaved: () => void;
}

export default function EditUserModal({ user, onClose, onSaved }: EditUserModalProps) {
  if (!user) return null;
  return <EditUserForm key={user.user_id} user={user} onClose={onClose} onSaved={onSaved} />;
}

function EditUserForm({ user, onClose, onSaved }: { user: AdminUser; onClose: () => void; onSaved: () => void }) {
  const [fullName, setFullName] = useState(user.full_name);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await updateUserName(user.user_id, fullName.trim());
      onSaved();
      onClose();
    } catch {
      setError("Não foi possível salvar as alterações.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open onClose={busy ? () => {} : onClose} title="Editar usuário" size="sm">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="label">E-mail</label>
          <input className="input bg-gray-50" value={user.email} disabled />
        </div>
        <div>
          <label className="label" htmlFor="edit-user-name">Nome</label>
          <input
            id="edit-user-name"
            className="input"
            maxLength={120}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} disabled={busy} className="btn-secondary">
            Cancelar
          </button>
          <button type="submit" disabled={busy} className="btn-primary">
            {busy ? "Salvando..." : "Salvar"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
