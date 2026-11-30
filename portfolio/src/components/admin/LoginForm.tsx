"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { signIn, sendMagicLink } from "@/lib/actions/auth";
import { Field, Input, Spinner } from "@/components/ui";

export function LoginForm({ next, initialError }: { next: string; initialError?: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<"password" | "magic">("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<{ kind: "error" | "ok"; text: string } | null>(initialError ? { kind: "error", text: initialError } : null);
  const [pending, start] = useTransition();

  const submit = (e: React.FormEvent) => {
    e.preventDefault(); setMsg(null);
    start(async () => {
      const res = mode === "password" ? await signIn(email, password) : await sendMagicLink(email, next);
      if (!res.ok) return setMsg({ kind: "error", text: res.error });
      if (mode === "magic") return setMsg({ kind: "ok", text: res.message ?? "Check your inbox." });
      router.replace(next.startsWith("/admin") ? next : "/admin"); router.refresh();
    });
  };
  return (
    <form onSubmit={submit} className="card mt-8 space-y-4 p-6">
      <Field label="Email"><Input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
      {mode === "password" && <Field label="Password"><Input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></Field>}
      {msg && <p className={`text-[13.5px] ${msg.kind === "error" ? "text-danger" : "text-ok"}`}>{msg.text}</p>}
      <button className="btn-primary w-full" disabled={pending}>{pending && <Spinner />}{mode === "password" ? "Sign in" : "Email me a sign-in link"}</button>
      <button type="button" className="w-full text-center text-[13px] text-paper-3 hover:text-paper" onClick={() => setMode(mode === "password" ? "magic" : "password")}>
        {mode === "password" ? "Use a magic link instead" : "Use a password instead"}
      </button>
    </form>
  );
}
