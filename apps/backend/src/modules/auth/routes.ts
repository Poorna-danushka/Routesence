import { Router } from "express";
import { asyncHandler } from "../../common/async-handler.js";
import { authenticate } from "../../middleware/authenticate.js";
import { validate } from "../../middleware/validate.js";
import * as controller from "./controller.js";
import { loginSchema, refreshSchema } from "./schemas.js";

export const authRouter = Router();
authRouter.post(
  "/login",
  validate(loginSchema),
  asyncHandler(controller.login),
);
authRouter.post(
  "/refresh",
  validate(refreshSchema),
  asyncHandler(controller.refresh),
);
authRouter.post(
  "/logout",
  validate(refreshSchema),
  asyncHandler(controller.logout),
);
authRouter.get("/me", authenticate, asyncHandler(controller.me));
