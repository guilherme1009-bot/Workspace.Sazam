import { Link } from "react-router-dom";
import { useLanguage } from "@/context/LanguageContext";
import { LANGS, type Lang } from "@/i18n/translations";
import {
  FileText,
  FolderKanban,
  CheckSquare,
  Sparkles,
  LayoutGrid,
  ArrowRight,
  Globe,
} from "lucide-react";

export default function Landing() {
  const { lang, setLang, t } = useLanguage();

  const features = [
    {
      icon: FileText,
      title: t("landing.feat1t"),
      desc: t("landing.feat1d"),
    },
    {
      icon: FolderKanban,
      title: t("landing.feat2t"),
      desc: t("landing.feat2d"),
    },
    {
      icon: CheckSquare,
      title: t("landing.feat3t"),
      desc: t("landing.feat3d"),
    },
    {
      icon: Sparkles,
      title: t("landing.feat4t"),
      desc: t("landing.feat4d"),
    },
    {
      icon: LayoutGrid,
      title: t("landing.feat5t"),
      desc: t("landing.feat5d"),
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {/* Header */}
      <header className="sticky top-0 z-30 glass border-b border-gray-200/60 dark:border-gray-800/60">
        <div className="max-w-6xl mx-auto h-16 flex items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <img src="/logoworkspacehorizomtal.svg" alt="Sazam Workspace" className="h-7 w-auto object-contain" />
          </div>

          <div className="flex items-center gap-2">
            {/* Language picker */}
            <div className="flex items-center gap-1 p-1 rounded-lg bg-gray-100 dark:bg-gray-800">
              <Globe size={14} className="text-gray-400 ml-1.5" />
              {LANGS.map((l) => (
                <button
                  key={l.id}
                  onClick={() => setLang(l.id as Lang)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-all ${
                    lang === l.id
                      ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm"
                      : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                  }`}
                >
                  {l.short}
                </button>
              ))}
            </div>
            <Link to="/auth" className="btn-primary !py-2 hidden sm:inline-flex">
              {t("landing.login")}
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-16 left-1/4 w-72 h-72 bg-gray-100 rounded-full blur-3xl opacity-70" />
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-gray-50 rounded-full blur-3xl opacity-80" />
        </div>
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 pt-20 pb-16 text-center">
          <div className="flex justify-center mb-3">
            <img src="/logoworkspacehorizomtal.svg" alt="Sazam Workspace" className="h-16 w-auto object-contain" />
          </div>
          <p className="text-lg sm:text-xl text-gray-900 dark:text-gray-900 max-w-2xl mx-auto">
            {t("landing.tagline")}{" "}
            <span className="text-gray-900 dark:text-gray-900 font-medium">{t("landing.taglineCo")}</span>.
            {t("landing.taglineEnd")}
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link to="/auth" className="btn-primary w-full sm:w-auto !px-8">
              {t("landing.login")}
              <ArrowRight size={18} />
            </Link>
            <Link
              to="/auth?mode=signup"
              className="w-full sm:w-auto px-8 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-200 font-medium text-sm hover:bg-gray-50 dark:hover:bg-gray-800 transition-all inline-flex items-center justify-center gap-2"
            >
              {t("landing.signup")}
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
        <h2 className="text-center text-2xl font-bold text-gray-900 dark:text-white mb-2">
          {t("landing.featuresTitle")}
        </h2>
        <p className="text-center text-gray-500 dark:text-gray-400 mb-12 max-w-2xl mx-auto">
          {t("landing.featuresSub")}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="card p-6 hover:shadow-lg hover:-translate-y-0.5 transition-all"
              >
                <div className="w-11 h-11 rounded-xl bg-gray-100 flex items-center justify-center text-gray-900 mb-4">
                  <Icon size={22} />
                </div>
                <h3 className="font-semibold text-gray-900 dark:text-white mb-1.5">{f.title}</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-20">
        <div className="rounded-3xl bg-gradient-to-br from-gray-50 via-white to-gray-200 border border-gray-200 p-10 sm:p-14 text-center relative overflow-hidden">
          <div className="absolute inset-0 opacity-20">
            <div className="absolute top-10 left-10 w-60 h-60 bg-white/20 rounded-full blur-3xl" />
            <div className="absolute bottom-10 right-10 w-80 h-80 bg-gray-300/40 rounded-full blur-3xl" />
          </div>
          <div className="relative">
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">
              {t("landing.ctaTitle")}
            </h2>
            <p className="mt-3 text-gray-900 max-w-xl mx-auto">
              {t("landing.ctaDesc")}
            </p>
            <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                to="/auth?mode=signup"
                className="w-full sm:w-auto px-8 py-2.5 rounded-xl bg-brand-600 text-white font-semibold text-sm hover:bg-brand-700 transition-all inline-flex items-center justify-center gap-2"
              >
                {t("landing.ctaSignup")}
                <ArrowRight size={18} />
              </Link>
              <Link
                to="/auth"
                className="w-full sm:w-auto px-8 py-2.5 rounded-xl border border-gray-300 bg-white text-gray-900 font-medium text-sm hover:bg-gray-50 transition-all inline-flex items-center justify-center"
              >
                {t("landing.ctaHaveAccount")}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-gray-200 dark:border-gray-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img src="/logoworkspacehorizomtal.svg" alt="Sazam Workspace" className="h-7 w-auto object-contain" />
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {t("auth.copyright")}
            </p>
          </div>
          <div className="flex items-center gap-4 text-sm text-gray-500 dark:text-gray-400">
            <Link to="/adm" className="text-[10px] tracking-wider text-gray-400 hover:text-brand-600 dark:hover:text-brand-400 transition-colors" aria-label="Administração">
              ADM
            </Link>
            <span className="text-gray-300 dark:text-gray-700">•</span>
            <Link to="/privacidade" className="hover:text-brand-600 dark:hover:text-brand-400 transition-colors">
              {t("auth.privacy")}
            </Link>
            <span className="text-gray-300 dark:text-gray-700">•</span>
            <Link to="/termos" className="hover:text-brand-600 dark:hover:text-brand-400 transition-colors">
              {t("auth.terms")}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
