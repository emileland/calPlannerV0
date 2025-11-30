import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

async function getGroupWithWorkspace(groupId: number) {
  return prisma.group.findUnique({ where: { id: groupId } });
}

export async function GET(
  req: NextRequest,
  { params }: { params: { groupId: string } }
) {
  const user = await getSessionUser(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const groupId = Number(params.groupId);
  const group = await getGroupWithWorkspace(groupId);
  if (!group) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const membership = await prisma.workspaceMembership.findUnique({
    where: { workspaceId_userId: { workspaceId: group.workspaceId, userId: user.id } }
  });
  if (!membership) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const members = await prisma.groupMembership.findMany({
    where: { groupId },
    include: { user: true }
  });
  return NextResponse.json(
    members.map((m) => ({
      id: m.id,
      userId: m.userId,
      email: m.user.email,
      firstName: m.user.firstName,
      lastName: m.user.lastName,
      createdAt: m.createdAt
    }))
  );
}

export async function POST(
  req: NextRequest,
  { params }: { params: { groupId: string } }
) {
  const user = await getSessionUser(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const groupId = Number(params.groupId);
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  const { userId } = body as { userId?: number };

  const group = await getGroupWithWorkspace(groupId);
  if (!group) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const membership = await prisma.workspaceMembership.findUnique({
    where: { workspaceId_userId: { workspaceId: group.workspaceId, userId: user.id } }
  });
  if (!membership || (membership.role !== "ADMIN" && membership.role !== "COACH")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (!userId) return NextResponse.json({ error: "Missing userId" }, { status: 400 });

  const targetMembership = await prisma.workspaceMembership.findUnique({
    where: { workspaceId_userId: { workspaceId: group.workspaceId, userId } }
  });
  if (!targetMembership) {
    return NextResponse.json({ error: "User is not in workspace" }, { status: 400 });
  }

  const member = await prisma.groupMembership.create({
    data: {
      groupId,
      userId
    }
  });
  return NextResponse.json(member, { status: 201 });
}
