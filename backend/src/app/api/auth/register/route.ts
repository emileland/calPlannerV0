import { NextRequest, NextResponse } from "next/server";
import { hashPassword, createSession, setSessionCookie } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { email, password, firstName, lastName } = body as Record<string, string>;
  if (!email || !password || !firstName || !lastName) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json({ error: "Email already in use" }, { status: 409 });
  }

  const passwordHash = await hashPassword(password);

  const result = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email,
        passwordHash,
        firstName,
        lastName
      }
    });

    const workspace = await tx.workspace.create({
      data: {
        name: `${firstName} ${lastName}`,
        type: "PERSONAL",
        ownerUserId: user.id
      }
    });

    await tx.workspaceMembership.create({
      data: {
        userId: user.id,
        workspaceId: workspace.id,
        role: "ADMIN"
      }
    });

    return { user, workspace };
  });

  const { token, expiresAt } = await createSession(result.user.id);
  const response = NextResponse.json({
    user: {
      id: result.user.id,
      email: result.user.email,
      firstName: result.user.firstName,
      lastName: result.user.lastName
    },
    personalWorkspaceId: result.workspace.id
  });
  setSessionCookie(response, token, expiresAt);
  return response;
}
