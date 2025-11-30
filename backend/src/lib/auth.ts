import { User } from "@prisma/client";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "./prisma";

const cookieName = process.env.SESSION_COOKIE_NAME ?? "sp_session";
const sessionTtlDays = parseInt(process.env.SESSION_TTL_DAYS ?? "7", 10);

export async function hashPassword(password: string) {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export function setSessionCookie(response: NextResponse, token: string, expiresAt: Date) {
  response.cookies.set(cookieName, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    expires: expiresAt
  });
}

export function clearSessionCookie(response: NextResponse) {
  response.cookies.set(cookieName, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    expires: new Date(0)
  });
}

export async function createSession(userId: number) {
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + sessionTtlDays * 24 * 60 * 60 * 1000);
  await prisma.session.create({
    data: {
      token,
      userId,
      expiresAt
    }
  });
  return { token, expiresAt };
}

export async function getSessionUser(req: NextRequest): Promise<User | null> {
  const token = req.cookies.get(cookieName)?.value;
  if (!token) return null;
  const session = await prisma.session.findUnique({
    where: { token },
    include: { user: true }
  });
  if (!session) return null;
  if (session.expiresAt.getTime() < Date.now()) {
    await prisma.session.delete({ where: { token } });
    return null;
  }
  return session.user;
}

export async function requireUser(req: NextRequest): Promise<User> {
  const user = await getSessionUser(req);
  if (!user) {
    const res = NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    throw res;
  }
  return user;
}

export function buildAuthError(message = "Unauthorized") {
  return NextResponse.json({ error: message }, { status: 401 });
}
