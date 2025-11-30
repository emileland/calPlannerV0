"use client";

import { useRouter } from "next/navigation";
import { useSession } from "@/hooks/useSession";
import { TopNav } from "@/components/TopNav";
import { api } from "@/lib/api";

export default function AccountPage() {
  const { session } = useSession();
  const router = useRouter();

  if (!session) {
    router.push("/");
    return null;
  }

  const logout = async () => {
    await api.post("/api/auth/logout");
    router.push("/");
  };

  return (
    <div className="min-h-screen px-4 py-6 space-y-4">
      <TopNav
        userName={`${session.user.firstName} ${session.user.lastName}`}
        onLogout={logout}
      />
      <div className="glass rounded-2xl p-6 border border-white/5 space-y-4">
        <h2 className="text-xl font-semibold">Mon compte</h2>
        <div className="grid md:grid-cols-2 gap-4 text-sm">
          <div className="bg-white/5 rounded-lg p-4 border border-white/10">
            <div className="text-white/60">Nom</div>
            <div className="text-lg font-semibold">
              {session.user.firstName} {session.user.lastName}
            </div>
            <div className="text-white/60 mt-2">Email</div>
            <div className="text-lg">{session.user.email}</div>
          </div>
          <div className="bg-white/5 rounded-lg p-4 border border-white/10">
            <div className="text-white/60">Workspaces</div>
            <div className="space-y-2 mt-2">
              {session.memberships.map((m) => (
                <div key={m.workspaceId} className="flex items-center justify-between">
                  <div>
                    <div className="font-semibold">{m.workspaceName}</div>
                    <div className="text-white/60 text-xs">
                      {m.workspaceType.toLowerCase()} · {m.role.toLowerCase()}
                    </div>
                  </div>
                  <button
                    className="text-xs text-cyan-200 underline"
                    onClick={() => router.push("/dashboard")}
                  >
                    Ouvrir
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
