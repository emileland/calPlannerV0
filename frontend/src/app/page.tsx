"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { api } from "@/lib/api";

export default function LandingPage() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const form = new FormData(e.currentTarget);
    const payload = Object.fromEntries(form.entries());
    try {
      if (mode === "login") {
        await api.post("/api/auth/login", {
          email: payload.email,
          password: payload.password
        });
      } else {
        await api.post("/api/auth/register", {
          email: payload.email,
          password: payload.password,
          firstName: payload.firstName,
          lastName: payload.lastName
        });
      }
      router.push("/dashboard");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8">
      <div className="max-w-3xl w-full grid md:grid-cols-2 gap-6">
        <div className="glass rounded-2xl p-8 shadow-lg border border-white/5">
          <h1 className="text-3xl font-semibold mb-2">SportPlanner</h1>
          <p className="text-white/70 mb-6">
            Planifie les entraînements collectifs de kayak, gère les groupes et les
            inscriptions en un clin d’œil.
          </p>
          <div className="flex items-center gap-2 text-sm text-white/60">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-400" />
            V0 : authentification, workspaces, groupes, entraînements, inscriptions
          </div>
        </div>
        <div className="glass rounded-2xl p-8 shadow-lg border border-white/5">
          <div className="flex gap-2 mb-4">
            <button
              className={`flex-1 py-2 rounded-lg ${
                mode === "login" ? "bg-white text-slate-900" : "border border-white/10 text-white"
              }`}
              onClick={() => setMode("login")}
            >
              Connexion
            </button>
            <button
              className={`flex-1 py-2 rounded-lg ${
                mode === "register" ? "bg-white text-slate-900" : "border border-white/10 text-white"
              }`}
              onClick={() => setMode("register")}
            >
              Inscription
            </button>
          </div>
          <form className="space-y-4" onSubmit={handleSubmit}>
            {mode === "register" && (
              <div className="grid grid-cols-2 gap-3">
                <label className="text-sm space-y-1">
                  <span>Prénom</span>
                  <input
                    name="firstName"
                    required
                    className="w-full rounded-lg px-3 py-2 bg-white/10 border border-white/10 focus:outline-none"
                  />
                </label>
                <label className="text-sm space-y-1">
                  <span>Nom</span>
                  <input
                    name="lastName"
                    required
                    className="w-full rounded-lg px-3 py-2 bg-white/10 border border-white/10 focus:outline-none"
                  />
                </label>
              </div>
            )}
            <label className="text-sm space-y-1 block">
              <span>Email</span>
              <input
                name="email"
                type="email"
                required
                className="w-full rounded-lg px-3 py-2 bg-white/10 border border-white/10 focus:outline-none"
              />
            </label>
            <label className="text-sm space-y-1 block">
              <span>Mot de passe</span>
              <input
                name="password"
                type="password"
                required
                className="w-full rounded-lg px-3 py-2 bg-white/10 border border-white/10 focus:outline-none"
              />
            </label>
            {error && <p className="text-red-300 text-sm">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-cyan-300 to-emerald-300 text-slate-900 font-semibold rounded-lg py-2"
            >
              {loading ? "En cours..." : mode === "login" ? "Se connecter" : "Créer mon compte"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
