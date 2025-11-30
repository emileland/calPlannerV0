import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getSessionUser(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const workspaceId = Number(params.id);
  const url = new URL(req.url);
  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");

  const membership = await prisma.workspaceMembership.findUnique({
    where: { workspaceId_userId: { workspaceId, userId: user.id } }
  });
  if (!membership) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  let groupIds: number[] = [];
  if (membership.role !== "ADMIN" && membership.role !== "COACH") {
    const groups = await prisma.groupMembership.findMany({
      where: { userId: user.id, group: { workspaceId } },
      select: { groupId: true }
    });
    groupIds = groups.map((g) => g.groupId);
    if (groupIds.length === 0) {
      return NextResponse.json([]); // nothing visible
    }
  }

  const trainings = await prisma.scheduledTraining.findMany({
    where: {
      workspaceId,
      ...(from ? { startDatetime: { gte: new Date(from) } } : {}),
      ...(to ? { startDatetime: { lte: new Date(to) } } : {}),
      ...(membership.role === "ADMIN" || membership.role === "COACH"
        ? {}
        : { visibleGroups: { some: { groupId: { in: groupIds } } } })
    },
    orderBy: { startDatetime: "asc" },
    include: {
      visibleGroups: { include: { group: true } },
      registrations: true
    }
  });

  return NextResponse.json(
    trainings.map((t) => ({
      ...t,
      isRegistered: t.registrations.some(
        (r) => r.userId === user.id && r.status === "REGISTERED"
      )
    }))
  );
}

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getSessionUser(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const workspaceId = Number(params.id);
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });

  const { title, description, startDatetime, endDatetime, location, visibleGroupIds } =
    body as {
      title?: string;
      description?: string;
      startDatetime?: string;
      endDatetime?: string;
      location?: string;
      visibleGroupIds?: number[];
    };

  const membership = await prisma.workspaceMembership.findUnique({
    where: { workspaceId_userId: { workspaceId, userId: user.id } }
  });
  if (!membership || (membership.role !== "ADMIN" && membership.role !== "COACH")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (!title || !description || !startDatetime || !endDatetime) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }

  const allowedGroupIds =
    visibleGroupIds && Array.isArray(visibleGroupIds)
      ? (
          await prisma.group.findMany({
            where: { id: { in: visibleGroupIds }, workspaceId },
            select: { id: true }
          })
        ).map((g) => g.id)
      : [];

  const training = await prisma.scheduledTraining.create({
    data: {
      workspaceId,
      title,
      description,
      location,
      startDatetime: new Date(startDatetime),
      endDatetime: new Date(endDatetime),
      createdByUserId: user.id,
      visibleGroups: {
        create: allowedGroupIds.map((groupId) => ({ groupId }))
      }
    },
    include: { visibleGroups: true }
  });

  return NextResponse.json(training, { status: 201 });
}
