export default function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", ["POST"]);
    return res.status(405).json({ error: "Method not allowed. Use POST." });
  }

  res.setHeader("Location", "/api/sample");
  return res.status(410).json({
    error: "This endpoint has been replaced by the unified sample pipeline.",
    endpoint: "/api/sample",
  });
}
