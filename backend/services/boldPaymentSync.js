const repository = require("../data/auctionRepository");
const { getPaymentLink } = require("./boldPayments");
const { publishToWorkspace } = require("./workspaceEvents");

async function syncPendingBoldPayments(io) {
  if (!process.env.BOLD_IDENTITY_KEY) return;
  const pending = await repository.pendingBoldPayments();
  for (const reservation of pending) {
    try {
      const link = await getPaymentLink(reservation.paymentLink);
      const status = String(link?.status || link?.payment_status || "").toUpperCase();
      if (["PENDING", "PROCESSING"].includes(status) && reservation.userId && !String(reservation.userId).startsWith("guest:")) {
        await repository.extendPendingBoldReservation(reservation.id);
      }
      if (status !== "PAID" && status !== "APPROVED") continue;
      const paidTotal = Number(link?.total ?? link?.amount?.total);
      if (Number.isFinite(paidTotal) && Math.round(paidTotal) !== Math.round(Number(reservation.cost))) {
        console.error("Bold link pagado con monto distinto a la reserva", reservation.id);
        continue;
      }

      const result = await repository.resolveBoldWebhook(
        reservation.id,
        "confirm",
        link?.transaction_id || link?.payment_id || reservation.paymentLink
      );
      if (!result.found || result.alreadyResolved || result.status !== "confirmed") continue;
      if (result.guestAccount?.created) {
        await repository.notifyGuestCredentials(result.guestAccount, result.auction?.title);
      }
      io?.emit("bid:placed", { auction: result.auction });
      const notices = [{
        audience: "admin",
        kind: "payment",
        title: "Pago aprobado por Bold",
        message: result.auction.title,
      }];
      if (result.recipientId) {
        notices.push({
          audience: "user",
          recipientId: result.recipientId,
          kind: "payment",
          title: "Pago aprobado",
          message: result.auction.title,
        });
      }
      if (result.auction.status === "closed") {
        notices.push({ audience: "admin", kind: "auction", title: "Subasta finalizada", message: result.auction.title });
        if (result.recipientId) {
          notices.push({ audience: "user", recipientId: result.recipientId, kind: "payment", title: "Subasta finalizada", message: result.auction.title });
        }
      }
      await publishToWorkspace(io, notices);
    } catch (error) {
      console.error("No se pudo consultar en Bold el link de la reserva", reservation.id, error.response?.status || error.message);
    }
  }
}

function startBoldPaymentSync(io) {
  let running = false;
  const run = async () => {
    if (running) return;
    running = true;
    try {
      await syncPendingBoldPayments(io);
    } catch (error) {
      console.error("No se pudieron sincronizar pagos pendientes de Bold:", error.message);
    } finally {
      running = false;
    }
  };
  const initial = setTimeout(run, 15000);
  const interval = setInterval(run, 60000);
  initial.unref();
  interval.unref();
  return { initial, interval };
}

module.exports = { startBoldPaymentSync, syncPendingBoldPayments };
