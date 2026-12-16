import { useEffect, useState, useRef } from "react";
import { supabase } from "@/lib/supabase";
import {
  Plus,
  FolderClosed,
  FileText,
  Image as ImageIcon,
  Video,
  Music,
  Trash2,
  Download,
  Upload,
  File,
} from "lucide-react";
import type { FileItem } from "@/types/database";
import Modal from "@/components/ui/Modal";
import EmptyState from "@/components/ui/EmptyState";

function fileIcon(type: string) {
  if (type.startsWith("image/")) return ImageIcon;
  if (type.startsWith("video/")) return Video;
  if (type.startsWith("audio/")) return Music;
  if (type === "application/pdf") return FileText;
  return File;
}

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export default function Files() {
  const [files, setFiles] = useState<FileItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: "", type: "file", size: 0, url: "", folder: "" });
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { loadFiles(); }, []);

  async function loadFiles() {
    setLoading(true);
    const { data } = await supabase.from("files").select("*").order("created_at", { ascending: false });
    setFiles((data as FileItem[]) ?? []);
    setLoading(false);
  }

  async function createFile() {
    if (!form.name.trim()) return;
    const { data } = await supabase.from("files").insert({ name: form.name, type: form.type, size: form.size, url: form.url, folder: form.folder }).select().maybeSingle();
    if (data) {
      setFiles([data as FileItem, ...files]);
      setForm({ name: "", type: "file", size: 0, url: "", folder: "" });
      setModalOpen(false);
    }
  }

  async function deleteFile(id: string) {
    await supabase.from("files").delete().eq("id", id);
    setFiles(files.filter((f) => f.id !== id));
  }

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0];
    if (!selected) return;
    const reader = new FileReader();
    reader.onload = () => {
      setForm({
        name: selected.name,
        type: selected.type || "file",
        size: selected.size,
        url: reader.result as string,
        folder: "",
      });
    };
    reader.readAsDataURL(selected);
  }

  async function quickUpload() {
    if (fileInputRef.current) fileInputRef.current.click();
  }

  async function onUploadComplete() {
    if (form.name) await createFile();
  }

  const folders = [...new Set(files.map((f) => f.folder).filter(Boolean))];

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Arquivos</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Upload, pastas e visualização de documentos e mídia.</p>
        </div>
        <div className="flex items-center gap-2">
          <input ref={fileInputRef} type="file" className="hidden" onChange={(e) => { handleFileSelect(e); }} />
          <button onClick={() => { quickUpload(); }} className="btn-secondary">
            <Upload size={18} />
            <span className="hidden sm:inline">Enviar arquivo</span>
          </button>
          <button onClick={() => setModalOpen(true)} className="btn-primary">
            <Plus size={18} />
            Registrar arquivo
          </button>
        </div>
      </div>

      {folders.length > 0 && (
        <div className="card p-4">
          <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Pastas</h2>
          <div className="flex flex-wrap gap-2">
            {folders.map((f) => (
              <span key={f} className="badge bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 px-3 py-1.5">
                <FolderClosed size={14} />
                {f}
              </span>
            ))}
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <div key={i} className="h-32 rounded-2xl bg-gray-100 dark:bg-gray-800 animate-pulse" />)}
        </div>
      ) : files.length === 0 ? (
        <EmptyState
          icon={<FolderClosed size={28} />}
          title="Nenhum arquivo"
          description="Envie ou registre arquivos para manter tudo organizado. Integração com armazenamento em nuvem está preparada."
          action={<button onClick={() => setModalOpen(true)} className="btn-primary"><Plus size={18} />Registrar arquivo</button>}
        />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {files.map((f) => {
            const Icon = fileIcon(f.type);
            return (
              <div key={f.id} className="card p-4 group hover:shadow-md transition-all animate-slide-up">
                <div className="flex items-start justify-between mb-3">
                  <div className="w-12 h-12 rounded-xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center text-gray-500 dark:text-gray-400">
                    {f.url && f.type.startsWith("image/") ? (
                      <img src={f.url} alt={f.name} className="w-full h-full object-cover rounded-xl" />
                    ) : (
                      <Icon size={22} />
                    )}
                  </div>
                  <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-all">
                    {f.url && (
                      <a href={f.url} download={f.name} className="p-1.5 rounded-lg text-gray-400 hover:text-brand-600" aria-label="Baixar">
                        <Download size={14} />
                      </a>
                    )}
                    <button onClick={() => deleteFile(f.id)} className="p-1.5 rounded-lg text-gray-400 hover:text-red-500" aria-label="Excluir">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{f.name}</p>
                <p className="text-xs text-gray-400 mt-0.5">{formatSize(f.size)}</p>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Registrar arquivo"
        footer={<>
          <button onClick={() => setModalOpen(false)} className="btn-secondary">Cancelar</button>
          <button onClick={onUploadComplete} className="btn-primary">Salvar</button>
        </>}
      >
        <div className="space-y-4">
          <div>
            <label className="label">Nome do arquivo</label>
            <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="documento.pdf" autoFocus />
          </div>
          <div>
            <label className="label">Pasta</label>
            <input className="input" value={form.folder} onChange={(e) => setForm({ ...form, folder: e.target.value })} placeholder="Ex.: Projetos/2025" />
          </div>
          <div>
            <label className="label">Tipo</label>
            <select className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="file">Arquivo</option>
              <option value="application/pdf">PDF</option>
              <option value="image/png">Imagem</option>
              <option value="video/mp4">Vídeo</option>
              <option value="audio/mpeg">Áudio</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <input ref={fileInputRef} type="file" className="hidden" onChange={handleFileSelect} />
            <button onClick={quickUpload} className="btn-secondary">
              <Upload size={16} />
              Selecionar arquivo
            </button>
            {form.name && <span className="text-xs text-gray-500 truncate">{form.name}</span>}
          </div>
        </div>
      </Modal>
    </div>
  );
}
