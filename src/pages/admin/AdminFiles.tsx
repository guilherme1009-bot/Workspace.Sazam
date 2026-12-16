import { useEffect, useState } from "react";
import { FileText, Search, Trash2 } from "lucide-react";
import ConfirmActionModal from "@/components/admin/ConfirmActionModal";
import { deleteAdminFile, formatBytes, formatDateTime, getDashboardStats, listAdminFiles, type AdminFile } from "@/lib/admin";

export default function AdminFiles() {
  const [search, setSearch] = useState("");
  const [files, setFiles] = useState<AdminFile[] | null>(null);
  const [totalBytes, setTotalBytes] = useState<number | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [removing, setRemoving] = useState<AdminFile | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getDashboardStats()
      .then((stats) => active && setTotalBytes(stats.storage_bytes))
      .catch(() => active && setTotalBytes(null));
    return () => {
      active = false;
    };
  }, [reloadKey]);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      listAdminFiles(search.trim())
        .then((rows) => {
          if (!active) return;
          setFiles(rows);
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

  const remove = async (reason: string) => {
    if (!removing) return;
    setBusy(true);
    setActionError(null);
    try {
      await deleteAdminFile(removing.id, reason);
      setNotice(`Registro de "${removing.name}" removido.`);
      setRemoving(null);
      setReloadKey((k) => k + 1);
    } catch {
      setActionError("Não foi possível remover o registro. Tente novamente.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Arquivos</h1>
        <p className="text-sm text-gray-500 mt-1">
          Somente dados de identificação são exibidos. Conteúdo e links privados não aparecem nesta área.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 sm:max-w-md">
        <div className="card p-4">
          <p className="text-xs text-gray-500">Arquivos na plataforma</p>
          <p className="text-xl font-semibold text-gray-900 mt-1">{files ? files.length : "—"}{files && files.length === 200 ? "+" : ""}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-gray-500">Espaço total utilizado</p>
          <p className="text-xl font-semibold text-gray-900 mt-1">{totalBytes === null ? "—" : formatBytes(totalBytes)}</p>
        </div>
      </div>

      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          className="input pl-9"
          placeholder="Buscar por nome do arquivo ou e-mail do proprietário"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Buscar arquivos"
        />
      </div>

      {notice && <p className="text-sm text-brand-700 bg-brand-50 rounded-xl px-4 py-2.5">{notice}</p>}
      {loadError && <p className="text-sm text-red-600">Não foi possível carregar os arquivos.</p>}
      {files === null && !loadError && <div className="h-48 rounded-2xl bg-gray-100 animate-pulse" />}
      {files && files.length === 0 && <p className="text-sm text-gray-400 py-10 text-center">Nenhum arquivo encontrado.</p>}

      {files && files.length > 0 && (
        <>
          <div className="hidden md:block card overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Arquivo</th>
                  <th className="px-4 py-3 font-medium">Proprietário</th>
                  <th className="px-4 py-3 font-medium">Tipo</th>
                  <th className="px-4 py-3 font-medium">Tamanho</th>
                  <th className="px-4 py-3 font-medium">Enviado em</th>
                  <th className="px-4 py-3 font-medium">Pasta</th>
                  <th className="px-4 py-3 w-12" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {files.map((file) => (
                  <tr key={file.id} className="hover:bg-gray-50/70 transition-colors">
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-2 text-gray-900 font-medium">
                        <FileText size={14} className="text-brand-600 shrink-0" />
                        <span className="truncate max-w-[220px]">{file.name}</span>
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-600 truncate max-w-[200px]">{file.owner_email ?? "Conta removida"}</td>
                    <td className="px-4 py-3 text-gray-600">{file.type}</td>
                    <td className="px-4 py-3 text-gray-600">{formatBytes(Number(file.size))}</td>
                    <td className="px-4 py-3 text-gray-600">{formatDateTime(file.created_at)}</td>
                    <td className="px-4 py-3 text-gray-600">{file.folder || "Raiz"}</td>
                    <td className="px-4 py-3">
                      <button onClick={() => { setActionError(null); setRemoving(file); }} className="p-2 rounded-lg text-gray-500 hover:text-red-600 hover:bg-red-50" aria-label="Remover registro">
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="md:hidden space-y-3">
            {files.map((file) => (
              <li key={file.id} className="card p-4 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium text-gray-900 truncate">{file.name}</p>
                  <p className="text-xs text-gray-500 truncate">{file.owner_email ?? "Conta removida"}</p>
                  <p className="text-xs text-gray-400 mt-1">{file.type} · {formatBytes(Number(file.size))} · {formatDateTime(file.created_at)}</p>
                </div>
                <button onClick={() => { setActionError(null); setRemoving(file); }} className="p-2 rounded-lg text-gray-500 hover:text-red-600 hover:bg-red-50 shrink-0" aria-label="Remover registro">
                  <Trash2 size={16} />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {removing && (
        <ConfirmActionModal
          key={removing.id}
          open
          title="Remover registro de arquivo"
          description={`Isto remove "${removing.name}" da lista de arquivos do usuário. Informe o motivo para registrar a ação.`}
          confirmLabel="Remover registro"
          danger
          reasonLabel="Motivo da remoção"
          busy={busy}
          error={actionError}
          onConfirm={remove}
          onClose={() => setRemoving(null)}
        />
      )}
    </div>
  );
}
