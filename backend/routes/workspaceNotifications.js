const { Router } = require("express");
const { validateJwt, validateJwtAdmin } = require("../middlewares/validate-jwt");
const { pool } = require("../database/config");
const router = Router();

function scope(admin, id) {
  return admin ? { clause: "n.audience = 'admin'", args: [], reader: "admin:" + id } :
    { clause: "(n.audience = 'clients' OR (n.audience = 'user' AND n.recipient_id = ?))", args: [id], reader: "user:" + id };
}
for (const [name, middleware] of [["admin", validateJwtAdmin], ["client", validateJwt]]) {
  const admin = name === "admin";
  router.get("/" + name, middleware, async (req, res, next) => {
    try {
      const s = scope(admin, req.id);
      const [rows] = await pool.query(
        "SELECT n.id, n.kind, n.title, n.message, n.created_at AS createdAt, (r.notification_id IS NOT NULL) AS isRead FROM workspace_notifications n LEFT JOIN workspace_notification_reads r ON r.notification_id = n.id AND r.reader_key = ? WHERE " + s.clause + " ORDER BY n.id DESC LIMIT 50",
        [s.reader, ...s.args]
      );
      const [counts] = await pool.query(
        "SELECT COUNT(*) AS total FROM workspace_notifications n LEFT JOIN workspace_notification_reads r ON r.notification_id = n.id AND r.reader_key = ? WHERE " + s.clause + " AND r.notification_id IS NULL",
        [s.reader, ...s.args]
      );
      res.json({ ok: true, notifications: rows, unread: Number(counts[0].total) });
    } catch (error) { next(error); }
  });
  router.post("/" + name + "/read", middleware, async (req, res, next) => {
    try {
      const s = scope(admin, req.id);
      await pool.query(
        "INSERT IGNORE INTO workspace_notification_reads (notification_id, reader_key) SELECT n.id, ? FROM workspace_notifications n WHERE " + s.clause,
        [s.reader, ...s.args]
      );
      req.app.get("io")?.emit("workspace:changed");
      res.json({ ok: true });
    } catch (error) { next(error); }
  });
  router.post("/" + name + "/:notificationId/read", middleware, async (req, res, next) => {
    try {
      const notificationId = Number(req.params.notificationId);
      if (!Number.isSafeInteger(notificationId) || notificationId < 1) {
        return res.status(400).json({ ok: false, message: "Notificación inválida." });
      }
      const s = scope(admin, req.id);
      await pool.query(
        "INSERT IGNORE INTO workspace_notification_reads (notification_id, reader_key) SELECT n.id, ? FROM workspace_notifications n WHERE n.id = ? AND " + s.clause,
        [s.reader, notificationId, ...s.args]
      );
      req.app.get("io")?.emit("workspace:changed");
      res.json({ ok: true });
    } catch (error) { next(error); }
  });
}
module.exports = router;
