import { Request, Response, NextFunction } from "express";

export const requireVersion = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  let version =
    req.header("If-Match-Version") &&
    /^\d+$/.test(req.header("If-Match-Version") || "")
      ? parseInt(req.header("If-Match-Version") || "0", 10)
      : null;
  if (!version) {
    return res
      .status(400)
      .json({ error: "Missing or invalid If-Match-Version header" });
  }

  req.version = version;

  next();
};
