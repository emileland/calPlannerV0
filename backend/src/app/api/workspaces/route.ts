import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const user = await getSessionUser(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const memberships = await prisma.workspaceMembership.findMany({
    where: { userId: user.id },
    include: { workspace: true }
  });

  return NextResponse.json(
    memberships.map((m) => ({
      id: m.workspace.id,
      name: m.workspace.name,
      type: m.workspace.type,
      role: m.role
    }))
  );
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  const { name, type } = body as Record<string, string>;
  if (!name) return NextResponse.json({ error: "Missing workspace name" }, { status: 400 });

  const workspace = await prisma.$transaction(async (tx) => {
    const ws = await tx.workspace.create({
      data: {
        name,
        type: type === "PERSONAL" ? "PERSONAL" : "ORGANIZATION",
        ownerUserId: user.id
      }
    });
    await tx.workspaceMembership.create({
      data: {
        workspaceId: ws.id,
        userId: user.id,
        role: "ADMIN"
      }
    });
    return ws;
  });

  return NextResponse.json(workspace, { status: 201 });
}
