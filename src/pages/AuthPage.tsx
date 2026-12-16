import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import { Link, useSearchParams } from "react-router-dom";
import { Sparkles, Loader2, Globe } from "lucide-react";
import { LANGS, type Lang } from "@/i18n/translations";
import { requestPasswordReset } from "@/lib/passwordReset";

export default function AuthPage() {
  const { signIn, signUp, signInWithGoogle } = useAuth();
  const { lang, setLang, t } = useLanguage();
  const [searchParams] = useSearchParams();
  const [mode, setMode] = useState<"signin" | "signup" | "forgot">("signin");

  useEffect(() => {
    if (searchParams.get("mode") === "signup") setMode("signup");
  }, [searchParams]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    if (mode === "forgot") {
      const ok = await requestPasswordReset(email.trim());
      setBusy(false);
      if (ok) setSent(true);
      else setError("Não foi possível enviar o pedido. Tente novamente.");
      return;
    }
    const result =
      mode === "signin"
        ? await signIn(email, password)
        : await signUp(email, password, fullName);
    setBusy(false);
    if (result.error) setError(result.error);
  }

  return (
    <div className="min-h-screen flex">
      {/* Left brand panel */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-gradient-to-br from-gray-50 via-white to-gray-200 border-r border-gray-200">
        <div className="absolute inset-0 opacity-30">
          <div className="absolute top-20 left-20 w-72 h-72 bg-white/80 rounded-full blur-3xl" />
          <div className="absolute bottom-20 right-20 w-96 h-96 bg-gray-300/40 rounded-full blur-3xl" />
        </div>
        <div className="relative z-10 flex flex-col justify-between p-12 text-gray-950">
          <div className="flex items-center">
            <Logo />
          </div>
          <div className="space-y-6">
            <h1 className="text-4xl font-bold leading-tight whitespace-pre-line">
              {t("auth.brandTitle")}
            </h1>
            <p className="text-lg text-gray-900 max-w-md">
              {t("auth.brandDesc")}
            </p>
            <div className="grid grid-cols-2 gap-4 max-w-md">
              {[
                [t("auth.feat1t"), t("auth.feat1d")],
                [t("auth.feat2t"), t("auth.feat2d")],
                [t("auth.feat3t"), t("auth.feat3d")],
                [t("auth.feat4t"), t("auth.feat4d")],
              ].map(([title, desc]) => (
                <div key={title} className="rounded-xl bg-white p-4 border border-gray-200 shadow-sm">
                  <p className="font-medium text-sm text-gray-900">{title}</p>
                  <p className="text-xs text-gray-900 mt-0.5">{desc}</p>
                </div>
              ))}
            </div>
          </div>
          <p className="text-sm text-gray-900">{t("auth.copyright")}</p>
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex-1 flex flex-col">
        <div className="flex justify-between items-center p-6 gap-2">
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
        </div>

        <div className="flex-1 flex items-center justify-center p-6">
          <div className="w-full max-w-sm">
            <div className="lg:hidden flex justify-center mb-8">
              <Logo />
            </div>

            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-1">
              {mode === "forgot" ? "Recuperar senha" : mode === "signin" ? t("auth.welcomeBack") : t("auth.createAccount")}
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
              {mode === "forgot"
                ? "Informe o e-mail da sua conta. O administrador vai liberar a redefinição."
                : mode === "signin" ? t("auth.signInSubtitle") : t("auth.signUpSubtitle")}
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "signup" && (
                <div>
                  <label className="label">{t("auth.fullName")}</label>
                  <input
                    className="input"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={t("auth.fullNamePlaceholder")}
                    required
                  />
                </div>
              )}
              <div>
                <label className="label">{t("auth.email")}</label>
                <input
                  className="input"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t("auth.emailPlaceholder")}
                  required
                />
              </div>
              {mode !== "forgot" && (
              <div>
                <label className="label">{t("auth.password")}</label>
                <input
                  className="input"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  minLength={6}
                />
              </div>
              )}

              {mode === "signin" && (
                <div className="-mt-2 text-right">
                  <button
                    type="button"
                    onClick={() => { setMode("forgot"); setError(null); setSent(false); }}
                    className="text-xs text-brand-600 dark:text-brand-400 hover:underline"
                  >
                    Esqueceu a senha?
                  </button>
                </div>
              )}

              {sent && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800">
                  Se este e-mail tiver uma conta, o pedido foi enviado ao administrador. Quando ele liberar, você receberá um e-mail com o link para criar uma nova senha.
                </div>
              )}
              {error && (
                <div className="rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 px-4 py-3 text-sm text-red-700 dark:text-red-400">
                  {error}
                </div>
              )}

              <button type="submit" className="btn-primary w-full" disabled={busy}>
                {busy ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <Sparkles size={18} />
                )}
                {mode === "signin" ? t("auth.signIn") : mode === "signup" ? t("auth.signUp") : "Enviar pedido"}
              </button>
            </form>

            <div className="mt-6 flex items-center gap-3">
              <div className="flex-1 h-px bg-gray-200 dark:bg-gray-800" />
              <span className="text-xs text-gray-400">{t("auth.or")}</span>
              <div className="flex-1 h-px bg-gray-200 dark:bg-gray-800" />
            </div>

            <button
              onClick={async () => {
                setError(null);
                setBusy(true);
                const result = await signInWithGoogle();
                setBusy(false);
                if (result.error) setError(result.error);
              }}
              disabled={busy}
              className="mt-4 w-full flex items-center justify-center gap-3 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-200 font-medium text-sm hover:bg-gray-50 dark:hover:bg-gray-800 transition-all disabled:opacity-60"
            >
              {busy ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <GoogleIcon />
              )}
              {t("auth.continueGoogle")}
            </button>

            <div className="mt-6 text-center text-sm text-gray-500 dark:text-gray-400">
              {mode === "signin" ? (
                <>
                  {t("auth.noAccount")}{" "}
                  <button
                    onClick={() => { setMode("signup"); setError(null); }}
                    className="text-brand-600 dark:text-brand-400 font-medium hover:underline"
                  >
                    {t("auth.createNow")}
                  </button>
                </>
              ) : (
                <>
                  {t("auth.haveAccount")}{" "}
                  <button
                    onClick={() => { setMode("signin"); setError(null); }}
                    className="text-brand-600 dark:text-brand-400 font-medium hover:underline"
                  >
                    {t("auth.signInLink")}
                  </button>
                </>
              )}
            </div>

            <div className="mt-8 pt-6 border-t border-gray-100 dark:border-gray-800/60 flex items-center justify-center gap-4 text-xs text-gray-400">
              <Link to="/" className="hover:text-brand-600 dark:hover:text-brand-400 transition-colors">
                {t("auth.home")}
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
        </div>
      </div>
    </div>
  );
}

function Logo() {
  return (
    <img src="/logoworkspacehorizomtal.svg" alt="Sazam Workspace" className="h-12 w-auto object-contain" />
  );
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
    </svg>
  );
}
