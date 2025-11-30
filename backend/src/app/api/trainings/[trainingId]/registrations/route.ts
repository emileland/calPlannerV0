import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

async function canSeeTraining(userId: number, workspaceId: number, trainingId: number) {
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
    where: { id: trainingId }
  });
  if (!training) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const membership = await prisma.workspaceMembership.findUnique({
    where: { workspaceId_userId: { workspaceId: training.workspaceId, userId: user.id } }
  });
  if (!membership || (membership.role !== "ADMIN" && membership.role !== "COACH")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const registrations = await prisma.trainingRegistration.findMany({
    where: { scheduledTrainingId: trainingId },
    include: { user: true }
  });
  return NextResponse.json(
    registrations.map((r) => ({
      id: r.id,
      status: r.status,
      userId: r.userId,
      firstName: r.user.firstName,
      lastName: r.user.lastName,
      email: r.user.email
    }))
  );
}

export async function POST(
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
  if (!membership) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  if (membership.role !== "ADMIN" && membership.role !== "COACH") {
    const visible = await canSeeTraining(user.id, training.workspaceId, trainingId);
    if (!visible) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const registration = await prisma.trainingRegistration.upsert({
    where: { scheduledTrainingId_userId: { scheduledTrainingId: trainingId, userId: user.id } },
    create: {
      scheduledTrainingId: trainingId,
      userId: user.id,
      status: "REGISTERED"
    },
    update: { status: "REGISTERED" }
  });

  return NextResponse.json(registration, { status: 201 });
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
  if (!membership) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  await prisma.trainingRegistration.updateMany({
    where: { scheduledTrainingId: trainingId, userId: user.id },
    data: { status: "CANCELLED" }
  });

  return NextResponse.json({ success: true });
}
