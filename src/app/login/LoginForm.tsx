"use client";
import { startTransition, useActionState, useState } from "react";
import { signIn, signUp, type AuthState } from "./actions";

export function LoginForm() {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [inState, inAction, inPending] = useActionState<AuthState, FormData>(signIn, {});
  const [upState, upAction, upPending] = useActionState<AuthState, FormData>(signUp, {});
  const state = mode === "in" ? inState : upState;
  const pending = mode === "in" ? inPending : upPending;
  return (
    <form
      // Submit by hand so React does not clear what was typed when there is an error.
      onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); const run = mode === "in" ? inAction : upAction; startTransition(() => run(fd)); }} className="space-y-4">
      <div>
        <label className="label" htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required className="field" />
      </div>
      <div>
        <label className="label" htmlFor="password">Password</label>
        <input id="password" name="password" type="password" required minLength={mode === "up" ? 12 : undefined}
          autoComplete={mode === "in" ? "current-password" : "new-password"} className="field" />
      </div>
      {state.error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{state.error}</p>}
      {state.message && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{state.message}</p>}
      <button className="btn w-full" disabled={pending}>{mode === "in" ? "Sign in" : "Create my account"}</button>
      <p className="text-center text-xs text-slate-500">
        {mode === "in" ? "First time here? " : "Already have an account? "}
        <button type="button" className="text-indigo-600 hover:underline" onClick={() => setMode(mode === "in" ? "up" : "in")}>
          {mode === "in" ? "Create the owner account" : "Sign in"}
        </button>
      </p>
    </form>
  );
}
