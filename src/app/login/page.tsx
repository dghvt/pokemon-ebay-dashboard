import type { Metadata } from "next";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <div className="grid min-h-screen place-items-center px-4">
      <div className="card w-full max-w-sm p-6">
        <div className="mb-6 flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-indigo-600 font-bold text-white">P</span>
          <div>
            <h1 className="text-base font-semibold">Pokémon eBay Dashboard</h1>
            <p className="text-xs text-slate-500">Private. Owner sign-in only.</p>
          </div>
        </div>
        <LoginForm />
      </div>
    </div>
  );
}
