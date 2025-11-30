import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

async function ensureVisibility(
  userId: number,
  workspaceId: number,
  trainingId: number
) {
  const groups = await prisma.groupMembership.findMany({
    where: { userId, group: { workspaceId } },
    select: { groupId: true }
  });
  const groupIds = groups.map((g) => g.groupId);
  if (groupIds.length === 0) return false;

  const visible = await prisma.scheduledTrainingVisibleGroup.findFirst({
    where: { scheduledTrainingId: trainingId, groupId: { in: groupIds } }
  });
  return Boolean(visible);
}

export async function GET(
  req: NextRequest,
  { params }: { params: { trainingId: string } }
) {
  const user = await getSessionUser(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const trainingId = Number(params.trainingId);

  const training = await prisma.scheduledTraining.findUnique({
    where: { id: trainingId },
    include: {
      visibleGroups: { include: { group: true } },
      registrations: { include: { user: true } }
    }
  });
  if (!training) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const membership = await prisma.workspaceMembership.findUnique({
    where: { workspaceId_userId: { workspaceId: training.workspaceId, userId: user.id } }
  });
  if (!membership) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  if (membership.role !== "ADMIN" && membership.role !== "COACH") {
    const isVisible = await ensureVisibility(user.id, training.workspaceId, training.id);
    if (!isVisible) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json(training);
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { trainingId: string } }
) {
  const user = await getSessionUser(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const trainingId = Number(params.trainingId);
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });

  const training = await prisma.scheduledTraining.findUnique({
    where: { id: trainingId }
  });
  if (!training) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const membership = await prisma.workspaceMembership.findUnique({
    where: { workspaceId_userId: { workspaceId: training.workspaceId, userId: user.id } }
  });
  const canEdit =
    membership &&
    (membership.role === "ADMIN" ||
      membership.role === "COACH" ||
      training.createdByUserId === user.id);
  if (!canEdit) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const {
    title,
    description,
    startDatetime,
    endDatetime,
    location,
    visibleGroupIds
  } = body as {
    title?: string;
    description?: string;
    startDatetime?: string;
    endDatetime?: string;
    location?: string;
    visibleGroupIds?: number[];
  };

  const allowedGroupIds =
    visibleGroupIds && Array.isArray(visibleGroupIds)
      ? (
          await prisma.group.findMany({
            where: { id: { in: visibleGroupIds }, workspaceId: training.workspaceId },
            select: { id: true }
          })
        ).map((g) => g.id)
      : undefined;

  const updateData: Record<string, unknown> = {};
  if (title) updateData.title = title;
  if (description) updateData.description = description;
  if (startDatetime) updateData.startDatetime = new Date(startDatetime);
  if (endDatetime) updateData.endDatetime = new Date(endDatetime);
  if (location !== undefined) updateData.location = location;

  const result = await prisma.$transaction(async (tx) => {
    const updated = await tx.scheduledTraining.update({
      where: { id: trainingId },
      data: updateData
    });
    if (allowedGroupIds) {
      await tx.scheduledTrainingVisibleGroup.deleteMany({
        where: { scheduledTrainingId: trainingId }
      });
      await tx.scheduledTrainingVisibleGroup.createMany({
        data: allowedGroupIds.map((groupId) => ({ groupId, scheduledTrainingId: trainingId }))
      });
    }
    return updated;
  });

  return NextResponse.json(result);
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { trainingId: string } }
) {
  const user = await getSessionUser(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const trainingId = Number(params.trainingId);

  const training = await prisma.scheduledTraining.findUnique({
    where: { id: trainingId }
  });
  if (!training) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const membership = await prisma.workspaceMembership.findUnique({
    where: { workspaceId_userId: { workspaceId: training.workspaceId, userId: user.id } }
  });

  if (
    !membership ||
    (membership.role !== "ADMIN" &&
      membership.role !== "COACH" &&
      training.createdByUserId !== user.id)
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await prisma.scheduledTraining.delete({ where: { id: trainingId } });
  return NextResponse.json({ success: true });
}
