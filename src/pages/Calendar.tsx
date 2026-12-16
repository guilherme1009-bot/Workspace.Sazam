import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Plus, ChevronLeft, ChevronRight, Calendar as CalIcon, Trash2 } from "lucide-react";
import type { CalendarEvent } from "@/types/database";
import Modal from "@/components/ui/Modal";
import EmptyState from "@/components/ui/EmptyState";

const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const MONTHS = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

function formatDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function formatEventTime(event: CalendarEvent): string {
  return new Date(event.start_time).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

export default function Calendar() {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [current, setCurrent] = useState(new Date());
  const [view, setView] = useState<"month" | "week">("month");
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ title: "", description: "", start_date: "", start_time: "09:00", end_time: "10:00" });
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  useEffect(() => { loadEvents(); }, []);

  async function loadEvents() {
    setLoading(true);
    const { data } = await supabase.from("events").select("*").order("start_time", { ascending: true });
    setEvents((data as CalendarEvent[]) ?? []);
    setLoading(false);
  }

  async function createEvent() {
    if (!form.title.trim() || !form.start_date) return;
    const start_time = new Date(`${form.start_date}T${form.start_time}:00`).toISOString();
    const end_time = new Date(`${form.start_date}T${form.end_time}:00`).toISOString();
    const { data } = await supabase.from("events").insert({ title: form.title, description: form.description, start_time, end_time }).select().maybeSingle();
    if (data) {
      setEvents([...events, data as CalendarEvent].sort((a, b) => a.start_time.localeCompare(b.start_time)));
      setForm({ title: "", description: "", start_date: "", start_time: "09:00", end_time: "10:00" });
      setModalOpen(false);
    }
  }

  async function deleteEvent(id: string) {
    await supabase.from("events").delete().eq("id", id);
    setEvents(events.filter((e) => e.id !== id));
  }

  function getEventsForDate(dateStr: string) {
    return events
      .filter((e) => formatDateKey(new Date(e.start_time)) === dateStr)
      .sort((a, b) => a.start_time.localeCompare(b.start_time));
  }

  const year = current.getFullYear();
  const month = current.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  function prevMonth() { setCurrent(new Date(year, month - 1, 1)); }
  function nextMonth() { setCurrent(new Date(year, month + 1, 1)); }
  function prevWeek() { setCurrent(new Date(current.getTime() - 7 * 86400000)); }
  function nextWeek() { setCurrent(new Date(current.getTime() + 7 * 86400000)); }

  const weekStart = new Date(year, month, current.getDate() - current.getDay());

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Agenda</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Calendário mensal e semanal com eventos e lembretes.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex bg-gray-100 dark:bg-gray-800 rounded-xl p-0.5">
            <button onClick={() => setView("month")} className={`px-3 py-1.5 rounded-lg text-sm transition-all ${view === "month" ? "bg-white dark:bg-gray-700 text-brand-600 dark:text-brand-400 shadow-sm" : "text-gray-400"}`}>Mês</button>
            <button onClick={() => setView("week")} className={`px-3 py-1.5 rounded-lg text-sm transition-all ${view === "week" ? "bg-white dark:bg-gray-700 text-brand-600 dark:text-brand-400 shadow-sm" : "text-gray-400"}`}>Semana</button>
          </div>
          <button onClick={() => { const today = formatDateKey(new Date()); setSelectedDate(today); setForm({ ...form, start_date: today }); setModalOpen(true); }} className="btn-primary">
            <Plus size={18} />
            Novo evento
          </button>
        </div>
      </div>

      <div className="card p-3 sm:p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-gray-900 dark:text-white">
            {MONTHS[month]} {year}
          </h2>
          <div className="flex items-center gap-1">
            <button onClick={view === "month" ? prevMonth : prevWeek} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800 transition-all">
              <ChevronLeft size={18} />
            </button>
            <button onClick={() => setCurrent(new Date())} className="px-2 py-1 rounded-lg text-xs text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all">Hoje</button>
            <button onClick={view === "month" ? nextMonth : nextWeek} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800 transition-all">
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="h-64 rounded-xl bg-gray-100 dark:bg-gray-800 animate-pulse" />
        ) : view === "month" ? (
          <div>
            <div className="grid grid-cols-7 border-b border-gray-200 mb-1">
              {WEEKDAYS.map((d) => <div key={d} className="text-center text-xs font-semibold text-gray-400 py-2">{d}</div>)}
            </div>
            <div className="overflow-x-auto -mx-1 px-1"><div className="grid grid-cols-7 border-l border-t border-gray-200 min-w-[560px]">
              {[...Array(firstDay)].map((_, i) => <div key={`e-${i}`} />)}
              {[...Array(daysInMonth)].map((_, i) => {
                const day = i + 1;
                const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
                const dayEvents = getEventsForDate(dateStr);
                const isToday = dateStr === formatDateKey(new Date());
                return (
                  <button
                    key={day}
                    onClick={() => { setSelectedDate(dateStr); setForm({ ...form, start_date: dateStr }); setModalOpen(true); }}
                    className={`min-h-20 sm:min-h-24 p-1.5 border-r border-b text-left transition-all hover:border-brand-300 dark:hover:border-brand-700 ${
                      isToday ? "bg-brand-50 dark:bg-brand-950/30 border-brand-200 dark:border-brand-800" : "border-gray-100 dark:border-gray-800/50 hover:bg-gray-50 dark:hover:bg-gray-800/30"
                    }`}
                  >
                    <p className={`text-xs font-medium ${isToday ? "text-brand-600 dark:text-brand-400" : "text-gray-600 dark:text-gray-400"}`}>{day}</p>
                    {dayEvents.slice(0, 2).map((e) => (
                      <div key={e.id} className="mt-1 text-[10px] truncate px-1 py-0.5 rounded bg-brand-100 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300">
                        {formatEventTime(e)} {e.title}
                      </div>
                    ))}
                    {dayEvents.length > 2 && <p className="text-[10px] text-gray-400 mt-0.5">+{dayEvents.length - 2} mais</p>}
                  </button>
                );
              })}
            </div></div>
          </div>
        ) : (
          <div className="overflow-x-auto -mx-1 px-1"><div className="grid grid-cols-7 gap-1 min-w-[640px]">
            {WEEKDAYS.map((d, i) => {
              const date = new Date(weekStart);
              date.setDate(weekStart.getDate() + i);
              const dateStr = formatDateKey(date);
              const dayEvents = getEventsForDate(dateStr);
              const isToday = dateStr === formatDateKey(new Date());
              return (
                <div key={d} className={`min-h-48 p-2 rounded-xl border ${isToday ? "bg-brand-50/50 dark:bg-brand-950/20 border-brand-200 dark:border-brand-800" : "border-gray-100 dark:border-gray-800/50"}`}>
                  <p className="text-xs font-semibold text-gray-500 mb-1">{d} {date.getDate()}</p>
                  <div className="space-y-1">
                    {dayEvents.map((e) => (
                      <div key={e.id} className="group text-[10px] p-1.5 rounded-lg bg-brand-100 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300">
                        <div className="flex items-start justify-between gap-1">
                          <span className="font-medium truncate">{e.title}</span>
                          <button onClick={() => deleteEvent(e.id)} className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-500 transition-all shrink-0">
                            <Trash2 size={10} />
                          </button>
                        </div>
                        <p>{formatEventTime(e)} – {new Date(e.end_time).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</p>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div></div>
        )}
      </div>

      {/* Upcoming events list */}
      {!loading && events.length > 0 && (
        <div className="card p-3 sm:p-5">
          <h2 className="font-semibold text-sm text-gray-900 dark:text-white mb-3">Próximos eventos</h2>
          <div className="space-y-2">
            {events.slice(0, 5).map((e) => (
              <div key={e.id} className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800/40 transition-all group">
                <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-950/30 flex items-center justify-center text-brand-600 dark:text-brand-400 shrink-0">
                  <CalIcon size={18} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{e.title}</p>
                  <p className="text-xs text-gray-400">{new Date(e.start_time).toLocaleString("pt-BR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</p>
                </div>
                <button onClick={() => deleteEvent(e.id)} className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all">
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {!loading && events.length === 0 && (
        <EmptyState icon={<CalIcon size={28} />} title="Nenhum evento" description="Crie eventos e lembretes para se organizar." />
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Novo evento" footer={<>
        <button onClick={() => setModalOpen(false)} className="btn-secondary">Cancelar</button>
        <button onClick={createEvent} className="btn-primary">Criar</button>
      </>}>
        <div className="space-y-4">
          <div>
            <label className="label">Título</label>
            <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Ex.: Reunião de equipe" autoFocus />
          </div>
          <div>
            <label className="label">Descrição</label>
            <textarea className="input min-h-16 resize-none" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div>
            <label className="label">Data</label>
            <input type="date" className="input" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Início</label>
              <input type="time" className="input" value={form.start_time} onChange={(e) => setForm({ ...form, start_time: e.target.value })} />
            </div>
            <div>
              <label className="label">Fim</label>
              <input type="time" className="input" value={form.end_time} onChange={(e) => setForm({ ...form, end_time: e.target.value })} />
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
