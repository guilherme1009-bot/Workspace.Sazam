import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import { useSettings, updateProfile } from "@/hooks";
import { supabase } from "@/lib/supabase";
import { LANGS, type Lang } from "@/i18n/translations";
import {
  User,
  Bell,
  Lock,
  Sparkles,
  Keyboard,
  Database,
  Download,
  Upload,
  LogOut,
  Check,
  Loader2,
  HelpCircle,
  Mail,
} from "lucide-react";

export default function Settings() {
  const { profile, signOut, refreshProfile } = useAuth();
  const { lang, setLang, t } = useLanguage();
  const { settings, updateSettings } = useSettings();
  const [tab, setTab] = useState("account");
  const [fullName, setFullName] = useState(profile?.full_name ?? "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [savedProfile, setSavedProfile] = useState(false);

  // Sync language selector with profile when it loads
  useEffect(() => {
    if (profile?.language && (profile.language === "pt-BR" || profile.language === "en-US")) {
      setLang(profile.language as Lang);
    }
  }, [profile?.language, setLang]);

  // Apply language change immediately to the UI
  function handleLanguageChange(newLang: Lang) {
    setLang(newLang);
  }

  async function saveProfile() {
    if (!profile) return;
    setSavingProfile(true);
    await updateProfile(profile.id, { full_name: fullName, language: lang });
    await refreshProfile();
    setSavingProfile(false);
    setSavedProfile(true);
    setTimeout(() => setSavedProfile(false), 2000);
  }

  async function exportData() {
    if (!profile) return;
    const [projects, documents, notes, tasks, conversations] = await Promise.all([
      supabase.from("projects").select("*"),
      supabase.from("documents").select("*"),
      supabase.from("notes").select("*"),
      supabase.from("tasks").select("*"),
      supabase.from("conversations").select("*"),
    ]);
    const data = {
      exported_at: new Date().toISOString(),
      projects: projects.data,
      documents: documents.data,
      notes: notes.data,
      tasks: tasks.data,
      conversations: conversations.data,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sazam-backup-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const TABS = [
    { id: "account", label: t("set.tab.account"), icon: User },
    { id: "notifications", label: t("set.tab.notifications"), icon: Bell },
    { id: "privacy", label: t("set.tab.privacy"), icon: Lock },
    { id: "ai", label: t("set.tab.ai"), icon: Sparkles },
    { id: "shortcuts", label: t("set.tab.shortcuts"), icon: Keyboard },
    { id: "data", label: t("set.tab.data"), icon: Database },
    { id: "support", label: t("set.tab.support"), icon: HelpCircle },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{t("set.title")}</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{t("set.subtitle")}</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-6">
        {/* Tabs */}
        <div className="sm:w-56 shrink-0">
          <nav className="flex sm:flex-col gap-1 overflow-x-auto sm:overflow-visible">
            {TABS.map((tb) => (
              <button
                key={tb.id}
                onClick={() => setTab(tb.id)}
                className={`flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${
                  tab === tb.id
                    ? "bg-brand-50 dark:bg-brand-950/30 text-brand-700 dark:text-brand-300"
                    : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
                }`}
              >
                <tb.icon size={16} />
                {tb.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          {tab === "account" && (
            <div className="card p-6 space-y-5">
              <h2 className="font-semibold text-gray-900 dark:text-white">{t("set.profile")}</h2>
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-gray-900 flex items-center justify-center text-white text-xl font-semibold">
                  {fullName?.charAt(0).toUpperCase() || "U"}
                </div>
                <div>
                  <p className="font-medium text-gray-900 dark:text-white">{fullName || (lang === "pt-BR" ? "Usuário" : "User")}</p>
                  <p className="text-sm text-gray-400">{profile?.id ? t("set.activeAccount") : ""}</p>
                </div>
              </div>
              <div>
                <label className="label">{t("set.fullName")}</label>
                <input className="input" value={fullName} onChange={(e) => setFullName(e.target.value)} />
              </div>
              <div>
                <label className="label">{t("set.language")}</label>
                <div className="flex gap-2">
                  {LANGS.map((l) => (
                    <button
                      key={l.id}
                      onClick={() => handleLanguageChange(l.id as Lang)}
                      className={`flex-1 px-4 py-2.5 rounded-xl border-2 text-sm font-medium transition-all ${
                        lang === l.id
                          ? "border-brand-500 bg-brand-50 dark:bg-brand-950/30 text-brand-700 dark:text-brand-300"
                          : "border-gray-200 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-700 text-gray-600 dark:text-gray-400"
                      }`}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-3 pt-2">
                <button onClick={saveProfile} className="btn-primary" disabled={savingProfile}>
                  {savingProfile ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
                  {t("set.saveChanges")}
                </button>
                {savedProfile && <span className="text-sm text-green-500">{t("set.saved")}</span>}
              </div>
              <div className="pt-4 border-t border-gray-200 dark:border-gray-800">
                <button onClick={signOut} className="btn-ghost text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30">
                  <LogOut size={16} />
                  {t("set.signOut")}
                </button>
              </div>
            </div>
          )}

          {tab === "notifications" && (
            <div className="card p-6 space-y-4">
              <h2 className="font-semibold text-gray-900 dark:text-white">{t("set.notifTitle")}</h2>
              <label className="flex items-center justify-between cursor-pointer">
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">{t("set.notifWorkspace")}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{t("set.notifDesc")}</p>
                </div>
                <button
                  onClick={() => updateSettings({ notifications: !settings?.notifications })}
                  className={`w-11 h-6 rounded-full transition-all relative ${settings?.notifications ? "bg-brand-600" : "bg-gray-300 dark:bg-gray-700"}`}
                >
                  <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all ${settings?.notifications ? "left-[22px]" : "left-0.5"}`} />
                </button>
              </label>
            </div>
          )}

          {tab === "privacy" && (
            <div className="card p-6 space-y-4">
              <h2 className="font-semibold text-gray-900 dark:text-white">{t("set.privacyTitle")}</h2>
              <div className="space-y-3 text-sm text-gray-600 dark:text-gray-400">
                <div className="flex items-start gap-3 p-3 rounded-xl bg-gray-50 dark:bg-gray-800/40">
                  <Lock size={16} className="text-brand-500 mt-0.5 shrink-0" />
                  <p>{t("set.privacy1")}</p>
                </div>
                <div className="flex items-start gap-3 p-3 rounded-xl bg-gray-50 dark:bg-gray-800/40">
                  <Database size={16} className="text-brand-500 mt-0.5 shrink-0" />
                  <p>{t("set.privacy2")}</p>
                </div>
              </div>
            </div>
          )}

          {tab === "ai" && (
            <div className="card p-6 space-y-4">
              <h2 className="font-semibold text-gray-900 dark:text-white">{t("set.aiTitle")}</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {t("set.aiDesc")}
              </p>
              <div className="flex items-center justify-between p-4 rounded-xl border-2 border-brand-500 bg-brand-50 dark:bg-brand-950/30">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-brand-100 dark:bg-brand-950/40 flex items-center justify-center text-brand-600 dark:text-brand-400">
                    <Sparkles size={18} />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-white">Groq (IA na nuvem)</p>
                    <p className="text-xs text-gray-400">Groq</p>
                  </div>
                </div>
                <Check size={18} className="text-brand-500" />
              </div>
              <div className="flex items-start gap-3 p-3 rounded-xl bg-gray-50 dark:bg-gray-800/40">
                <HelpCircle size={16} className="text-brand-500 mt-0.5 shrink-0" />
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {lang === "pt-BR"
                    ? "A Elisa utiliza o Groq, um serviço de IA na nuvem com inferência ultrarrápida. A chave da API é protegida no backend. O modelo é configurado via variável GROQ_MODEL no servidor."
                    : "Elisa uses Groq, a cloud-based AI service with ultra-fast inference. The API key is protected on the backend. The model is configured via the GROQ_MODEL variable on the server."}
                </p>
              </div>
            </div>
          )}

          {tab === "shortcuts" && (
            <div className="card p-6 space-y-4">
              <h2 className="font-semibold text-gray-900 dark:text-white">{t("set.shortcutsTitle")}</h2>
              <div className="space-y-2">
                {[
                  [t("set.sc_globalSearch"), "Ctrl + K"],
                  [t("set.sc_newChat"), "Ctrl + J"],
                ].map(([label, keys]) => (
                  <div key={label} className="flex items-center justify-between p-3 rounded-xl bg-gray-50 dark:bg-gray-800/40">
                    <span className="text-sm text-gray-700 dark:text-gray-300">{label}</span>
                    <kbd className="text-xs bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded px-2 py-1 font-mono">{keys}</kbd>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "support" && (
            <div className="card p-6 space-y-5">
              <h2 className="font-semibold text-gray-900 dark:text-white">{t("set.supportTitle")}</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {t("set.supportDesc")}
              </p>
              <a
                href="mailto:contato@sazamtecnologia.site"
                className="flex items-center gap-3 p-4 rounded-xl border border-gray-200 dark:border-gray-800 hover:border-brand-400 dark:hover:border-brand-600 hover:bg-brand-50 dark:hover:bg-brand-950/20 transition-all group"
              >
                <div className="w-10 h-10 rounded-xl bg-brand-100 dark:bg-brand-950/40 flex items-center justify-center text-brand-600 dark:text-brand-400 group-hover:scale-105 transition-transform">
                  <Mail size={18} />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">{t("set.supportEmail")}</p>
                  <p className="text-sm text-brand-600 dark:text-brand-400">contato@sazamtecnologia.site</p>
                </div>
              </a>
              <div className="pt-2 border-t border-gray-100 dark:border-gray-800/60 space-y-3 text-sm text-gray-500 dark:text-gray-400">
                <p>{t("set.supportHours")}</p>
                <p>{t("set.supportDelete")} <strong className="text-gray-700 dark:text-gray-300">{t("set.supportDeleteTag")}</strong>.</p>
              </div>
            </div>
          )}

          {tab === "data" && (
            <div className="card p-6 space-y-4">
              <h2 className="font-semibold text-gray-900 dark:text-white">{t("set.dataTitle")}</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {t("set.dataDesc")}
              </p>
              <div className="flex gap-2">
                <button onClick={exportData} className="btn-primary">
                  <Download size={16} />
                  {t("set.exportData")}
                </button>
                <button className="btn-secondary" disabled>
                  <Upload size={16} />
                  {t("set.importData")}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
