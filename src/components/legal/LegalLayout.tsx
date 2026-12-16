import { type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

export default function LegalLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-gray-50 dark:bg-gray-950">
      {/* Header */}
      <header className="sticky top-0 z-10 glass border-b border-gray-200/60 dark:border-gray-800/60">
        <div className="max-w-3xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/auth" className="flex items-center gap-3 group">
            <img src="/logoworkspacehorizomtal.svg" alt="Sazam Workspace" className="h-5 w-auto object-contain group-hover:scale-105 transition-transform" />
            <div>
              <p className="text-sm font-semibold text-gray-900 dark:text-white">Sazam Workspace</p>
              <p className="text-xs text-gray-500">Sazam Tecnologia</p>
            </div>
          </Link>


        </div>
      </header>

      {/* Content */}
      <main className="flex-1 max-w-3xl w-full mx-auto px-6 py-12">
        <Link
          to="/auth"
          className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-brand-600 dark:hover:text-brand-400 transition-colors mb-8"
        >
          <ArrowLeft size={14} />
          Voltar ao login
        </Link>

        <div className="mb-10">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white tracking-tight">{title}</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">{subtitle}</p>
        </div>

        <div className="card p-8 sm:p-10">
          <div className="prose-sazam max-w-none text-gray-700 dark:text-gray-300">{children}</div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900">
        <div className="max-w-3xl mx-auto px-6 py-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-xs text-gray-400">© 2025 Sazam Tecnologia. Todos os direitos reservados.</p>
            <div className="flex items-center gap-4 text-xs">
              <Link to="/privacidade" className="text-gray-500 hover:text-brand-600 dark:hover:text-brand-400 transition-colors">
                Política de Privacidade
              </Link>
              <Link to="/termos" className="text-gray-500 hover:text-brand-600 dark:hover:text-brand-400 transition-colors">
                Termos de Serviço
              </Link>
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-800/60">
            <p className="text-xs text-gray-400 text-center">
              Contato:{" "}
              <a href="mailto:contato@sazamtecnologia.site" className="text-brand-600 dark:text-brand-400 hover:underline">
                contato@sazamtecnologia.site
              </a>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
