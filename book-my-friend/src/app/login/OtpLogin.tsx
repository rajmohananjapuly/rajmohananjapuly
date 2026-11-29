"use client";

import { useActionState } from "react";
import { completeSignup, requestOtp, verifyOtpAndLogin, type OtpState } from "@/lib/actions";
import { CITIES } from "@/lib/constants";

function ErrorBox({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
      {message}
    </p>
  );
}

export function OtpLogin({ next }: { next: string }) {
  const [state, action, pending] = useActionState<OtpState, FormData>(async (prev, formData) => {
    const steps = formData.getAll("step");
    const step = String(steps[steps.length - 1] ?? "identify");
    if (step === "back") return { step: "identify" };
    if (step === "verify") return verifyOtpAndLogin(prev, formData);
    if (step === "profile") return completeSignup(prev, formData);
    return requestOtp(prev, formData);
  }, undefined);

  const step = state?.step ?? "identify";

  if (step === "verify" && state?.step === "verify") {
    return (
      <div className="space-y-2">
        <form action={action} className="space-y-4">
          <input type="hidden" name="step" value="verify" />
          <input type="hidden" name="next" value={next} />
          <input type="hidden" name="identifier" value={state.identifier} />
          <input type="hidden" name="kind" value={state.kind} />
          <p className="text-sm">
            We sent a 6-digit code to <strong>{state.identifier}</strong>.
          </p>
          {state.devCode && (
            <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
              Development mode: your code is <strong className="font-mono text-base tracking-widest">{state.devCode}</strong>
            </p>
          )}
          <div>
            <label className="label" htmlFor="code">
              Verification code
            </label>
            <input
              id="code"
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="\d{6}"
              maxLength={6}
              className="input text-center font-mono text-xl tracking-[0.5em]"
              autoFocus
              required
            />
          </div>
          <ErrorBox message={state.error} />
          <button disabled={pending} className="btn-primary w-full">
            {pending ? "Checking…" : "Verify & continue"}
          </button>
        </form>
        <form action={action}>
          <input type="hidden" name="step" value="back" />
          <button className="btn-ghost w-full text-xs" disabled={pending}>
            Use a different number or email
          </button>
        </form>
      </div>
    );
  }

  if (step === "profile" && state?.step === "profile") {
    return (
      <form action={action} className="space-y-4">
        <input type="hidden" name="step" value="profile" />
        <input type="hidden" name="next" value={next} />
        <input type="hidden" name="identifier" value={state.identifier} />
        <input type="hidden" name="kind" value={state.kind} />
        <p className="text-sm">Verified ✔ Let&apos;s set up your account.</p>
        <div>
          <label className="label" htmlFor="name">
            Your name
          </label>
          <input id="name" name="name" className="input" required minLength={2} autoFocus />
        </div>
        <div>
          <label className="label" htmlFor="city">
            City
          </label>
          <select id="city" name="city" className="input" defaultValue="Kochi">
            {CITIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <ErrorBox message={state.error} />
        <button disabled={pending} className="btn-primary w-full">
          {pending ? "Creating…" : "Create my account"}
        </button>
      </form>
    );
  }

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="step" value="identify" />
      <input type="hidden" name="next" value={next} />
      <div>
        <label className="label" htmlFor="identifier">
          Mobile number or email
        </label>
        <input
          id="identifier"
          name="identifier"
          className="input"
          placeholder="+91 98765 43210 or you@example.com"
          autoComplete="username"
          autoFocus
          required
        />
      </div>
      <ErrorBox message={state?.step === "identify" ? state.error : undefined} />
      <button disabled={pending} className="btn-primary w-full">
        {pending ? "Sending code…" : "Send code"}
      </button>
      <p className="text-xs text-muted">By continuing you agree to our platonic-only community rules.</p>
    </form>
  );
}
