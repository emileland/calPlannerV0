"use client";

import { useEffect, useMemo, useState } from "react";
import useSWR from "swr";
import { api } from "@/lib/api";
import { useSession } from "@/hooks/useSession";
import { Training, WorkspaceSummary } from "@/types";
import { Sidebar } from "@/components/Sidebar";
import { TopNav } from "@/components/TopNav";
import { TrainingCard } from "@/components/TrainingCard";
import { useRouter } from "next/navigation";

export default function DashboardPage() {
  const router = useRouter();
  const { session, isLoading: sessionLoading } = useSession();
  const { data: workspaces } = useSWR<WorkspaceSummary[]>("/api/workspaces", (path) =>
    api.get<WorkspaceSummary[]>(path)
  );
  const [selected, setSelected] = useState<number[]>([]);
  const [trainings, setTrainings] = useState<Training[]>([]);
  const [loadingTrainings, setLoadingTrainings] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (workspaces && selected.length === 0) {
      setSelected(workspaces.map((w) => w.id));
    }
  }, [workspaces, selected.length]);

  const workspaceMap = useMemo(() => {
    const map = new Map<number, WorkspaceSummary>();
    (workspaces || []).forEach((w) => map.set(w.id, w));
    return map;
  }, [workspaces]);

  useEffect(() => {
    const fetchTrainings = async () => {
      if (!selected.length) return;
      setLoadingTrainings(true);
      setError(null);
      try {
        const results = await Promise.all(
          selected.map((id) =>
            api.get<Training[]>(`/api/workspaces/${id}/trainings?from=${new Date().toISOString()}`)
          )
        );
        const merged = results.flat().sort((a, b) => {
          return new Date(a.startDatetime).getTime() - new Date(b.startDatetime).getTime();
        });
        setTrainings(merged);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoadingTrainings(false);
      }
    };
    fetchTrainings();
  }, [selected]);

  const toggleSelection = (id: number) => {
    if (id === -1 && workspaces) {
      const allIds = workspaces.map((w) => w.id);
      const anyMissing = allIds.some((i) => !selected.includes(i));
      setSelected(anyMissing ? allIds : []);
      return;
    }
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id]
    );
  };

  const refreshTrainings = async () => {
    setSelected((prev) => [...prev]);
  };

  const handleRegister = async (id: number) => {
    await api.post(`/api/trainings/${id}/registrations`);
    refreshTrainings();
  };

  const handleUnregister = async (id: number) => {
    await api.del(`/api/trainings/${id}/registrations`);
    refreshTrainings();
  };

  const logout = async () => {
    await api.post("/api/auth/logout");
    router.push("/");
  };

  if (!session && !sessionLoading) {
    router.push("/");
  }

  return (
    <div className="min-h-screen px-4 py-6 space-y-4">
      <TopNav
        userName={session ? `${session.user.firstName} ${session.user.lastName}` : ""}
        onLogout={logout}
      />
      <div className="grid md:grid-cols-[260px_1fr] gap-4">
        <Sidebar
          workspaces={workspaces || []}
          selected={selected}
          onToggle={toggleSelection}
        />
        <main className="space-y-4">
          <div className="glass rounded-2xl p-4 border border-white/5 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold">Entraînements à venir</h2>
              <p className="text-sm text-white/60">
                Filtre actif : {selected.length} workspace(s)
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs text-white/60">
              <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
              Statut d’inscription visible sur chaque carte
            </div>
          </div>
          {error && <div className="text-red-300">{error}</div>}
          {loadingTrainings ? (
            <div className="text-white/70">Chargement...</div>
          ) : trainings.length === 0 ? (
            <div className="glass rounded-2xl p-6 text-white/70 border border-white/5">
              Aucun entraînement trouvé pour ces workspaces.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {trainings.map((t) => (
                <TrainingCard
                  key={t.id}
                  training={t}
                  workspaceName={workspaceMap.get(t.workspaceId)?.name || "Workspace"}
                  onRegister={handleRegister}
                  onUnregister={handleUnregister}
                />
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
