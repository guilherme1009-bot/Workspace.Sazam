import { useState } from "react";
import Modal from "@/components/ui/Modal";

interface ConfirmActionModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  danger?: boolean;
  typedConfirmation?: string;
  reasonLabel?: string;
  busy: boolean;
  error: string | null;
  onConfirm: (reason: string) => void;
  onClose: () => void;
}

export default function ConfirmActionModal({
  open,
  title,
  description,
  confirmLabel,
  danger = false,
  typedConfirmation,
  reasonLabel,
  busy,
  error,
  onConfirm,
  onClose,
}: ConfirmActionModalProps) {
  const [typed, setTyped] = useState("");
  const [reason, setReason] = useState("");
  const reasonOk = !reasonLabel || reason.trim().length >= 10;
  const typedOk = !typedConfirmation || typed.trim().toLowerCase() === typedConfirmation.toLowerCase();
  const canConfirm = !busy && reasonOk && typedOk;

  return (
    <Modal
      open={open}
      onClose={busy ? () => {} : onClose}
      title={title}
      size="sm"
      footer={
        <>
          <button onClick={onClose} disabled={busy} className="btn-secondary">
            Cancelar
          </button>
          <button
            onClick={() => onConfirm(reason.trim())}
            disabled={!canConfirm}
            className={danger ? "inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50 transition-all" : "btn-primary"}
          >
            {busy ? "Aguarde..." : confirmLabel}
          </button>
        </>
      }
    >
      <p className="text-sm text-gray-600">{description}</p>
      {typedConfirmation && (
        <div className="mt-4">
          <label className="label">
            Digite <span className="font-semibold text-gray-900">{typedConfirmation}</span> para confirmar
          </label>
          <input className="input" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
        </div>
      )}
      {reasonLabel && (
        <div className="mt-4">
          <label className="label">{reasonLabel}</label>
          <textarea className="input min-h-24" maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} />
          <p className="text-xs text-gray-500 mt-1">Mínimo de 10 caracteres. O motivo fica registrado na auditoria.</p>
        </div>
      )}
      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
    </Modal>
  );
}
