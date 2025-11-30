"use client";

import useSWR from "swr";
import { api } from "@/lib/api";
import { WorkspaceRole, WorkspaceType } from "@/types";

interface SessionData {
  user: {
    id: number;
    email: string;
    firstName: string;
    lastName: string;
  };
  memberships: {
    workspaceId: number;
    workspaceName: string;
    workspaceType: WorkspaceType;
    role: WorkspaceRole;
  }[];
}

export function useSession() {
  const { data, error, mutate, isLoading } = useSWR<SessionData>(
    "/api/auth/me",
    (path) => api.get<SessionData>(path)
  );

  return { session: data, error, isLoading, mutate };
}
