import type { Request, Response } from "express";
import { recordAudit } from "../../common/audit.js";
import * as authService from "./service.js";

export async function login(req: Request, res: Response) {
  const result = await authService.login(
    req.body.email,
    req.body.password,
    req.ip,
    req.get("user-agent"),
  );
  await recordAudit(req, "login", "User", result.user.id);
  res.json({ success: true, data: result });
}

export async function refresh(req: Request, res: Response) {
  const result = await authService.rotateRefreshToken(
    req.body.refreshToken,
    req.ip,
    req.get("user-agent"),
  );
  await recordAudit(req, "refresh", "User", result.user.id);
  res.json({ success: true, data: result });
}

export async function logout(req: Request, res: Response) {
  await authService.logout(req.body.refreshToken);
  await recordAudit(req, "logout", "User");
  res.json({ success: true, data: { message: "Logged out" } });
}

export async function me(req: Request, res: Response) {
  res.json({
    success: true,
    data: await authService.currentUser(req.user!.id),
  });
}
