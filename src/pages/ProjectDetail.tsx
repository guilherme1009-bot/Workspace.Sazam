import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import {
  ArrowLeft,
  FileText,
  StickyNote,
  CheckSquare,
  Sparkles,
  FolderKanban,
  Trash2,
  Plus,
} from "lucide-react";
import type { Project, Document, Note, Task, Conversation } from "@/types/database";

export default function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [project, setProject] = useState<Project | null>(null);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    let active = true;
    (async () => {
      const [p, d, n, t, c] = await Promise.all([
        supabase.from("projects").select("*").eq("id", id).maybeSingle(),
        supabase.from("documents").select("*").eq("project_id", id).order("updated_at", { ascending: false }),
        supabase.from("notes").select("*").eq("project_id", id).order("updated_at", { ascending: false }),
        supabase.from("tasks").select("*").eq("project_id", id).order("created_at", { ascending: false }),
        supabase.from("conversations").select("*").eq("project_id", id).order("updated_at", { ascending: false }),
      ]);
      if (!active) return;
      setProject(p.data as Project | null);
      setDocuments((d.data as Document[]) ?? []);
      setNotes((n.data as Note[]) ?? []);
      setTasks((t.data as Task[]) ?? []);
      setConversations((c.data as Conversation[]) ?? []);
      setLoading(false);
    })();
    return () => { active = false; };
  }, [id]);

  async function deleteProject() {
    if (!id || !project) return;
    if (!confirm(`Excluir o projeto "${project.name}"? Todo o conteúdo vinculado será desvinculado.`)) return;
    await supabase.from("projects").delete().eq("id", id);
    navigate("/projects");
  }

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto">
        <div className="h-32 rounded-2xl bg-gray-100 dark:bg-gray-800 animate-pulse" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="max-w-5xl mx-auto text-center py-16">
        <p className="text-gray-500">Projeto não encontrado.</p>
        <Link to="/projects" className="btn-secondary mt-4">Voltar</Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <Link to="/projects" className="btn-ghost w-fit">
        <ArrowLeft size={16} />
        Projetos
      </Link>

      <div className="card p-6">
        <div className="flex items-start gap-4">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center text-white shrink-0"
            style={{ backgroundColor: project.color }}
          >
            <FolderKanban size={26} />
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{project.name}</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              {project.description || "Sem descrição"}
            </p>
          </div>
          <button onClick={deleteProject} className="btn-ghost text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30">
            <Trash2 size={18} />
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <ContentSection
          title="Documentos"
          icon={<FileText size={18} />}
          items={documents.map((d) => ({ id: d.id, title: d.title, sub: formatDate(d.updated_at), link: `/documents/${d.id}` }))}
          onAdd={() => navigate(`/documents?project=${id}`)}
        />
        <ContentSection
          title="Notas"
          icon={<StickyNote size={18} />}
          items={notes.map((n) => ({ id: n.id, title: n.title, sub: n.category, link: "/notes" }))}
        />
        <ContentSection
          title="Tarefas"
          icon={<CheckSquare size={18} />}
          items={tasks.map((t) => ({ id: t.id, title: t.title, sub: `Prioridade: ${t.priority}`, link: "/tasks" }))}
        />
        <ContentSection
          title="Conversas de IA"
          icon={<Sparkles size={18} />}
          items={conversations.map((c) => ({ id: c.id, title: c.title, sub: formatDate(c.updated_at), link: "/ai" }))}
        />
      </div>
    </div>
  );
}

function ContentSection({
  title,
  icon,
  items,
  onAdd,
}: {
  title: string;
  icon: React.ReactNode;
  items: { id: string; title: string; sub: string; link: string }[];
  onAdd?: () => void;
}) {
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-semibold text-sm text-gray-900 dark:text-white flex items-center gap-2">
          <span className="text-gray-400">{icon}</span>
          {title}
          <span className="badge bg-gray-100 dark:bg-gray-800 text-gray-500">{items.length}</span>
        </h2>
        {onAdd && (
          <button onClick={onAdd} className="p-1.5 rounded-lg text-gray-400 hover:text-brand-600 hover:bg-brand-50 dark:hover:bg-brand-950/30 transition-all">
            <Plus size={16} />
          </button>
        )}
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-gray-400 py-4 text-center">Nenhum item.</p>
      ) : (
        <div className="space-y-1">
          {items.map((it) => (
            <Link
              key={it.id}
              to={it.link}
              className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800/60 transition-all"
            >
              <span className="flex-1 text-sm text-gray-700 dark:text-gray-200 truncate">{it.title}</span>
              <span className="text-xs text-gray-400">{it.sub}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("pt-BR");
}
