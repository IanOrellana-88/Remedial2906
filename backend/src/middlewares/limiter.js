import jsonwebtoken from "jsonwebtoken";
import { config } from "../../config.js";

export const validateAuthCookie = (allowedRoles = []) => {
  return (req, res, next) => {
    try {
      const { authCookie } = req.cookies;

      if (!authCookie) {
        return res.status(403).json({
          message: "No cookie found, Authorization required",
        });
      }

      const decoded = jsonwebtoken.verify(authCookie, config.jwt.secret);

      if (!allowedRoles.includes(decoded.role)) {
        return res.status(401).json({ message: "Access denied" });
      }

      req.user = decoded;
      next();
    } catch (error) {
      console.log("Auth error:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  };
};