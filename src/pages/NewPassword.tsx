import { useState, type FormEvent } from "react";
import { useAuth } from "@/context/AuthContext";
import { setNewPassword } from "@/lib/passwordReset";
import { KeyRound, Loader2 } from "lucide-react";

const MIN_LENGTH = 8;

export default function NewPassword() {
  const { completePasswordRecovery } = useAuth();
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
    const ok = await setNewPassword(password);
    setBusy(false);
    if (ok) completePasswordRecovery();
    else setError("Não foi possível salvar a nova senha. Solicite um novo link ao administrador.");
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="card w-full max-w-sm p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-brand-50 flex items-center justify-center text-brand-600">
            <KeyRound size={20} />
          </div>
          <h1 className="text-lg font-semibold text-gray-900">Crie sua nova senha</h1>
        </div>
        <p className="text-sm text-gray-500 mb-6">Escolha uma senha com pelo menos {MIN_LENGTH} caracteres.</p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label" htmlFor="recovery-password">Nova senha</label>
            <input
              id="recovery-password"
              type="password"
              autoComplete="new-password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="label" htmlFor="recovery-confirm">Confirmar nova senha</label>
            <input
              id="recovery-confirm"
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
