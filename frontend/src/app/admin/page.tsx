"use client";

import React, { useEffect, useMemo, useState } from "react";
import useSWR from "swr";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useSession } from "@/hooks/useSession";
import { WorkspaceRole, WorkspaceSummary } from "@/types";
import { TopNav } from "@/components/TopNav";

interface Member {
  id: number;
  userId: number;
  email: string;
  firstName: string;
  lastName: string;
  role: WorkspaceRole;
}

interface Group {
  id: number;
  name: string;
  description?: string | null;
}

interface GroupMember {
  id: number;
  userId: number;
  email: string;
  firstName: string;
  lastName: string;
}

interface TrainingInput {
  title: string;
  description: string;
  startDatetime: string;
  endDatetime: string;
  location?: string;
  visibleGroupIds: number[];
}

export default function AdminPage() {
  const router = useRouter();
  const { session } = useSession();
  const { data: workspaces } = useSWR<WorkspaceSummary[]>("/api/workspaces", (path) =>
    api.get<WorkspaceSummary[]>(path)
  );

  const adminWorkspaces = useMemo(
    () => (workspaces || []).filter((w) => w.role === "ADMIN" || w.role === "COACH"),
    [workspaces]
  );
  const [workspaceId, setWorkspaceId] = useState<number | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [groupMembers, setGroupMembers] = useState<Record<number, GroupMember[]>>({});
  const [trainings, setTrainings] = useState<any[]>([]);
  const [trainingForm, setTrainingForm] = useState<TrainingInput>({
    title: "",
    description: "",
    startDatetime: "",
    endDatetime: "",
    location: "",
    visibleGroupIds: []
  });
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (adminWorkspaces.length && !workspaceId) {
      setWorkspaceId(adminWorkspaces[0].id);
    }
  }, [adminWorkspaces, workspaceId]);

  useEffect(() => {
    const loadData = async () => {
      if (!workspaceId) return;
      const [memberList, groupList, trainingList] = await Promise.all([
        api.get<Member[]>(`/api/workspaces/${workspaceId}/members`),
        api.get<Group[]>(`/api/workspaces/${workspaceId}/groups`),
        api.get<any[]>(`/api/workspaces/${workspaceId}/trainings`)
      ]);
      setMembers(memberList);
      setGroups(groupList);
      setTrainings(trainingList);

      const gm: Record<number, Member[]> = {};
      for (const g of groupList) {
        gm[g.id] = await api.get<Member[]>(`/api/groups/${g.id}/members`);
      }
      setGroupMembers(gm);
    };
    loadData().catch((err) => setMessage(err.message));
  }, [workspaceId]);

  const logout = async () => {
    await api.post("/api/auth/logout");
    router.push("/");
  };

  const addMember = async (formData: FormData) => {
    const email = formData.get("email") as string;
    const role = (formData.get("role") as WorkspaceRole) || "ATHLETE";
    if (!workspaceId) return;
    await api.post(`/api/workspaces/${workspaceId}/members`, { email, role });
    const updated = await api.get<Member[]>(`/api/workspaces/${workspaceId}/members`);
    setMembers(updated);
  };

  const updateRole = async (memberId: number, role: WorkspaceRole) => {
    if (!workspaceId) return;
    await api.patch(`/api/workspaces/${workspaceId}/members/${memberId}`, { role });
    const updated = await api.get<Member[]>(`/api/workspaces/${workspaceId}/members`);
    setMembers(updated);
  };

  const removeMember = async (memberId: number) => {
    if (!workspaceId) return;
    await api.del(`/api/workspaces/${workspaceId}/members/${memberId}`);
    setMembers((prev) => prev.filter((m) => m.id !== memberId));
  };

  const createGroup = async (formData: FormData) => {
    const name = formData.get("name") as string;
    const description = (formData.get("description") as string) || undefined;
    if (!workspaceId) return;
    await api.post(`/api/workspaces/${workspaceId}/groups`, { name, description });
    const list = await api.get<Group[]>(`/api/workspaces/${workspaceId}/groups`);
    setGroups(list);
  };

  const addMemberToGroup = async (groupId: number, userId: number) => {
    await api.post(`/api/groups/${groupId}/members`, { userId });
    const updated = await api.get<Member[]>(`/api/groups/${groupId}/members`);
    setGroupMembers((prev) => ({ ...prev, [groupId]: updated }));
  };

  const removeMemberFromGroup = async (groupId: number, membershipId: number) => {
    await api.del(`/api/groups/${groupId}/members/${membershipId}`);
    const updated = await api.get<Member[]>(`/api/groups/${groupId}/members`);
    setGroupMembers((prev) => ({ ...prev, [groupId]: updated }));
  };

  const createTraining = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!workspaceId) return;
    await api.post(`/api/workspaces/${workspaceId}/trainings`, {
      ...trainingForm
    });
    setTrainingForm({
      title: "",
      description: "",
      startDatetime: "",
      endDatetime: "",
      location: "",
      visibleGroupIds: []
    });
    const updated = await api.get<any[]>(`/api/workspaces/${workspaceId}/trainings`);
    setTrainings(updated);
  };

  if (!session) {
    router.push("/");
    return null;
  }

  return (
    <div className="min-h-screen px-4 py-6 space-y-4">
      <TopNav
        userName={`${session.user.firstName} ${session.user.lastName}`}
        onLogout={logout}
      />

      <div className="glass rounded-2xl p-4 border border-white/5">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-semibold">Administration</h2>
          <select
            value={workspaceId || ""}
            onChange={(e) => setWorkspaceId(Number(e.target.value))}
            className="bg-white/10 border border-white/10 rounded-lg px-3 py-2"
          >
            {adminWorkspaces.map((ws) => (
              <option key={ws.id} value={ws.id}>
                {ws.name} ({ws.role.toLowerCase()})
              </option>
            ))}
          </select>
        </div>
        {message && <div className="text-red-300 mt-2">{message}</div>}
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <section className="glass rounded-2xl p-4 border border-white/5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Membres</h3>
            <form
              className="flex gap-2 text-sm"
              onSubmit={(e) => {
                e.preventDefault();
                addMember(new FormData(e.currentTarget));
                e.currentTarget.reset();
              }}
            >
              <input
                name="email"
                placeholder="email"
                className="bg-white/10 border border-white/10 rounded-lg px-2 py-1"
                required
              />
              <select
                name="role"
                className="bg-white/10 border border-white/10 rounded-lg px-2 py-1"
              >
                <option>ATHLETE</option>
                <option>COACH</option>
                <option>ADMIN</option>
                <option>GUEST</option>
              </select>
              <button
                type="submit"
                className="px-3 py-1 rounded-lg bg-gradient-to-r from-cyan-300 to-emerald-300 text-slate-900 font-semibold"
              >
                Ajouter
              </button>
            </form>
          </div>
          <div className="space-y-2 text-sm">
            {members.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between bg-white/5 rounded-lg px-3 py-2 border border-white/10"
              >
                <div>
                  <div className="font-semibold">
                    {m.firstName} {m.lastName}
                  </div>
                  <div className="text-white/60">{m.email}</div>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={m.role}
                    onChange={(e) => updateRole(m.id, e.target.value as WorkspaceRole)}
                    className="bg-white/10 border border-white/10 rounded-lg px-2 py-1"
                  >
                    <option>ADMIN</option>
                    <option>COACH</option>
                    <option>ATHLETE</option>
                    <option>GUEST</option>
                  </select>
                  <button
                    onClick={() => removeMember(m.id)}
                    className="text-xs text-red-200 underline"
                  >
                    Retirer
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="glass rounded-2xl p-4 border border-white/5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Groupes</h3>
            <form
              className="flex gap-2 text-sm"
              onSubmit={(e) => {
                e.preventDefault();
                createGroup(new FormData(e.currentTarget));
                e.currentTarget.reset();
              }}
            >
              <input
                name="name"
                placeholder="Nom du groupe"
                className="bg-white/10 border border-white/10 rounded-lg px-2 py-1"
                required
              />
              <input
                name="description"
                placeholder="Description"
                className="bg-white/10 border border-white/10 rounded-lg px-2 py-1"
              />
              <button
                type="submit"
                className="px-3 py-1 rounded-lg bg-gradient-to-r from-cyan-300 to-emerald-300 text-slate-900 font-semibold"
              >
                Créer
              </button>
            </form>
          </div>
          <div className="space-y-3 text-sm">
            {groups.map((g) => (
              <div key={g.id} className="bg-white/5 rounded-lg px-3 py-2 border border-white/10">
                <div className="font-semibold">{g.name}</div>
                <div className="text-white/60 text-xs mb-2">{g.description || "—"}</div>
                <div className="flex items-center gap-2 mb-2">
                  <select
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (val) addMemberToGroup(g.id, val);
                    }}
                    className="bg-white/10 border border-white/10 rounded-lg px-2 py-1"
                    defaultValue=""
                  >
                    <option value="">Ajouter un membre</option>
                    {members.map((m) => (
                      <option key={m.id} value={m.userId}>
                        {m.firstName} {m.lastName}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-wrap gap-2 text-xs">
                  {(groupMembers[g.id] || []).map((gm) => (
                    <span
                      key={gm.id}
                      className="px-2 py-1 rounded-full bg-white/10 border border-white/10 flex items-center gap-2"
                    >
                      {gm.firstName} {gm.lastName}
                      <button
                        onClick={() => removeMemberFromGroup(g.id, gm.id)}
                        className="text-red-200"
                      >
                        ✕
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="glass rounded-2xl p-4 border border-white/5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">Créer un entraînement</h3>
        </div>
        <form className="grid md:grid-cols-2 gap-3 text-sm" onSubmit={createTraining}>
          <label className="space-y-1">
            <span>Titre</span>
            <input
              required
              value={trainingForm.title}
              onChange={(e) => setTrainingForm((f) => ({ ...f, title: e.target.value }))}
              className="w-full bg-white/10 border border-white/10 rounded-lg px-3 py-2"
            />
          </label>
          <label className="space-y-1">
            <span>Lieu (optionnel)</span>
            <input
              value={trainingForm.location}
              onChange={(e) => setTrainingForm((f) => ({ ...f, location: e.target.value }))}
              className="w-full bg-white/10 border border-white/10 rounded-lg px-3 py-2"
            />
          </label>
          <label className="space-y-1 md:col-span-2">
            <span>Description</span>
            <textarea
              required
              value={trainingForm.description}
              onChange={(e) => setTrainingForm((f) => ({ ...f, description: e.target.value }))}
              className="w-full bg-white/10 border border-white/10 rounded-lg px-3 py-2"
            />
          </label>
          <label className="space-y-1">
            <span>Début</span>
            <input
              type="datetime-local"
              required
              value={trainingForm.startDatetime}
              onChange={(e) => setTrainingForm((f) => ({ ...f, startDatetime: e.target.value }))}
              className="w-full bg-white/10 border border-white/10 rounded-lg px-3 py-2"
            />
          </label>
          <label className="space-y-1">
            <span>Fin</span>
            <input
              type="datetime-local"
              required
              value={trainingForm.endDatetime}
              onChange={(e) => setTrainingForm((f) => ({ ...f, endDatetime: e.target.value }))}
              className="w-full bg-white/10 border border-white/10 rounded-lg px-3 py-2"
            />
          </label>
          <fieldset className="md:col-span-2">
            <legend className="text-sm mb-2">Groupes visibles</legend>
            <div className="flex flex-wrap gap-2">
              {groups.map((g) => {
                const checked = trainingForm.visibleGroupIds.includes(g.id);
                return (
                  <label
                    key={g.id}
                    className={`px-3 py-2 rounded-lg border ${
                      checked ? "bg-white text-slate-900" : "bg-white/10 border-white/10 text-white"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setTrainingForm((f) => ({
                          ...f,
                          visibleGroupIds: checked
                            ? f.visibleGroupIds.filter((id) => id !== g.id)
                            : [...f.visibleGroupIds, g.id]
                        }))
                      }
                      className="hidden"
                    />
                    {g.name}
                  </label>
                );
              })}
            </div>
          </fieldset>
          <button
            type="submit"
            className="md:col-span-2 px-4 py-2 rounded-lg bg-gradient-to-r from-cyan-300 to-emerald-300 text-slate-900 font-semibold"
          >
            Créer l&apos;entraînement
          </button>
        </form>
        <div className="grid md:grid-cols-3 gap-3">
          {trainings.map((t) => (
            <div key={t.id} className="bg-white/5 rounded-lg p-3 border border-white/10 text-sm">
              <div className="font-semibold">{t.title}</div>
              <div className="text-white/60">
                {new Date(t.startDatetime).toLocaleString()} →{" "}
                {new Date(t.endDatetime).toLocaleTimeString()}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
