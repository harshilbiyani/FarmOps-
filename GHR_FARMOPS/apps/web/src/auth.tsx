import { createClient, type Session } from "@supabase/supabase-js";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Role } from "./domain";
import { Link } from "react-router-dom";
import { Brand, MaterialIcon } from "./public-site";
import { BackgroundGrid } from "./background-grid";

type Profile = { id: string; role: Role; fullName: string };
type AuthValue = { session: Session; profile: Profile; apiUrl: string; signOut: () => Promise<void> };
const AuthContext = createContext<AuthValue | null>(null);

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const apiUrl = import.meta.env.VITE_API_URL;
const configured = Boolean(url && key && apiUrl);
const supabase = configured ? createClient(url!, key!, { auth: { detectSessionInUrl: true } }) : null;

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("Authentication is not available outside AuthGate.");
  return value;
}

async function loadProfile(session: Session): Promise<Profile> {
  const response = await fetch(`${apiUrl}/v1/profile`, { headers: { Authorization: `Bearer ${session.access_token}` } });
  if (!response.ok) throw new Error("Your AgriBridge profile could not be loaded.");
  const { profile } = await response.json() as { profile: Profile };
  return profile;
}

export function AuthGate({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(configured);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    const resolve = async (next: Session | null) => {
      if (!next) { if (active) { setSession(null); setProfile(null); setLoading(false); } return; }
      try {
        const nextProfile = await loadProfile(next);
        if (active) { setSession(next); setProfile(nextProfile); setError(""); }
      } catch (cause) { if (active) { setSession(null); setProfile(null); setError((cause as Error).message); } }
      finally { if (active) setLoading(false); }
    };
    const recoverImplicitSession = async () => {
      const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
      const accessToken = hash.get("access_token");
      const refreshToken = hash.get("refresh_token");
      if (accessToken && refreshToken) {
        const { data, error: sessionError } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });
        window.history.replaceState({}, document.title, window.location.pathname + window.location.search);
        if (sessionError) throw sessionError;
        return data.session;
      }
      const { data } = await supabase.auth.getSession();
      return data.session;
    };
    void recoverImplicitSession().then(resolve).catch((cause) => {
      if (active) { setError((cause as Error).message); setLoading(false); }
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => { void resolve(next); });
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, []);

  const value = useMemo<AuthValue | null>(() => session && profile ? {
    session, profile, apiUrl, signOut: async () => { await supabase?.auth.signOut(); },
  } : null, [session, profile, apiUrl]);

  if (!configured) return <SetupScreen />;
  if (value) return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
  if (loading) return <AuthLayout><h1>Opening your account</h1><p role="status">Checking your sign-in and profile…</p></AuthLayout>;
  return <LoginScreen error={error} />;
}

function AuthLayout({ children }: { children: ReactNode }) {
  return <main className="ab-auth">
    <BackgroundGrid />
    <header className="ab-auth-header"><Brand /><Link className="ab-auth-back" to="/"><MaterialIcon name="arrow_back" />Back to home</Link></header>
    <div className="ab-auth-layout">
      <div className="ab-auth-art"><img src="/images/landing/farmer.svg" width="1774" height="788.6" alt="Indian folk-art illustration of farmers harvesting their crop." /></div>
      <section className="ab-auth-content">{children}</section>
    </div>
  </main>;
}

function LoginScreen({ error }: { error: string }) {
  const [pending, setPending] = useState(false);
  const [signInError, setSignInError] = useState("");
  const signIn = async () => {
    if (!supabase) return;
    setPending(true);
    setSignInError("");
    try {
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/auth/callback` },
      });
      if (oauthError) throw oauthError;
    } catch {
      setSignInError("Google sign-in could not open. Check your connection and try again.");
      setPending(false);
    }
  };
  return <AuthLayout>
      <h1>Sign in to AgriBridge</h1>
      <p>Access your dashboard with your Google account.</p>
      {(signInError || error) && <p className="ab-auth-error" role="alert">{signInError || error}</p>}
      <button className="ab-button ab-button-primary" onClick={signIn} disabled={pending} aria-busy={pending}>
        {pending ? "Opening Google…" : "Continue with Google"}
      </button>
      <p className="ab-auth-note">New to AgriBridge? Continuing with Google creates your account.</p>
      <div className="ab-auth-links"><Link to="/guide">FAQs & guides</Link><Link to="/contact">Contact</Link></div>
  </AuthLayout>;
}

function SetupScreen() {
  const localPreview = ["127.0.0.1", "localhost", "[::1]"].includes(window.location.hostname);
  if (localPreview) return <AuthLayout>
    <h1>Sign in to AgriBridge</h1>
    <p>Open the connected local app to continue with Google.</p>
    <a className="ab-button ab-button-primary" href="http://127.0.0.1:5173/dashboard">Continue to sign in<MaterialIcon name="arrow_forward" /></a>
    <p className="ab-auth-note">The connected app uses the existing Google sign-in and AgriBridge API.</p>
    <div className="ab-auth-links"><Link to="/guide">FAQs & guides</Link></div>
  </AuthLayout>;
  return <AuthLayout>
    <h1>Sign-in is unavailable</h1>
    <p>This copy of AgriBridge isn’t connected to its sign-in service yet. Please try again later.</p>
    <div className="ab-auth-links"><Link to="/">Back to home</Link><Link to="/guide">FAQs & guides</Link></div>
  </AuthLayout>;
}
