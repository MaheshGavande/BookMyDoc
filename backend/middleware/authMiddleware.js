import jwt from "jsonwebtoken";
export const authMiddleware = (role) => (req, res, next) => {
  try {
    req.user = jwt.verify(req.cookies[`${role}Token`], process.env.JWT_SECRET);
    if (req.user.role !== role) throw new Error();
    next();
  } catch {
    res.status(401).json({ success: false, message: "Please log in" });
  }
};
