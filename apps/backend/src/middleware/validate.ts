import type { RequestHandler } from "express";
import { z } from "zod";

type RequestData = {
  body: unknown;
  params: object;
  query: object;
};

export const validate =
  <T extends RequestData>(schema: z.ZodType<T>): RequestHandler =>
  (req, res, next) => {
    void res;
    const result = schema.safeParse({
      body: req.body,
      params: req.params,
      query: req.query,
    });
    if (!result.success) {
      next(result.error);
      return;
    }
    const data = result.data;
    req.body = data.body;
    Object.assign(req.params, data.params);
    Object.defineProperty(req, "query", {
      configurable: true,
      enumerable: true,
      value: data.query,
      writable: true,
    });
    next();
  };
