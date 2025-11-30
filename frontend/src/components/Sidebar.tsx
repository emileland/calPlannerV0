"use client";

import { WorkspaceSummary } from "@/types";

interface Props {
  workspaces: WorkspaceSummary[];
  selected: number[];
  onToggle: (id: number) => void;
}

export function Sidebar({ workspaces, selected, onToggle }: Props) {
  return (
    <aside className="w-full md:w-64 glass rounded-2xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Workspaces</h3>
        <button
          className="text-xs text-white/60"
          onClick={() => onToggle(-1)}
          title="(Dé)sélectionner tout"
        >
          toggle all
        </button>
      </div>
      <div className="space-y-2">
        {workspaces.map((ws) => {
          const checked = selected.includes(ws.id);
          return (
            <label
              key={ws.id}
              className="flex items-center gap-3 p-2 rounded-lg bg-white/5 border border-white/5"
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => onToggle(ws.id)}
                className="accent-cyan-300"
              />
              <div>
                <div className="font-medium">{ws.name}</div>
                <div className="text-xs text-white/60">
                  {ws.type.toLowerCase()} · rôle {ws.role.toLowerCase()}
                </div>
              </div>
            </label>
          );
        })}
      </div>
    </aside>
  );
}
