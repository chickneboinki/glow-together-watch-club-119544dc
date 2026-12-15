import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/fx/Shell";
import { accountLogin } from "@/lib/account-identity";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [{ title: "Sign in — BirchOS TV" }, { name: "description", content: "Sign in or create your BirchOS TV account." }, { property: "og:title", content: "Sign in — BirchOS TV" }, { property: "og:description", content: "Sign in or create your BirchOS TV account." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => { if (data.user) navigate({ to: "/", replace: true }); });
  }, [navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setMsg(null);
    try {
      const handle = username.trim().toLowerCase();
      const login = accountLogin(handle, false);
      if (mode === "up") {
        const contact = email.trim();
        const { data, error } = await supabase.auth.signUp({ email: login, password, options: { data: { username: handle, ...(contact ? { contact_email: contact } : {}) } } });
        if (error) setMsg(error.message.includes("registered") ? "That username is taken." : error.message);
        else if (!data.session) setMsg("Account created. Please sign in.");
        else navigate({ to: "/", replace: true });
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: login, password });
        if (error) setMsg("Wrong username or password.");
        else navigate({ to: "/", replace: true });
      }
    } catch (error) { setMsg(error instanceof Error ? error.message : "Could not sign in. Please try again."); }
    setBusy(false);
  };
  return (
    <div className="min-h-screen grid place-items-center bg-background px-4">
      <div className="w-full max-w-sm rounded-3xl border border-border bg-card/60 p-8">
        <div className="mb-6"><Logo /></div>
        <h1 className="text-2xl font-black">{mode === "in" ? "Sign in" : "Create your account"}</h1>
        <p className="text-sm text-muted-foreground mt-1">Welcome to BirchOS TV.</p>
        <form onSubmit={submit} className="mt-6 space-y-3">
          <input required autoComplete="username" aria-label="Username" placeholder="Username" value={username} onChange={e => setUsername(e.target.value)} className="w-full rounded-md border border-border bg-background px-4 py-3 text-sm" />
          {mode === "up" && <input type="email" autoComplete="email" aria-label="Email (optional)" placeholder="Email (optional)" value={email} onChange={e => setEmail(e.target.value)} className="w-full rounded-md border border-border bg-background px-4 py-3 text-sm" />}
          <input type="password" required minLength={6} autoComplete={mode === "up" ? "new-password" : "current-password"} placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm" />
          {msg && <p className="text-sm text-accent">{msg}</p>}
          <Button disabled={busy} className="w-full rounded-xl bg-foreground text-background py-3 font-bold disabled:opacity-60">{mode === "in" ? "Sign in" : "Sign up"}</Button>
        </form>
        <p className="mt-5 text-sm text-muted-foreground text-center">
          {mode === "in" ? "New to BirchOS TV? " : "Already have an account? "}
          <Button type="button" className="font-bold text-foreground underline" onClick={() => { setMode(mode === "in" ? "up" : "in"); setMsg(null); }}>{mode === "in" ? "Create an account" : "Sign in"}</Button>
        </p>
      </div>
    </div>
  );
}
