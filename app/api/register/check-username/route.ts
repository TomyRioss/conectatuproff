import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { clientIp, rateLimit, tooManyRequests } from "@/lib/rate-limit";
import { normalizeUsername, USERNAME_MIN_LENGTH } from "@/lib/username";

export async function GET(request: Request) {
  const rl = rateLimit(`check-username:${clientIp(request)}`, 30, 60_000);
  if (!rl.ok) return tooManyRequests(rl.retryAfterSec);

  const { searchParams } = new URL(request.url);
  const rawUsername = searchParams.get("username") ?? "";
  const username = normalizeUsername(rawUsername);

  if (!username || username.length < USERNAME_MIN_LENGTH) {
    return NextResponse.json({ available: null });
  }

  try {
    const existing = await prisma.user.findFirst({
      where: { username: { equals: username, mode: "insensitive" } },
      select: { id: true },
    });

    return NextResponse.json({ available: !existing });
  } catch (err) {
    console.error("[register/check-username]", err);
    return NextResponse.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}
