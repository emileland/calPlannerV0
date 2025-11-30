import { NextRequest, NextResponse } from "next/server";
import { clearSessionCookie } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const token = req.cookies.get(process.env.SESSION_COOKIE_NAME ?? "sp_session")?.value;
  if (token) {
    await prisma.session.deleteMany({ where: { token } });
  }
  const response = NextResponse.json({ success: true });
  clearSessionCookie(response);
  return response;
}
