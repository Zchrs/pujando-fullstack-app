const express = require("express");
const { verifyWebhookSignature, parseBoldEvent } = require("../services/boldPayments");
const { publish } = require("../services/workspaceEvents");

const router = express.Router();

const EVENT_ACTIONS = {
  SALE_APPROVED: "confirm",
  SALE_REJECTED: "reject",
  VOID_APPROVED: "reject",
};

router.post("/", express.raw({ type: "application/json" }), async (req, res, next) => {
  try {
    const secret = process.env.BOLD_WEBHOOK_SECRET || process.env.BOLD_SECRET_KEY;
    if (!secret) {
      return res.status(503).json({ ok: false, message: "Bold no está configurado." });
    }

    const signature = req.headers["x-bold-signature"];
    if (!verifyWebhookSignature(req.body, signature, secret)) {
      console.warn("Bold webhook rejected: invalid signature. Verify the webhook signing key configured for this payment integration.");
      return res.status(401).json({ ok: false, message: "Firma de Bold inválida." });
    }

    let parsed;
    try {
      parsed = parseBoldEvent(req.body);
    } catch {
      return res.status(400).json({ ok: false, message: "Payload JSON inválido." });
    }

    const eventType = String(parsed.type || "").trim().toUpperCase();
    const action = EVENT_ACTIONS[eventType];
    if (!action) {
      return res.status(200).json({ ok: true, ignored: true, type: eventType });
    }

    if (!parsed.orderId) {
      return res.status(200).json({ ok: true, ignored: true, reason: "missing_order_id" });
    }

    if (process.env.PROJECT_DATABASE !== "1") {
      return res.status(503).json({ ok: false, message: "Se requiere la base de datos para procesar pagos." });
    }

    const repository = require("../data/auctionRepository");
    const result = await repository.resolveBoldWebhook(parsed.orderId, action, parsed.paymentId);
    if (!result.found) {
      console.warn("Bold webhook received without a matching reservation", {
        eventType,
        reference: parsed.orderId,
        paymentId: parsed.paymentId,
      });
      return res.status(200).json({ ok: true, ignored: true, reason: "reservation_not_found" });
    }

    if (!result.alreadyResolved) {
      if (result.guestAccount?.created) {
        await repository.notifyGuestCredentials(result.guestAccount, result.auction?.title);
      }
      req.app.get("io")?.emit("bid:placed", { auction: result.auction });
      const notices = [];
      if (result.recipientId) {
        notices.push({
          audience: "user",
          recipientId: result.recipientId,
          kind: "payment",
          title: result.status === "confirmed" ? "Pago aprobado" : "Pago rechazado",
          message: result.auction.title,
        });
      }
      if (result.status === "confirmed") {
        notices.push({
          audience: "admin",
          kind: "payment",
          title: "Pago aprobado por Bold",
          message: result.auction.title,
        });
      }
      if (result.status === "confirmed" && result.auction.status === "closed") {
        notices.push({ audience: "admin", kind: "auction", title: "Subasta finalizada", message: result.auction.title });
        if (result.recipientId) {
          notices.push({ audience: "user", recipientId: result.recipientId, kind: "payment", title: "Subasta finalizada", message: result.auction.title });
        }
      }
      await publish(req, notices);
    }

    return res.status(200).json({
      ok: true,
      status: result.status,
      alreadyResolved: result.alreadyResolved,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
