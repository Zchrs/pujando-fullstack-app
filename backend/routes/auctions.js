const { Router } = require("express");
const { validateJwt, validateJwtAdmin } = require("../middlewares/validate-jwt");
const { publish } = require("../services/workspaceEvents");
const { boldEnabled, createPaymentLink, getPaymentNotifications } = require("../services/boldPayments");
const repository = process.env.PROJECT_DATABASE === "1" ? require("../data/auctionRepository") : null;
const router = Router();
router.get("/payment-provider", (req, res) => res.json({ bold: boldEnabled() }));
const route = fn => async (req, res, next) => {
  try { await fn(req, res); }
  catch (error) {
    if (error.status || error.message.startsWith("Revisa el precio") || error.message.startsWith("Indica un título") || error.message.startsWith("Indica hasta cinco imágenes"))
      return res.status(error.status || 400).json({ ok: false, message: error.message });
    next(error);
  }
};
function databaseRequired(req, res, next) {
  if (!repository) return res.status(503).json({ ok: false, message: "Se requiere la base de datos para operar pujas." });
  next();
}
router.get("/", route(async (req, res) => {
  let list = repository ? await repository.list() : [];
  if (req.query.category) list = list.filter(a => a.category.toLowerCase() === String(req.query.category).toLowerCase());
  if (req.query.q) {
    const term = String(req.query.q).toLowerCase();
    list = list.filter(a => [a.title, a.category, a.description].some(v => String(v || "").toLowerCase().includes(term)));
  }
  res.json({ ok: true, auctions: list });
}));
router.get("/activity/recent", route(async (req, res) => {
  res.json({ ok: true, ...(repository ? await repository.recentSales() : { totalSoldBids: 0, activities: [] }) });
}));
router.get("/me/activity", validateJwt, databaseRequired, route(async (req, res) => {
  res.json({ ok: true, activity: await repository.userActivity(req.id) });
}));
router.get("/admin/reviews", validateJwtAdmin, databaseRequired, route(async (req, res) => {
  res.json({ ok: true, reviews: await repository.reviews() });
}));
router.get("/admin/payments", validateJwtAdmin, databaseRequired, route(async (req, res) => {
  const page = Number(req.query.page ?? 1);
  if (!Number.isSafeInteger(page) || page < 1) return res.status(400).json({ ok: false, message: "Página inválida." });
  res.json({ ok: true, ...await repository.allPayments(page) });
}));
router.post("/admin/payments/bold/reconcile", validateJwtAdmin, databaseRequired, route(async (req, res) => {
  const paymentIds = Array.isArray(req.body.paymentIds) ? req.body.paymentIds.map(value => String(value || "").trim()) : [];
  if (paymentIds.length < 1 || paymentIds.length > 10 || paymentIds.some(id => !/^[A-Za-z0-9_-]{5,100}$/.test(id))) {
    return res.status(400).json({ ok: false, message: "Ingresa de 1 a 10 IDs de transacción Bold válidos." });
  }
  const verifiedPayments = [];
  for (const paymentId of paymentIds) {
    let notifications;
    try {
      notifications = await getPaymentNotifications(paymentId);
    } catch (error) {
      const status = error.status || (error.response?.status === 403 ? 503 : 502);
      const message = error.response?.status === 403
        ? "Bold rechazó la consulta. Configura BOLD_DATAPHONE_IDENTITY_KEY con la llave de identidad API Datáfono habilitada."
        : error.message || "No se pudo consultar esta transacción en Bold.";
      return res.status(status).json({ ok: false, message });
    }
    const matching = notifications
      .filter(event => String(event?.data?.payment_id || event?.subject || "") === paymentId)
      .sort((a, b) => Number(b.time || 0) - Number(a.time || 0));
    const event = matching[0];
    if (!event || event.type !== "SALE_APPROVED") {
      return res.status(409).json({ ok: false, message: `Bold no reporta aprobada la transacción ${paymentId}.` });
    }
    const amount = Number(event.data?.amount?.total);
    const currency = String(event.data?.amount?.currency || "").toUpperCase();
    const payerEmail = String(event.data?.payer_email || "").trim().toLowerCase();
    if (!Number.isSafeInteger(Math.round(amount)) || amount < 1 || currency !== "COP" || !payerEmail) {
      return res.status(409).json({ ok: false, message: `Bold no devolvió monto, moneda o correo verificables para ${paymentId}.` });
    }
    verifiedPayments.push({
      paymentId,
      amount: Math.round(amount),
      currency,
      payerEmail,
      createdAt: event.data?.created_at || null,
    });
  }

  const result = await repository.reconcileBoldPayments(verifiedPayments);
  const io = req.app.get("io");
  if (result.auction) io?.emit("bid:placed", { auction: result.auction });
  const notices = [];
  for (const payment of result.payments || []) {
    if (payment.guestAccount?.created) {
      await repository.notifyGuestCredentials(payment.guestAccount, payment.auction?.title);
    }
    if (!payment.alreadyApproved) {
      notices.push({ audience: "admin", kind: "payment", title: "Pago aprobado por Bold", message: payment.auction?.title || "Subasta" });
      if (payment.recipientId) notices.push({ audience: "user", recipientId: payment.recipientId, kind: "payment", title: "Pago aprobado", message: payment.auction?.title || "Subasta" });
    }
  }
  if (result.auction?.status === "closed") notices.push({ audience: "admin", kind: "auction", title: "Subasta finalizada", message: result.auction.title });
  await publish(req, notices);
  res.json({ ok: true, auction: result.auction, payments: (result.payments || []).map(({ paymentId, reservationId, status, alreadyApproved }) => ({ paymentId, reservationId, status, alreadyApproved })) });
}));
router.get("/admin/payments/:status", validateJwtAdmin, databaseRequired, route(async (req, res) => {
  const statuses = { pending: ["pending", "review"], approved: "confirmed", rejected: ["rejected", "cancelled"], cancelled: ["rejected", "cancelled"], expired: "expired" };
  const status = Object.prototype.hasOwnProperty.call(statuses, req.params.status) ? statuses[req.params.status] : null;
  if (!status) return res.status(400).json({ ok: false, message: "Estado inválido." });
  res.json({ ok: true, payments: await repository.paymentHistory(status) });
}));
router.get("/admin/overview", validateJwtAdmin, databaseRequired, route(async (req, res) => {
  res.json({ ok: true, overview: await repository.adminOverview() });
}));
router.get("/admin/closed", validateJwtAdmin, databaseRequired, route(async (req, res) => {
  res.json({ ok: true, auctions: await repository.closed() });
}));
router.get("/admin/revenue", validateJwtAdmin, databaseRequired, route(async (req, res) => {
  res.json({ ok: true, revenue: await repository.revenueSummary() });
}));
router.get("/admin/review", validateJwtAdmin, databaseRequired, route(async (req, res) => {
  res.json({ ok: true, auctions: await repository.reviewAuctions() });
}));
router.post("/:id/admin/finalize", validateJwtAdmin, databaseRequired, route(async (req, res) => {
  const { auction } = await repository.finalizeAuction(req.params.id);
  req.app.get("io")?.emit("auction:updated", { auction });
  await publish(req, [
    { audience: "clients", kind: "auction", title: "Subasta finalizada", message: auction.title },
    { audience: "admin", kind: "auction", title: "Subasta finalizada", message: auction.title },
  ]);
  res.json({ ok: true, auction });
}));
router.post("/", validateJwtAdmin, databaseRequired, route(async (req, res) => {
  const auction = await repository.create(req.body);
  req.app.get("io")?.emit("auction:created", { auction });
  await publish(req, [
    { audience: "clients", kind: "auction", title: "Nueva subasta", message: auction.title },
    { audience: "admin", kind: "auction", title: "Subasta publicada", message: auction.title }
  ]);
  res.status(201).json({ ok: true, auction });
}));
router.put("/:id", validateJwtAdmin, databaseRequired, route(async (req, res) => {
  const { auction } = await repository.update(req.params.id, req.body);
  req.app.get("io")?.emit("auction:updated", { auction });
  await publish(req);
  res.json({ ok: true, auction });
}));
async function boldSession(req, res, userId) {
  if (!boldEnabled()) return res.status(503).json({ message: "Bold no está configurado." });
  const reservation = await repository.boldCheckout(req.params.reservationId, userId);
  if (Number(reservation.cost) < 1000) return res.status(400).json({ message: "El monto mínimo de Bold es COP 1.000." });
  try {
    let checkout;
    if (String(reservation.payment_reference || "").startsWith("LNK_")) {
      const paymentLink = reservation.payment_reference;
      checkout = {
        orderId: reservation.id,
        paymentLink,
        amount: Number(reservation.cost),
        currency: "COP",
        url: `https://checkout.bold.co/${encodeURIComponent(paymentLink)}`,
      };
    } else {
      checkout = await createPaymentLink(reservation);
      const paymentLink = checkout.paymentLink || checkout.url.split("/").pop();
      if (paymentLink) {
        await repository.saveBoldPaymentLink(reservation.id, paymentLink);
        checkout.paymentLink = paymentLink;
      }
    }
    res.json({ checkout });
  } catch (error) {
    const msg = error.response?.data?.errors?.[0]?.message || error.message || "No se pudo crear el link de pago en Bold.";
    res.status(error.status || error.response?.status || 502).json({ ok: false, message: msg });
  }
}
router.get("/reservations/:reservationId/bold", validateJwt, databaseRequired, route((req, res) => boldSession(req, res, req.id)));
router.get("/guest/reservations/:reservationId/bold", databaseRequired, route((req, res) => boldSession(req, res, null)));
async function reservationStatus(req, res, userId) {
  const result = await repository.reservationStatus(req.params.reservationId, userId);
  let boldPaymentStatus = null;

  // An ACTIVE payment link only means the checkout is available. Bold's
  // PENDING/PROCESSING states mean the buyer has actually started payment.
  if (result.status === "pending" && boldEnabled()) {
    try {
      const reservation = await repository.boldCheckout(req.params.reservationId, userId);
      const paymentLink = String(reservation.payment_reference || "");
      if (paymentLink.startsWith("LNK_")) {
        const payment = await getPaymentLink(paymentLink);
        boldPaymentStatus = String(payment?.status || payment?.payment_status || "")
          .trim()
          .toUpperCase() || null;
        if (userId !== null && ["PENDING", "PROCESSING"].includes(boldPaymentStatus)) {
          await repository.extendPendingBoldReservation(req.params.reservationId);
        }
      }
    } catch {
      // Keep reservation polling available if Bold's status API is temporarily
      // unavailable; the webhook and the regular payment sync remain active.
    }
  }

  res.json({ ok: true, ...result, boldPaymentStatus });
}
router.get("/reservations/:reservationId/status", validateJwt, databaseRequired, route((req, res) =>
  reservationStatus(req, res, req.id)
));
router.get("/guest/reservations/:reservationId/status", databaseRequired, route((req, res) =>
  reservationStatus(req, res, null)
));
router.post("/reservations/:reservationId/user/:action", validateJwt, databaseRequired, route(async (req, res) => {
  if (!["submit", "cancel"].includes(req.params.action)) return res.status(400).json({ ok: false });
  const { recipientId, ...result } = await repository.changeReservation(req.params.reservationId, req.id, req.params.action, req.body.reference);
  req.app.get("io")?.emit("bid:placed", { auction: result.auction });
  await publish(req, req.params.action === "submit" ? [
    { audience: "admin", kind: "payment", title: "Pago por revisar", message: result.auction.title },
    { audience: "user", recipientId: req.id, kind: "payment", title: "Pago enviado a revisión", message: result.auction.title }
  ] : []);
  res.json({ ok: true, ...result });
}));
router.post("/:id/guest/reservations", databaseRequired, route(async (req, res) => {
  const input = req.body.guest || {};
  const guest = Object.fromEntries(["name", "lastname", "phone", "email"].map(key => [key, String(input[key] || "").trim()]));
  if (!guest.name || !guest.lastname || guest.name.length > 150 || guest.lastname.length > 150 ||
      !/^[+\d\s().-]{7,25}$/.test(guest.phone) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guest.email) || guest.email.length > 254)
    return res.status(400).json({ ok: false, message: "Revisa el nombre, apellido, teléfono y correo." });
  const result = await repository.reserve(req.params.id, null, req.body.quantity ?? 1, req.body.expectedTotal, guest);
  req.app.get("io")?.emit("bid:placed", { auction: result.auction });
  await publish(req);
  res.status(201).json({ ok: true, ...result });
}));
router.post("/guest/reservations/:reservationId/:action", databaseRequired, route(async (req, res) => {
  if (!["submit", "cancel"].includes(req.params.action)) return res.status(400).json({ ok: false });
  const { recipientId, ...result } = await repository.changeReservation(req.params.reservationId, null, req.params.action, req.body.reference);
  req.app.get("io")?.emit("bid:placed", { auction: result.auction });
  await publish(req, req.params.action === "submit" ? [
    { audience: "admin", kind: "payment", title: "Pago de invitado por revisar", message: result.auction.title }
  ] : []);
  res.json({ ok: true, ...result });
}));
router.post("/reservations/:reservationId/admin/:action", validateJwtAdmin, databaseRequired, route(async (req, res) => {
  if (!["confirm", "reject"].includes(req.params.action)) return res.status(400).json({ ok: false });
  const { recipientId, guestAccount, ...result } = await repository.changeReservation(req.params.reservationId, req.id, req.params.action);
  if (guestAccount?.created) {
    await repository.notifyGuestCredentials(guestAccount, result.auction?.title);
  }
  req.app.get("io")?.emit("bid:placed", { auction: result.auction });
  const notices = recipientId ? [{
    audience: "user", recipientId, kind: "payment",
    title: req.params.action === "confirm" ? "Pago aprobado" : "Pago rechazado", message: result.auction.title
  }] : [];
  if (req.params.action === "confirm" && result.auction.status === "closed") {
    notices.push({ audience: "admin", kind: "auction", title: "Subasta finalizada", message: result.auction.title });
    if (recipientId) notices.push({ audience: "user", recipientId, kind: "payment", title: "Subasta finalizada", message: result.auction.title });
  }
  await publish(req, notices);
  res.json({ ok: true, ...result });
}));
router.get("/:id", route(async (req, res) => {
  const auction = repository ? await repository.get(req.params.id) :
    auctions.find(a => String(a.id) === req.params.id);
  if (!auction) return res.status(404).json({ ok: false, message: "Subasta no encontrada" });
  res.json({ ok: true, auction: repository ? auction : publicAuction(auction, auction.reservedBids || 0) });
}));
router.post("/:id/reservations", validateJwt, databaseRequired, route(async (req, res) => {
  const result = await repository.reserve(req.params.id, req.id, req.body.quantity ?? 1, req.body.expectedTotal);
  req.app.get("io")?.emit("bid:placed", { auction: result.auction });
  await publish(req);
  res.status(201).json({ ok: true, ...result });
}));
router.get("/:id/quote", databaseRequired, route(async (req, res) => {
  const auction = await repository.get(req.params.id);
  if (!auction) return res.status(404).json({ ok: false, message: "Subasta no encontrada." });
  const quantity = Number(req.query.quantity ?? 1);
  const quote = await repository.quote(req.params.id, quantity);
  if (!quote) return res.status(400).json({ ok: false, message: "La cantidad solicitada no está disponible." });
  res.json({ ok: true, quote });
}));
module.exports = router;
