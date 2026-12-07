import { useState } from "react";
import { PENDING_CAMPAIGN_KEY } from "../lib/sampleResults";
import { getSupabaseClient } from "../lib/supabaseClient";

interface AuthViewProps {
  sampleRunId: string;
  onBack: () => void;
}

export function AuthView({ sampleRunId, onBack }: AuthViewProps) {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const supabase = getSupabaseClient();

  async function signInWithEmail(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setError("");
    setNotice("");
    window.localStorage.setItem(PENDING_CAMPAIGN_KEY, sampleRunId);
    try {
      const { error: authError } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: { emailRedirectTo: window.location.origin },
      });
      if (authError) throw authError;
      setNotice("Check your inbox for a secure sign-in link. Your sample will be linked after sign-in.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The sign-in link could not be sent.");
    } finally {
      setBusy(false);
    }
  }

  async function signInWithGoogle() {
    if (!supabase) return;
    setBusy(true);
    setError("");
    window.localStorage.setItem(PENDING_CAMPAIGN_KEY, sampleRunId);
    try {
      const { error: authError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: window.location.origin },
      });
      if (authError) throw authError;
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Google sign-in could not be started.");
      setBusy(false);
    }
  }

  return (
    <section className="min-h-[70vh] bg-white px-4 pb-14 pt-24 sm:px-6 sm:pt-28">
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
        <button
          type="button"
          onClick={onBack}
          className="mb-5 text-[13px] font-medium text-muted underline underline-offset-4"
        >
          Back to your sample
        </button>
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-2">Keep your progress</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink">Continue to campaign setup</h1>
        <p className="mt-2 text-[14px] leading-relaxed text-muted">
          Sign in to keep your sample, buyer profile, and selected budget together.
        </p>

        {!supabase ? (
          <p role="alert" className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-[13px] text-amber-950">
            Sign-in is not configured yet. Add the public Supabase URL and anon key to the client environment.
          </p>
        ) : (
          <>
            <button
              type="button"
              onClick={signInWithGoogle}
              disabled={busy}
              className="mt-6 w-full rounded-full border border-slate-300 bg-white px-4 py-3 text-[14px] font-semibold text-ink transition-colors hover:bg-slate-50 disabled:opacity-60"
            >
              Continue with Google
            </button>
            <div className="my-5 flex items-center gap-3 text-[11px] font-medium uppercase tracking-wide text-muted-2">
              <span className="h-px flex-1 bg-slate-200" />
              or use email
              <span className="h-px flex-1 bg-slate-200" />
            </div>
            <form onSubmit={signInWithEmail} className="space-y-3">
              <label className="block text-[13px] font-medium text-ink" htmlFor="auth-email">
                Email address
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-[14px] text-ink outline-none focus:border-solid"
                placeholder="you@company.com"
              />
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-full bg-solid px-4 py-3 text-[14px] font-semibold text-white transition-colors hover:bg-black disabled:opacity-60"
              >
                {busy ? "Sending…" : "Email me a sign-in link"}
              </button>
            </form>
          </>
        )}

        {notice && <p role="status" className="mt-4 rounded-xl bg-emerald-50 p-3 text-[13px] text-emerald-900">{notice}</p>}
        {error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-[13px] text-rose-900">{error}</p>}
      </div>
    </section>
  );
}
