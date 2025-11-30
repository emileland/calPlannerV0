export type WorkspaceType = "PERSONAL" | "ORGANIZATION";
export type WorkspaceRole = "ADMIN" | "COACH" | "ATHLETE" | "GUEST";

export interface WorkspaceSummary {
  id: number;
  name: string;
  type: WorkspaceType;
  role: WorkspaceRole;
}

export interface Training {
  id: number;
  workspaceId: number;
  title: string;
  description: string;
  location?: string | null;
  startDatetime: string;
  endDatetime: string;
  visibleGroups: { groupId: number; group?: { id: number; name: string } }[];
  isRegistered?: boolean;
}

export interface UserProfile {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
}
