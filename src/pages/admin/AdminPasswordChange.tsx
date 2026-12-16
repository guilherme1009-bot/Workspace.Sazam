import { useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase";
import { completeAdminPasswordChange } from "@/lib/admin";
import { KeyRound, Loader2 } from "lucide-react";

const MIN_LENGTH = 12;

export default function AdminPasswordChange({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < MIN_LENGTH) {
      setError(`A nova senha deve ter pelo menos ${MIN_LENGTH} caracteres.`);
      return;
    }
    if (password !== confirm) {
      setError("As senhas não coincidem.");
      return;
    }
    setBusy(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    if (updateError) {
      console.error("Admin password update failed:", updateError.message);
      setBusy(false);
      setError("Não foi possível alterar a senha. Tente novamente.");
      return;
    }
    try {
      await completeAdminPasswordChange();
      onDone();
    } catch {
      setError("Não foi possível concluir a alteração. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="card w-full max-w-sm p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-brand-50 flex items-center justify-center text-brand-600">
            <KeyRound size={20} />
          </div>
          <h1 className="text-lg font-semibold text-gray-900">Defina sua nova senha</h1>
        </div>
        <p className="text-sm text-gray-500 mb-6">
          Por segurança, troque a senha inicial antes de acessar a administração.
        </p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label" htmlFor="new-password">Nova senha</label>
            <input
              id="new-password"
              type="password"
              autoComplete="new-password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="label" htmlFor="confirm-password">Confirmar nova senha</label>
            <input
              id="confirm-password"
              type="password"
              autoComplete="new-password"
              className="input"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
            />
          </div>
          {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
          <button type="submit" className="btn-primary w-full" disabled={busy}>
            {busy && <Loader2 size={16} className="animate-spin" />}
            Salvar nova senha
          </button>
        </form>
      </div>
    </div>
  );
}
