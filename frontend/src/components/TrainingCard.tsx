"use client";

import { Training } from "@/types";

function formatDateRange(start: string, end: string) {
  const startDate = new Date(start);
  const endDate = new Date(end);
  const dateFormatter = new Intl.DateTimeFormat("fr-FR", {
    weekday: "short",
    day: "2-digit",
    month: "short"
  });
  const timeFormatter = new Intl.DateTimeFormat("fr-FR", {
    hour: "2-digit",
    minute: "2-digit"
  });
  return `${dateFormatter.format(startDate)} · ${timeFormatter.format(startDate)} → ${timeFormatter.format(
    endDate
  )}`;
}

interface Props {
  training: Training;
  workspaceName: string;
  onRegister: (id: number) => Promise<void>;
  onUnregister: (id: number) => Promise<void>;
}

export function TrainingCard({ training, workspaceName, onRegister, onUnregister }: Props) {
  return (
    <div className="glass rounded-2xl p-4 border border-white/5 flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="text-sm text-white/60">{workspaceName}</div>
          <div className="text-xl font-semibold">{training.title}</div>
        </div>
        <div className="text-sm text-white/70 px-3 py-1 rounded-full bg-white/10 border border-white/10">
          {formatDateRange(training.startDatetime, training.endDatetime)}
        </div>
      </div>
      <p className="text-white/70 text-sm">{training.description}</p>
      {training.location && (
        <div className="text-sm text-white/60">Lieu : {training.location}</div>
      )}
      <div className="flex items-center justify-between mt-auto">
        <div className="flex gap-2 flex-wrap text-xs text-white/60">
          {training.visibleGroups?.map((vg) => (
            <span key={vg.groupId} className="px-2 py-1 rounded-full bg-white/10 border border-white/5">
              {vg.group?.name ?? `Groupe ${vg.groupId}`}
            </span>
          ))}
        </div>
        {training.isRegistered ? (
          <button
            onClick={() => onUnregister(training.id)}
            className="px-3 py-2 rounded-lg bg-white/10 border border-white/10 text-sm"
          >
            Se désinscrire
          </button>
        ) : (
          <button
            onClick={() => onRegister(training.id)}
            className="px-3 py-2 rounded-lg bg-gradient-to-r from-cyan-300 to-emerald-300 text-slate-900 text-sm"
          >
            S&apos;inscrire
          </button>
        )}
      </div>
    </div>
  );
}
