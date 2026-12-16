import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/lib/supabase";
import {
  Table2,
  Plus,
  Trash2,
  Download,
  ArrowLeft,
  Save,
  Search,
  FileSpreadsheet,
  Loader2,
  Pencil,
  Check,
  X,
} from "lucide-react";
import type { Spreadsheet } from "@/types/database";
import {
  createEmptySheet,
  getCell,
  setCellValue,
  colLabel,
  parseNumber,
  exportToExcel,
  DEFAULT_ROWS,
  DEFAULT_COLS,
  type SheetData,
} from "@/lib/spreadsheet";
import Modal from "@/components/ui/Modal";
import EmptyState from "@/components/ui/EmptyState";

type View = "list" | "editor";

export default function Sheets() {
  const [view, setView] = useState<View>("list");
  const [sheets, setSheets] = useState<Spreadsheet[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [activeSheet, setActiveSheet] = useState<Spreadsheet | null>(null);

  const loadSheets = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error } = await supabase
      .from("spreadsheets")
      .select("*")
      .order("updated_at", { ascending: false });
    if (error) {
      setError(error.message);
    } else {
      setSheets((data as Spreadsheet[]) ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadSheets();
  }, [loadSheets]);

  async function handleCreate() {
    const name = newName.trim() || "Planilha sem título";
    const { data, error } = await supabase
      .from("spreadsheets")
      .insert({ name, data: createEmptySheet() })
      .select()
      .maybeSingle();
    if (error) {
      setError(error.message);
      return;
    }
    const sheet = data as Spreadsheet;
    setSheets([sheet, ...sheets]);
    setCreateOpen(false);
    setNewName("");
    setActiveSheet(sheet);
    setView("editor");
  }

  async function handleDelete(id: string) {
    const { error } = await supabase.from("spreadsheets").delete().eq("id", id);
    if (error) {
      setError(error.message);
      return;
    }
    setSheets(sheets.filter((s) => s.id !== id));
  }

  function openSheet(sheet: Spreadsheet) {
    setActiveSheet(sheet);
    setView("editor");
  }

  async function handleSaveSheet(updatedData: SheetData, newName?: string) {
    if (!activeSheet) return;
    const updates: Record<string, unknown> = { data: updatedData };
    if (newName !== undefined) updates.name = newName;
    const { data, error } = await supabase
      .from("spreadsheets")
      .update(updates)
      .eq("id", activeSheet.id)
      .select()
      .maybeSingle();
    if (error) {
      setError(error.message);
      return;
    }
    if (data) {
      const updated = data as Spreadsheet;
      setActiveSheet(updated);
      setSheets((prev) =>
        prev.map((s) => (s.id === updated.id ? updated : s))
      );
    }
  }

  const filtered = sheets.filter((s) =>
    s.name.toLowerCase().includes(search.toLowerCase())
  );

  if (view === "editor" && activeSheet) {
    return (
      <SpreadsheetEditor
        sheet={activeSheet}
        onBack={() => {
          setView("list");
          setActiveSheet(null);
          loadSheets();
        }}
        onSave={handleSaveSheet}
      />
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Planilhas</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Crie e edite suas planilhas diretamente no Sazam Workspace.
          </p>
        </div>
        <button onClick={() => setCreateOpen(true)} className="btn-primary">
          <Plus size={18} />
          Nova planilha
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 text-sm">
          {error}
        </div>
      )}

      <div className="relative max-w-md">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          className="input pl-9 text-sm"
          placeholder="Buscar planilhas…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-28 rounded-2xl bg-gray-100 dark:bg-gray-800 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<FileSpreadsheet size={28} />}
          title={search ? "Nenhuma planilha encontrada" : "Nenhuma planilha"}
          description={search ? "Tente outro termo de busca." : "Crie sua primeira planilha para começar."}
          action={
            !search ? (
              <button onClick={() => setCreateOpen(true)} className="btn-primary">
                <Plus size={18} />
                Nova planilha
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((sheet) => (
            <div
              key={sheet.id}
              className="card p-4 group hover:shadow-md transition-all animate-slide-up flex flex-col gap-3"
            >
              <div className="flex items-start gap-3 cursor-pointer" onClick={() => openSheet(sheet)}>
                <div className="w-11 h-11 rounded-xl bg-green-100 dark:bg-green-950/40 flex items-center justify-center shrink-0">
                  <Table2 size={22} className="text-green-600 dark:text-green-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                    {sheet.name}
                  </p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    Atualizada em {formatDate(sheet.updated_at)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all">
                <button
                  onClick={() => openSheet(sheet)}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-brand-600 text-xs"
                >
                  Abrir
                </button>
                <button
                  onClick={() => handleDelete(sheet.id)}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 text-xs ml-auto"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={createOpen}
        onClose={() => {
          setCreateOpen(false);
          setNewName("");
        }}
        title="Nova planilha"
        footer={
          <>
            <button onClick={() => { setCreateOpen(false); setNewName(""); }} className="btn-secondary">
              Cancelar
            </button>
            <button onClick={handleCreate} className="btn-primary">
              <Plus size={16} />
              Criar
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Dê um nome para sua nova planilha. Você poderá renomear a qualquer momento.
          </p>
          <div>
            <label className="label">Nome</label>
            <input
              className="input"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Ex.: Orçamento 2026"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === "Enter") handleCreate();
              }}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// --- Editor ---

interface EditorProps {
  sheet: Spreadsheet;
  onBack: () => void;
  onSave: (data: SheetData, newName?: string) => Promise<void>;
}

export function SpreadsheetEditor({ sheet, onBack, onSave }: EditorProps) {
  const [data, setData] = useState<SheetData>(
    Array.isArray(sheet.data) && sheet.data.length > 0
      ? sheet.data
      : createEmptySheet()
  );
  const [selected, setSelected] = useState<{ row: number; col: number }>({ row: 0, col: 0 });
  const [editing, setEditing] = useState<{ row: number; col: number } | null>(null);
  const [editValue, setEditValue] = useState("");
  const [name, setName] = useState(sheet.name);
  const [renaming, setRenaming] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [dirty, setDirty] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  // Adjust data dimensions if loaded sheet is smaller than default
  useEffect(() => {
    setData((prev) => {
      const rows = Math.max(prev.length, DEFAULT_ROWS);
      const cols = Math.max(prev[0]?.length ?? 0, DEFAULT_COLS);
      const next = Array.from({ length: rows }, (_, r) =>
        Array.from({ length: cols }, (_, c) =>
          prev[r]?.[c] ?? { v: null }
        )
      );
      return next;
    });
  }, []);

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
    }
  }, [editing]);

  function startEdit(row: number, col: number) {
    const cell = getCell(data, row, col);
    setEditing({ row, col });
    setEditValue(cell.v === null ? "" : String(cell.v));
  }

  function commitEdit() {
    if (!editing) return;
    const parsed = parseNumber(editValue);
    setData((prev) => setCellValue(prev, editing.row, editing.col, parsed));
    setEditing(null);
    setDirty(true);
  }

  function cancelEdit() {
    setEditing(null);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (editing) {
      if (e.key === "Enter") {
        e.preventDefault();
        commitEdit();
        setSelected({ row: Math.min(editing.row + 1, data.length - 1), col: editing.col });
      } else if (e.key === "Escape") {
        e.preventDefault();
        cancelEdit();
      } else if (e.key === "Tab") {
        e.preventDefault();
        commitEdit();
        setSelected({ row: editing.row, col: Math.min(editing.col + 1, (data[0]?.length ?? 1) - 1) });
      }
      return;
    }
    const { row, col } = selected;
    const maxRow = data.length - 1;
    const maxCol = (data[0]?.length ?? 1) - 1;
    if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelected({ row: Math.max(0, row - 1), col });
    } else if (e.key === "ArrowDown" || e.key === "Enter") {
      e.preventDefault();
      setSelected({ row: Math.min(maxRow, row + 1), col });
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      setSelected({ row, col: Math.max(0, col - 1) });
    } else if (e.key === "ArrowRight" || e.key === "Tab") {
      e.preventDefault();
      setSelected({ row, col: Math.min(maxCol, col + 1) });
    } else if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      setData((prev) => setCellValue(prev, row, col, null));
      setDirty(true);
    } else if (e.key === "F2" || (e.key.length === 1 && !e.ctrlKey && !e.metaKey)) {
      e.preventDefault();
      startEdit(row, col);
      if (e.key.length === 1) setEditValue(e.key);
    }
  }

  async function handleSave() {
    setSaving(true);
    await onSave(data, renaming ? name : undefined);
    setSaving(false);
    setSavedAt(new Date());
    setDirty(false);
    setRenaming(false);
  }

  async function handleExport() {
    exportToExcel(name, data);
  }

  const visibleCols = Math.min(data[0]?.length ?? DEFAULT_COLS, 26);
  const visibleRows = data.length;

  return (
    <div className="max-w-6xl mx-auto space-y-4" onKeyDown={handleKeyDown} tabIndex={0}>
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3 min-w-0">
          <button onClick={onBack} className="btn-secondary shrink-0">
            <ArrowLeft size={18} />
            <span className="hidden sm:inline">Voltar</span>
          </button>
          {renaming ? (
            <div className="flex items-center gap-1">
              <input
                className="input text-lg font-bold py-1 px-2"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSave();
                  if (e.key === "Escape") setRenaming(false);
                }}
              />
              <button onClick={() => setRenaming(false)} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-900 dark:hover:text-white">
                <X size={16} />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 min-w-0">
              <h1 className="text-xl font-bold text-gray-900 dark:text-white truncate">{name}</h1>
              <button
                onClick={() => setRenaming(true)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-brand-600 transition-all shrink-0"
                aria-label="Renomear"
              >
                <Pencil size={16} />
              </button>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button onClick={handleExport} className="btn-secondary">
            <Download size={18} />
            <span className="hidden sm:inline">Exportar Excel</span>
          </button>
          <button onClick={handleSave} disabled={saving} className="btn-primary">
            {saving ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Salvando…
              </>
            ) : (
              <>
                <Save size={16} />
                Salvar
              </>
            )}
          </button>
        </div>
      </div>

      {/* Status bar */}
      <div className="flex items-center gap-2 text-xs text-gray-400">
        {dirty ? (
          <span className="text-amber-500">Alterações não salvas</span>
        ) : savedAt ? (
          <span className="flex items-center gap-1 text-green-500">
            <Check size={12} />
            Salvo às {savedAt.toLocaleTimeString("pt-BR")}
          </span>
        ) : (
          <span>Pronto para editar</span>
        )}
      </div>

      {/* Grid */}
      <div className="card overflow-hidden">
        <div className="overflow-auto" style={{ maxHeight: "calc(100vh - 16rem)" }} ref={gridRef}>
          <table className="border-collapse">
            <thead className="sticky top-0 z-10">
              <tr>
                <th className="w-10 h-9 bg-gray-50 dark:bg-gray-800 border-b border-r border-gray-200 dark:border-gray-700 sticky left-0 z-20" />
                {Array.from({ length: visibleCols }, (_, c) => (
                  <th
                    key={c}
                    className="min-w-[100px] h-9 px-2 text-center text-xs font-semibold text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-800 border-b border-r border-gray-200 dark:border-gray-700 select-none"
                  >
                    {colLabel(c)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: visibleRows }, (_, r) => (
                <tr key={r}>
                  <td
                    className="w-10 h-9 px-2 text-center text-xs font-medium text-gray-400 bg-gray-50 dark:bg-gray-800 border-b border-r border-gray-200 dark:border-gray-700 sticky left-0 select-none"
                  >
                    {r + 1}
                  </td>
                  {Array.from({ length: visibleCols }, (_, c) => {
                    const cell = getCell(data, r, c);
                    const isSelected = selected.row === r && selected.col === c;
                    const isEditing = editing?.row === r && editing?.col === c;
                    return (
                      <td
                        key={c}
                        className={`relative border-b border-r border-gray-200 dark:border-gray-700 ${
                          isSelected ? "ring-2 ring-brand-500 ring-inset z-[1]" : ""
                        }`}
                        onClick={() => {
                          setSelected({ row: r, col: c });
                          if (!isEditing) {
                            // single click selects; double-click edits
                          }
                        }}
                        onDoubleClick={() => {
                          setSelected({ row: r, col: c });
                          startEdit(r, c);
                        }}
                      >
                        {isEditing ? (
                          <input
                            ref={inputRef}
                            className="absolute inset-0 w-full h-full px-2 text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white outline-none border-2 border-brand-500"
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onBlur={commitEdit}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                commitEdit();
                                setSelected({ row: Math.min(r + 1, data.length - 1), col: c });
                              } else if (e.key === "Escape") {
                                e.preventDefault();
                                cancelEdit();
                              } else if (e.key === "Tab") {
                                e.preventDefault();
                                commitEdit();
                                setSelected({ row: r, col: Math.min(c + 1, visibleCols - 1) });
                              }
                            }}
                          />
                        ) : (
                          <div className="px-2 h-9 flex items-center text-sm text-gray-900 dark:text-white overflow-hidden whitespace-nowrap">
                            {typeof cell.v === "number"
                              ? cell.v
                              : cell.v ?? ""}
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Hint */}
      <p className="text-xs text-gray-400 px-1">
        Dica: clique duas vezes para editar uma célula. Use as setas para navegar e Enter para confirmar.
      </p>
    </div>
  );
}
