import { createHash, randomUUID } from "node:crypto";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { prisma } from "../../config/database.js";
import { env } from "../../config/env.js";
import { HttpError } from "../../common/http-error.js";
import { serializeUser } from "../../common/serialize.js";

const userInclude = {
  role: { include: { permissions: { include: { permission: true } } } },
} as const;

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function durationInMs(value: string) {
  const match = /^(\d+)\s*(s|m|h|d)$/.exec(value);
  if (!match) return 7 * 24 * 60 * 60 * 1000;
  const units = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 };
  return Number(match[1]) * units[match[2] as keyof typeof units];
}

function signAccessToken(user: { id: string; email: string }) {
  return jwt.sign(
    { sub: user.id, email: user.email, type: "access" },
    env.JWT_ACCESS_SECRET,
    {
      expiresIn: env.JWT_ACCESS_EXPIRES_IN as jwt.SignOptions["expiresIn"],
    },
  );
}

async function issueRefreshToken(
  userId: string,
  ipAddress?: string,
  userAgent?: string,
) {
  const tokenId = randomUUID();
  const rawToken = jwt.sign(
    { sub: userId, type: "refresh" },
    env.JWT_REFRESH_SECRET,
    {
      expiresIn: env.JWT_REFRESH_EXPIRES_IN as jwt.SignOptions["expiresIn"],
      jwtid: tokenId,
    },
  );
  await prisma.refreshToken.create({
    data: {
      tokenHash: hashToken(rawToken),
      userId,
      expiresAt: new Date(
        Date.now() + durationInMs(env.JWT_REFRESH_EXPIRES_IN),
      ),
      ipAddress,
      userAgent,
    },
  });
  return rawToken;
}

export async function login(
  email: string,
  password: string,
  ip?: string,
  userAgent?: string,
) {
  const user = await prisma.user.findUnique({
    where: { email },
    include: userInclude,
  });
  if (
    !user ||
    !user.isActive ||
    !(await bcrypt.compare(password, user.passwordHash))
  ) {
    throw new HttpError(
      401,
      "INVALID_CREDENTIALS",
      "Invalid email or password",
    );
  }
  return {
    accessToken: signAccessToken(user),
    refreshToken: await issueRefreshToken(user.id, ip, userAgent),
    user: serializeUser(user),
  };
}

export async function rotateRefreshToken(
  rawToken: string,
  ip?: string,
  userAgent?: string,
) {
  let payload: jwt.JwtPayload;
  try {
    payload = jwt.verify(rawToken, env.JWT_REFRESH_SECRET) as jwt.JwtPayload;
  } catch {
    throw new HttpError(
      401,
      "INVALID_REFRESH_TOKEN",
      "Invalid or expired refresh token",
    );
  }
  if (payload.type !== "refresh" || typeof payload.sub !== "string") {
    throw new HttpError(
      401,
      "INVALID_REFRESH_TOKEN",
      "Invalid or expired refresh token",
    );
  }
  const token = await prisma.refreshToken.findUnique({
    where: { tokenHash: hashToken(rawToken) },
    include: { user: { include: userInclude } },
  });
  if (
    !token ||
    token.userId !== payload.sub ||
    token.revokedAt ||
    token.expiresAt <= new Date() ||
    !token.user.isActive
  ) {
    throw new HttpError(
      401,
      "INVALID_REFRESH_TOKEN",
      "Invalid or expired refresh token",
    );
  }
  const nextRawToken = jwt.sign(
    { sub: token.userId, type: "refresh" },
    env.JWT_REFRESH_SECRET,
    {
      expiresIn: env.JWT_REFRESH_EXPIRES_IN as jwt.SignOptions["expiresIn"],
      jwtid: randomUUID(),
    },
  );
  await prisma.$transaction(async (tx) => {
    const created = await tx.refreshToken.create({
      data: {
        tokenHash: hashToken(nextRawToken),
        userId: token.userId,
        expiresAt: new Date(
          Date.now() + durationInMs(env.JWT_REFRESH_EXPIRES_IN),
        ),
        ipAddress: ip,
        userAgent,
      },
    });
    const revoked = await tx.refreshToken.updateMany({
      where: { id: token.id, revokedAt: null },
      data: { revokedAt: new Date(), replacedById: created.id },
    });
    if (revoked.count !== 1) {
      throw new HttpError(
        401,
        "INVALID_REFRESH_TOKEN",
        "Refresh token has already been rotated",
      );
    }
  });
  return {
    accessToken: signAccessToken(token.user),
    refreshToken: nextRawToken,
    user: serializeUser(token.user),
  };
}

export async function logout(rawToken: string) {
  await prisma.refreshToken.updateMany({
    where: { tokenHash: hashToken(rawToken), revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function currentUser(id: string) {
  const user = await prisma.user.findUnique({
    where: { id },
    include: userInclude,
  });
  if (!user || !user.isActive)
    throw new HttpError(404, "USER_NOT_FOUND", "User not found");
  return serializeUser(user);
}
