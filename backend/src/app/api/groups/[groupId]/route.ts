import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

async function loadGroup(groupId: number) {
  return prisma.group.findUnique({ where: { id: groupId } });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { groupId: string } }
) {
  const user = await getSessionUser(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const groupId = Number(params.groupId);
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });

  const group = await loadGroup(groupId);
  if (!group) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const membership = await prisma.workspaceMembership.findUnique({
    where: { workspaceId_userId: { workspaceId: group.workspaceId, userId: user.id } }
  });
  if (!membership || (membership.role !== "ADMIN" && membership.role !== "COACH")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { name, description } = body as { name?: string; description?: string };
  const updated = await prisma.group.update({
    where: { id: groupId },
    data: { name, description }
  });
  return NextResponse.json(updated);
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { groupId: string } }
) {
  const user = await getSessionUser(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const groupId = Number(params.groupId);
  const group = await loadGroup(groupId);
  if (!group) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const membership = await prisma.workspaceMembership.findUnique({
    where: { workspaceId_userId: { workspaceId: group.workspaceId, userId: user.id } }
  });
  if (!membership || membership.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await prisma.group.delete({ where: { id: groupId } });
  return NextResponse.json({ success: true });
}
