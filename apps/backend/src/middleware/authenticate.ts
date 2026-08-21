import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import { prisma } from "../config/database.js";
import { env } from "../config/env.js";
import { HttpError } from "../common/http-error.js";

type AccessPayload = jwt.JwtPayload & { sub: string; type: "access" };

export const authenticate: RequestHandler = async (req, res, next) => {
  void res;
  try {
    const header = req.get("authorization");
    if (!header?.startsWith("Bearer ")) {
      throw new HttpError(401, "UNAUTHORIZED", "A bearer token is required");
    }
    const payload = jwt.verify(
      header.slice(7),
      env.JWT_ACCESS_SECRET,
    ) as AccessPayload;
    if (payload.type !== "access" || !payload.sub) {
      throw new HttpError(401, "UNAUTHORIZED", "Invalid access token");
    }
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      include: {
        role: { include: { permissions: { include: { permission: true } } } },
      },
    });
    if (!user?.isActive || !user.role) {
      throw new HttpError(
        401,
        "UNAUTHORIZED",
        "User is inactive or does not exist",
      );
    }
    req.user = {
      id: user.id,
      email: user.email,
      roles: [user.role.name],
      permissions: user.role.permissions.map(
        ({ permission }) => permission.name,
      ),
    };
    next();
  } catch (error) {
    next(
      error instanceof jwt.JsonWebTokenError
        ? new HttpError(401, "UNAUTHORIZED", "Invalid access token")
        : error,
    );
  }
};
