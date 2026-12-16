import { useState, type FormEvent } from "react";
import Modal from "@/components/ui/Modal";
import { createAdminUser } from "@/lib/admin";

interface CreateUserModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}

export default function CreateUserModal({ open, onClose, onCreated }: CreateUserModalProps) {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const close = () => {
    if (busy) return;
    setEmail("");
    setError(null);
    onClose();
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await createAdminUser(email);
      setEmail("");
      onCreated();
      onClose();
    } catch {
      setError("Não foi possível criar o usuário. Verifique o e-mail e tente novamente.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={close} title="Criar usuário" size="sm">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="label" htmlFor="new-user-email">E-mail</label>
          <input
            id="new-user-email"
            type="email"
            required
            className="input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="off"
          />
          <p className="text-xs text-gray-500 mt-2">
            A conta é criada com uma senha que ninguém conhece. O usuário recebe um e-mail para definir a própria senha.
          </p>
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={close} disabled={busy} className="btn-secondary">
            Cancelar
          </button>
          <button type="submit" disabled={busy} className="btn-primary">
            {busy ? "Criando..." : "Criar e enviar convite"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
