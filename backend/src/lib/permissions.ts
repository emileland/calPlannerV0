import { WorkspaceMembershipRole } from "@prisma/client";

export function canManageWorkspace(role: WorkspaceMembershipRole) {
  return role === "ADMIN";
}

export function canManageTrainings(role: WorkspaceMembershipRole) {
  return role === "ADMIN" || role === "COACH";
}

export function canSeeWorkspace(role: WorkspaceMembershipRole) {
  return Boolean(role);
}
