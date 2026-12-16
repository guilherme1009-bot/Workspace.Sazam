import { useEffect, useState } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import {
  Plus,
  FileText,
  Search,
  Trash2,
  Star,
  Clock,
  Share2,
  FolderOpen,
  RotateCcw,
  X,
} from "lucide-react";
import type { Document } from "@/types/database";
import EmptyState from "@/components/ui/EmptyState";

const FOLDERS = [
  { id: "meus", label: "Meus documentos", icon: FileText },
  { id: "recentes", label: "Recentes", icon: Clock },
  { id: "favoritos", label: "Favoritos", icon: Star },
  { id: "compartilhados", label: "Compartilhados", icon: Share2 },
  { id: "modelos", label: "Modelos", icon: FolderOpen },
  { id: "lixeira", label: "Lixeira", icon: Trash2 },
];

export default function Documents() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const projectId = searchParams.get("project");
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [activeFolder, setActiveFolder] = useState("meus");

  useEffect(() => {
    loadDocuments();
  }, [projectId, activeFolder]);

  async function loadDocuments() {
    setLoading(true);
    let q = supabase.from("documents").select("*").order("updated_at", { ascending: false });
    if (activeFolder === "lixeira") {
      q = q.eq("deleted", true);
    } else if (activeFolder === "favoritos") {
      q = q.eq("favorite", true).eq("deleted", false);
    } else {
      q = q.eq("deleted", false);
    }
    if (projectId) q = q.eq("project_id", projectId);
    const { data } = await q;
    setDocuments((data as Document[]) ?? []);
    setLoading(false);
  }

  async function createDocument() {
    const insert: Record<string, unknown> = { title: "Novo documento", content: "", folder: activeFolder };
    if (projectId) insert.project_id = projectId;
    const { data } = await supabase.from("documents").insert(insert).select().maybeSingle();
    if (data) navigate(`/documents/${data.id}`);
  }

  async function deleteDocument(id: string) {
    if (activeFolder === "lixeira") {
      await supabase.from("documents").delete().eq("id", id);
    } else {
      await supabase.from("documents").update({ deleted: true }).eq("id", id);
    }
    setDocuments(documents.filter((d) => d.id !== id));
  }

  async function restoreDocument(id: string) {
    await supabase.from("documents").update({ deleted: false }).eq("id", id);
    setDocuments(documents.filter((d) => d.id !== id));
  }

  async function toggleFavorite(id: string, current: boolean) {
    await supabase.from("documents").update({ favorite: !current }).eq("id", id);
    setDocuments(documents.map((d) => (d.id === id ? { ...d, favorite: !current } : d)));
  }

  const filtered = documents.filter((d) =>
    d.title.toLowerCase().includes(search.toLowerCase())
  );

  const currentFolder = FOLDERS.find((f) => f.id === activeFolder);
  const CurrentFolderIcon = currentFolder?.icon ?? FileText;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Documentos</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Editor profissional com IA integrada para escrever melhor e mais rápido.
          </p>
        </div>
        {activeFolder !== "lixeira" && (
          <button onClick={createDocument} className="btn-primary">
            <Plus size={18} />
            Novo documento
          </button>
        )}
      </div>

      {/* Folder tabs */}
      <div className="flex items-center gap-1 overflow-x-auto pb-1">
        {FOLDERS.map((f) => (
          <button
            key={f.id}
            onClick={() => setActiveFolder(f.id)}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${
              activeFolder === f.id
                ? "bg-brand-50 dark:bg-brand-950/30 text-brand-700 dark:text-brand-300"
                : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
            }`}
          >
            <f.icon size={15} />
            {f.label}
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          className="input pl-10"
          placeholder="Buscar documentos…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {search && (
          <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
            <X size={16} />
          </button>
        )}
      </div>

      {loading ? (
        <div className="space-y-2">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-16 rounded-xl bg-gray-100 dark:bg-gray-800 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={activeFolder === "lixeira" ? <Trash2 size={28} /> : <CurrentFolderIcon size={28} />}
          title={activeFolder === "lixeira" ? "Lixeira vazia" : search ? "Nenhum documento encontrado" : `${currentFolder?.label ?? "Documentos"} vazios`}
          description={activeFolder === "lixeira" ? "Documentos excluídos aparecerão aqui." : "Escreva com formatação rica e use a Elisa AI para melhorar, resumir e traduzir."}
          action={activeFolder !== "lixeira" && !search && (
            <button onClick={createDocument} className="btn-primary">
              <Plus size={18} />
              Criar documento
            </button>
          )}
        />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map((d) => (
            <div key={d.id} className="card p-4 group hover:shadow-md transition-all relative">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-950/30 flex items-center justify-center text-brand-600 dark:text-brand-400 shrink-0">
                  <FileText size={18} />
                </div>
                <Link to={activeFolder === "lixeira" ? "#" : `/documents/${d.id}`} className="flex-1 min-w-0">
                  <p className="font-medium text-sm text-gray-900 dark:text-white truncate group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
                    {d.title}
                  </p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {formatDate(d.updated_at)} · {d.word_count || 0} palavras
                  </p>
                </Link>
              </div>
              <div className="flex items-center gap-1 mt-3 opacity-0 group-hover:opacity-100 transition-all">
                {activeFolder === "lixeira" ? (
                  <>
                    <button
                      onClick={() => restoreDocument(d.id)}
                      className="p-1.5 rounded-lg text-gray-400 hover:text-green-500 hover:bg-green-50 dark:hover:bg-green-950/30"
                      title="Restaurar"
                    >
                      <RotateCcw size={15} />
                    </button>
                    <button
                      onClick={() => deleteDocument(d.id)}
                      className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30"
                      title="Excluir definitivamente"
                    >
                      <Trash2 size={15} />
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => toggleFavorite(d.id, d.favorite)}
                      className={`p-1.5 rounded-lg transition-all ${
                        d.favorite ? "text-yellow-500 hover:bg-yellow-50 dark:hover:bg-yellow-950/30" : "text-gray-400 hover:text-yellow-500 hover:bg-gray-100 dark:hover:bg-gray-800"
                      }`}
                      title={d.favorite ? "Remover dos favoritos" : "Adicionar aos favoritos"}
                    >
                      <Star size={15} fill={d.favorite ? "currentColor" : "none"} />
                    </button>
                    <button
                      onClick={() => deleteDocument(d.id)}
                      className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30"
                      title="Mover para lixeira"
                    >
                      <Trash2 size={15} />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
}
