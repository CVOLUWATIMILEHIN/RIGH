import { applyApiSecurityHeaders } from "./_security.js";

export default function handler(req, res) {
  applyApiSecurityHeaders(req, res, "GET, OPTIONS");
  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }
  return res.status(200).json({ status: "ok" });
}
