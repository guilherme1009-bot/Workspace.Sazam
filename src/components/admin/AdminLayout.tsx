import { useEffect } from "react";
import { NavLink, Outlet, Link } from "react-router-dom";
import { LayoutDashboard, Users, FileText, ScrollText, LogOut, ArrowLeft, KeyRound, Mail } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

const NAV = [
  { to: "/adm", label: "Visão geral", icon: LayoutDashboard, end: true },
  { to: "/adm/usuarios", label: "Usuários", icon: Users, end: false },
  { to: "/adm/redefinicoes", label: "Redefinições de senha", icon: KeyRound, end: false },
  { to: "/adm/gmail", label: "Acesso ao Gmail", icon: Mail, end: false },
  { to: "/adm/arquivos", label: "Arquivos", icon: FileText, end: false },
  { to: "/adm/atividade", label: "Atividade e segurança", icon: ScrollText, end: false },
];

const IDLE_LIMIT_MS = 30 * 60 * 1000;

export default function AdminLayout() {
  const { signOut, user } = useAuth();

  useEffect(() => {
    let timer = 0;
    const expire = () => {
      void signOut();
    };
    const reset = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(expire, IDLE_LIMIT_MS);
    };
    const events = ["pointerdown", "keydown", "scroll"] as const;
    events.forEach((name) => window.addEventListener(name, reset, { passive: true }));
    reset();
    return () => {
      window.clearTimeout(timer);
      events.forEach((name) => window.removeEventListener(name, reset));
    };
  }, [signOut]);

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-gray-50">
      <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-gray-200 bg-white sticky top-0 h-screen">
        <div className="px-5 h-20 flex items-center border-b border-gray-200">
          <img src="/logoworkspacehorizomtal.svg" alt="Sazam Workspace" className="h-9 w-auto max-w-[170px] object-contain" />
        </div>
        <div className="px-5 pt-5 pb-2">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Administração</p>
        </div>
        <nav className="flex-1 px-3 space-y-1">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `nav-item ${isActive ? "nav-item-active" : ""}`}
            >
              <item.icon size={18} className="shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="px-3 py-4 border-t border-gray-200 space-y-1">
          <p className="px-3 text-xs text-gray-400 truncate mb-2">{user?.email}</p>
          <Link to="/" className="nav-item">
            <ArrowLeft size={18} className="shrink-0" />
            <span>Voltar ao app</span>
          </Link>
          <button onClick={() => signOut()} className="nav-item w-full">
            <LogOut size={18} className="shrink-0" />
            <span>Sair</span>
          </button>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="lg:hidden sticky top-0 z-30 bg-white border-b border-gray-200">
          <div className="h-14 px-4 flex items-center justify-between">
            <img src="/logoworkspacehorizomtal.svg" alt="Sazam Workspace" className="h-7 w-auto object-contain" />
            <button onClick={() => signOut()} className="p-2 rounded-lg text-gray-500 hover:bg-gray-100" aria-label="Sair">
              <LogOut size={18} />
            </button>
          </div>
          <nav className="flex gap-1 px-3 pb-2 overflow-x-auto">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `shrink-0 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                    isActive ? "bg-brand-50 text-brand-700" : "text-gray-600 hover:bg-gray-100"
                  }`
                }
              >
                <item.icon size={16} />
                {item.label}
              </NavLink>
            ))}
          </nav>
        </header>

        <div className="px-4 sm:px-6 lg:px-8 py-6 lg:py-8 max-w-6xl w-full mx-auto">
          <div className="mb-6">
            <p className="text-xs font-semibold text-brand-600 uppercase tracking-wider">SAZAM Workspace — Administração</p>
          </div>
          <Outlet />
        </div>
      </div>
    </div>
  );
}
