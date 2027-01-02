const { pool } = require("../database/config");
const { formatCOP } = require("./auctionsStore");
const { withPlan, publicAuction, newAuction, bidCost, highestFromTotal } = require("./bidPlan");
const { freePositions, quotePositions, occupiedPositions, releaseInactive } = require("./bidSlots");
const { randomUUID, randomBytes } = require("crypto");
const bcrypt = require("bcrypt");
const { sendMail } = require("../services/mail.service");

const decode = row => typeof row.payload === "string" ? JSON.parse(row.payload) : row.payload;
const paymentRow = row => ({ ...row, guestDetails: row.guestDetails ? JSON.parse(row.guestDetails) : null });
function fail(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  throw error;
}
async function highestBids(connection, auctions, id) {
  const plans = new Map(auctions.map(a => [Number(a.id), withPlan(a).plan]));
  const where = "status = 'confirmed'" + (id == null ? "" : " AND auction_id = ?");
  const args = id == null ? [] : [id];
  const [totals] = await connection.query(
    "SELECT auction_id, MAX(highest_bid) AS highest FROM auction_bid_reservations WHERE " + where + " GROUP BY auction_id", args
  );
  const highest = new Map(totals.map(row => [Number(row.auction_id), Number(row.highest) || 0]));
  const [legacy] = await connection.query(
    "SELECT auction_id, quantity, cost FROM auction_bid_reservations WHERE " + where + " AND highest_bid IS NULL", args
  );
  for (const row of legacy) {
    const key = Number(row.auction_id), plan = plans.get(key);
    const value = row.quantity === 1 ? Number(row.cost) : plan && highestFromTotal(plan, row.quantity, row.cost);
    if (value != null) highest.set(key, Math.max(highest.get(key) || 0, value));
  }
  return highest;
}
async function list() {
  const [rows] = await pool.query("SELECT payload, id FROM auctions ORDER BY id DESC");
  const [counts] = await pool.query(
    "SELECT auction_id, SUM(quantity) AS n FROM auction_bid_reservations WHERE status IN ('pending','review') AND expires_at > NOW() GROUP BY auction_id"
  );
  const reserved = new Map(counts.map(r => [Number(r.auction_id), Number(r.n)]));
  const auctions = rows.map(row => ({ ...decode(row), id: Number(row.id) }));
  const highest = await highestBids(pool, auctions);
  const [slots] = await pool.query(
    "SELECT s.auction_id, s.slot_index FROM auction_bid_slots s JOIN auction_bid_reservations r ON r.id = s.reservation_id WHERE r.status = 'confirmed' OR (r.status IN ('pending','review') AND r.expires_at > NOW())"
  );
  const occupied = new Map();
  for (const slot of slots) {
    const id = Number(slot.auction_id);
    if (!occupied.has(id)) occupied.set(id, []);
    occupied.get(id).push(Number(slot.slot_index));
  }
  return auctions.map(a => slotView(a, reserved.get(a.id) || 0, highest.get(a.id), occupied.get(a.id) || []));
}
function slotView(auction, reserved, highest, occupied) {
  const view = publicAuction(auction, reserved);
  const next = freePositions(view.plan.totalBids, occupied, 1);
  return { ...view, highestBid: highest || null, nextBidCost: next ? bidCost(view.plan, next[0]) : null };
}
async function get(id) {
  const [rows] = await pool.execute("SELECT payload, id FROM auctions WHERE id = ?", [id]);
  if (!rows.length) return null;
  const [counts] = await pool.execute(
    "SELECT COALESCE(SUM(quantity), 0) AS n FROM auction_bid_reservations WHERE auction_id = ? AND status IN ('pending','review') AND expires_at > NOW()", [id]
  );
  const auction = { ...decode(rows[0]), id: Number(rows[0].id) };
  const highest = await highestBids(pool, [auction], id);
  return slotView(auction, Number(counts[0].n), highest.get(auction.id), await occupiedPositions(pool, id));
}
async function quote(id, quantity) {
  const [rows] = await pool.execute("SELECT payload FROM auctions WHERE id = ?", [id]);
  if (!rows.length) return null;
  const auction = withPlan(decode(rows[0]));
  if (auction.status !== "open") return null;
  const positions = freePositions(auction.plan.totalBids, await occupiedPositions(pool, id), quantity);
  return quotePositions(auction.plan, positions);
}
async function create(input) {
  const auction = newAuction(input);
  const [result] = await pool.execute(
    "INSERT INTO auctions (title, category, payload, numeric_price) VALUES (?, ?, ?, ?)",
    [auction.title, auction.category, JSON.stringify(auction), auction.numericPrice]
  );
  auction.id = result.insertId;
  await pool.execute("UPDATE auctions SET payload = ? WHERE id = ?", [JSON.stringify(auction), auction.id]);
  return publicAuction(auction);
}
async function transaction(id, operation) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute("SELECT payload FROM auctions WHERE id = ? FOR UPDATE", [id]);
    if (!rows.length) fail("Subasta no encontrada.", 404);
    const auction = withPlan(decode(rows[0]));
    auction.id = Number(id);
    await connection.execute(
      "UPDATE auction_bid_reservations SET status = 'expired' WHERE auction_id = ? AND status IN ('pending','review') AND expires_at <= NOW()", [id]
    );
    await releaseInactive(connection, id);
    const result = await operation(connection, auction);
    await releaseInactive(connection, id);
    const [counts] = await connection.execute(
      "SELECT COALESCE(SUM(quantity), 0) AS n FROM auction_bid_reservations WHERE auction_id = ? AND status IN ('pending','review') AND expires_at > NOW()", [id]
    );
    const highest = await highestBids(connection, [auction], id);
    const view = slotView(auction, Number(counts[0].n), highest.get(Number(id)), await occupiedPositions(connection, id));
    await connection.commit();
    return { ...result, auction: view };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally { connection.release(); }
}
async function update(id, input) {
  return transaction(id, async (connection, auction) => {
    const [rows] = await connection.execute("SELECT COUNT(*) AS n FROM auction_bid_reservations WHERE auction_id = ? AND status IN ('pending','review','confirmed')", [id]);
    const locked = Number(rows[0].n) > 0 || (auction.soldBids || 0) > 0;
    const keys = ["articlePrice", "minCost", "maxCost", "minPercent", "maxPercent"];
    const changedTerms = keys.some(key => input[key] != null && Number(auction.plan[key]) !== Number(input[key]));
    if (locked && changedTerms)
      fail("No se pueden cambiar las condiciones económicas de una subasta con pujas o reservas activas.", 409);

    const effectiveInput = locked
      ? { ...input, ...Object.fromEntries(keys.map(k => [k, auction.plan[k]])) }
      : input;
    const edited = newAuction(effectiveInput);
    const nextImages = edited.images.length ? edited.images : (auction.images || []);
    const nextImage = edited.image || auction.image;
    Object.assign(auction, {
      title: edited.title,
      name: edited.title,
      category: edited.category,
      description: edited.description,
      image: nextImage,
      images: nextImages,
    });
    if (!locked) {
      Object.assign(auction, {
        plan: edited.plan,
        initialPrice: edited.initialPrice,
        numericPrice: edited.numericPrice,
        price: edited.price,
        currentPrice: edited.currentPrice,
      });
    }
    await connection.execute("UPDATE auctions SET title = ?, category = ?, payload = ?, numeric_price = ? WHERE id = ?",
      [auction.title, auction.category, JSON.stringify(auction), auction.numericPrice, id]);
    return {};
  });
}
async function reserve(id, userId, quantity = 1, expectedTotal, guest = null) {
  return transaction(id, async (connection, auction) => {
    if (auction.status !== "open") fail("No hay pujas disponibles.", 409);
    const positions = freePositions(auction.plan.totalBids, await occupiedPositions(connection, id), quantity);
    const quote = quotePositions(auction.plan, positions);
    if (!quote) fail("La cantidad solicitada no está disponible.", 409);
    if (expectedTotal != null && expectedTotal !== quote.total) fail("El precio cambió. Revisa el nuevo total antes de reservar.", 409);
    const reservation = { id: randomUUID(), cost: quote.total, quantity, costs: quote.costs, status: "pending" };
    await connection.execute(
      "INSERT INTO auction_bid_reservations (id, auction_id, user_id, cost, quantity, guest_details, highest_bid, status, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', DATE_ADD(NOW(), INTERVAL ? MINUTE))",
      [reservation.id, id, guest ? "guest:" + randomUUID() : userId, reservation.cost, quantity,
        guest ? JSON.stringify(guest) : null, quote.costs[quantity - 1], 120]
    );
    await connection.query("INSERT INTO auction_bid_slots (auction_id, slot_index, reservation_id, unit_cost) VALUES ?",
      [positions.map((position, i) => [id, position, reservation.id, quote.costs[i]])]);
    const [expiry] = await connection.execute("SELECT expires_at FROM auction_bid_reservations WHERE id = ?", [reservation.id]);
    reservation.expiresAt = expiry[0].expires_at;
    return { reservation };
  });
}
async function computeAuctionWinner(connection, auctionId) {
  const [rows] = await connection.execute(
    "SELECT user_id, quantity, cost, highest_bid, guest_details, COALESCE(resolved_at, created_at) AS paid_at FROM auction_bid_reservations WHERE auction_id = ? AND status = 'confirmed' ORDER BY paid_at ASC, id ASC",
    [auctionId]
  );
  if (!rows.length) return null;
  const totals = new Map();
  for (const row of rows) {
    const guest = row.guest_details ? (typeof row.guest_details === "string" ? JSON.parse(row.guest_details) : row.guest_details) : null;
    const email = guest?.email ? String(guest.email).trim().toLowerCase() : null;
    const key = guest ? `guest:${email || row.user_id}` : `user:${row.user_id}`;
    const current = totals.get(key) || {
      key,
      userId: guest ? null : row.user_id,
      guest,
      totalBids: 0,
      totalSpent: 0,
      highestBidPrice: 0,
      lastPaidAt: row.paid_at,
    };
    current.totalBids += Number(row.quantity || 0);
    current.totalSpent += Number(row.cost || 0);
    current.highestBidPrice = Math.max(current.highestBidPrice, Number(row.highest_bid || 0));
    current.lastPaidAt = row.paid_at;
    totals.set(key, current);
  }
  let best = null;
  for (const entry of totals.values()) {
    if (!best || entry.totalBids > best.totalBids ||
        (entry.totalBids === best.totalBids && entry.totalSpent > best.totalSpent) ||
        (entry.totalBids === best.totalBids && entry.totalSpent === best.totalSpent && entry.highestBidPrice > best.highestBidPrice)) {
      best = entry;
    }
  }
  return best;
}

async function applyConfirmedPurchase(connection, auction, entry) {
  if ((auction.soldBids || 0) + entry.quantity > auction.plan.totalBids) return false;
  auction.soldBids = (auction.soldBids || 0) + entry.quantity;
  auction.bids = (auction.bids || 0) + entry.quantity;
  auction.numericPrice += Number(entry.cost);
  auction.price = auction.currentPrice = formatCOP(auction.numericPrice);
  if (auction.soldBids === auction.plan.totalBids) auction.status = "review";
  return true;
}

async function refreshAuctionWinner(connection, auction) {
  const winner = await computeAuctionWinner(connection, auction.id);
  if (winner) {
    auction.winnerKey = winner.key;
    auction.winnerId = winner.userId || winner.key;
    auction.winnerBids = winner.totalBids;
    auction.lastBidderId = winner.userId || winner.key;
  }
}
async function ensureGuestAccount(connection, entry) {
  if (!entry?.guest_details) return null;
  let guest;
  try {
    guest = typeof entry.guest_details === "string" ? JSON.parse(entry.guest_details) : entry.guest_details;
  } catch {
    return null;
  }
  const email = String(guest?.email || "").trim().toLowerCase();
  if (!email) return null;

  const [existing] = await connection.execute("SELECT id FROM users WHERE LOWER(email) = ?", [email]);
  if (existing.length) {
    const existingId = existing[0].id;
    await connection.execute("UPDATE auction_bid_reservations SET user_id = ? WHERE id = ?", [existingId, entry.id]);
    return { userId: existingId, created: false, email, name: guest.name || "", lastname: guest.lastname || "" };
  }

  const userId = randomUUID();
  const plainPassword = randomBytes(8).toString("base64url").slice(0, 10);
  const hashedPassword = await bcrypt.hash(plainPassword, 10);
  await connection.execute(
    "INSERT INTO users (id, name, lastname, phone, email, role, password, isVerified) VALUES (?, ?, ?, ?, ?, 'user', ?, TRUE)",
    [userId, String(guest.name || "").trim(), String(guest.lastname || "").trim(), String(guest.phone || "").trim(), email, hashedPassword]
  );
  await connection.execute("UPDATE auction_bid_reservations SET user_id = ? WHERE id = ?", [userId, entry.id]);
  return { userId, created: true, email, name: guest.name || "", lastname: guest.lastname || "", password: plainPassword };
}

function escapeEmailHtml(value) {
  return String(value ?? "").replace(/[&<>\"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

async function notifyGuestCredentials(guestAccount, auctionTitle) {
  if (!guestAccount?.created || !guestAccount.email || !guestAccount.password) return;
  const frontBase = (process.env.VITE_APP_FRONT_URL || "http://localhost:5173/").replace(/\/+$/, "");
  const loginUrl = `${frontBase}/#/auth/client/login`;
  const name = escapeEmailHtml(guestAccount.name || "cliente");
  const title = escapeEmailHtml(auctionTitle || "tu subasta");
  const email = escapeEmailHtml(guestAccount.email);
  const password = escapeEmailHtml(guestAccount.password);
  const safeLoginUrl = escapeEmailHtml(loginUrl);
  try {
    await sendMail({
      to: guestAccount.email,
      subject: "Tu acceso al panel de cliente - Pujando",
      text: `¡Bienvenido a Pujando, ${guestAccount.name || "cliente"}!\n\nTu compra de pujas para ${auctionTitle || "tu subasta"} fue confirmada. Creamos tu cuenta para que consultes tus pujas desde el panel de cliente.\n\nCorreo: ${guestAccount.email}\nContraseña temporal: ${guestAccount.password}\n\nInicia sesión: ${loginUrl}\n\nPor seguridad, cambia la contraseña desde Mi perfil al ingresar.`,
      html: `
<!doctype html>
<html lang="es">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#0D0F12;font-family:Arial,Helvetica,sans-serif;color:#EDEDEF;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#0D0F12;padding:32px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background-color:#181B20;border:1px solid #2A2E37;border-top:4px solid #FFC107;border-radius:16px;overflow:hidden;">
        <tr><td align="center" style="padding:30px 28px 18px;">
          <div style="font-size:26px;line-height:1.2;font-weight:800;letter-spacing:-1px;color:#FFFFFF;">Puja<span style="color:#FFC107;">ndo</span></div>
          <div style="margin-top:7px;font-size:11px;line-height:1.4;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:#9CA3AF;">Cuenta de cliente</div>
        </td></tr>
        <tr><td align="center" style="padding:12px 28px 8px;">
          <div style="width:48px;height:48px;line-height:48px;border-radius:50%;background-color:#FFC107;color:#111317;font-size:25px;font-weight:800;text-align:center;">✓</div>
          <h1 style="margin:18px 0 10px;font-size:25px;line-height:1.25;color:#FFFFFF;">¡Bienvenido, ${name}!</h1>
          <p style="margin:0;font-size:15px;line-height:1.65;color:#C7C7CF;">Tu compra de pujas para <strong style="color:#FFFFFF;">${title}</strong> fue confirmada.</p>
        </td></tr>
        <tr><td style="padding:22px 28px 4px;">
          <p style="margin:0 0 14px;font-size:14px;line-height:1.65;color:#C7C7CF;">Creamos tu cuenta para que puedas ingresar al panel, consultar tus pujas y compartir tu testimonio si resultas ganador.</p>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#121418;border:1px solid #2E333D;border-radius:12px;">
            <tr><td style="padding:16px 18px 8px;font-size:12px;line-height:1.4;font-weight:700;color:#9CA3AF;">CORREO</td></tr>
            <tr><td style="padding:0 18px 14px;font-size:14px;line-height:1.5;color:#FFFFFF;word-break:break-word;">${email}</td></tr>
            <tr><td style="padding:12px 18px 8px;border-top:1px solid #2A2E37;font-size:12px;line-height:1.4;font-weight:700;color:#9CA3AF;">CONTRASEÑA TEMPORAL</td></tr>
            <tr><td style="padding:0 18px 17px;font-size:16px;line-height:1.5;font-weight:700;letter-spacing:0.4px;color:#FFC107;word-break:break-all;">${password}</td></tr>
          </table>
        </td></tr>
        <tr><td align="center" style="padding:22px 28px 10px;">
          <a href="${safeLoginUrl}" style="display:inline-block;padding:14px 28px;border-radius:10px;background-color:#FFC107;color:#111317;font-size:15px;line-height:1.2;font-weight:800;text-decoration:none;">Ingresar a mi cuenta</a>
        </td></tr>
        <tr><td style="padding:12px 28px 24px;text-align:center;">
          <p style="margin:0;font-size:13px;line-height:1.65;color:#9CA3AF;">Por seguridad, cambia tu contraseña desde <strong style="color:#EDEDEF;">Mi perfil</strong> cuando ingreses.</p>
        </td></tr>
        <tr><td style="padding:18px 28px;border-top:1px solid #2A2E37;text-align:center;">
          <p style="margin:0;font-size:12px;line-height:1.5;color:#71717A;">Pujando.co · Subastas en vivo</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    });
  } catch (error) {
    console.error("No se pudo enviar el correo con la contraseña al invitado:", error.message);
  }
}

async function boldCheckout(id, userId) {
  const [rows] = await pool.execute(
    "SELECT id, cost, user_id, guest_details, payment_reference FROM auction_bid_reservations WHERE id = ? AND status = 'pending' AND expires_at > NOW()", [id]);
  const row = rows[0];
  if (!row || (userId === null ? !row.guest_details : String(row.user_id) !== String(userId))) fail("Reserva no disponible.", 404);
  return row;
}
async function saveBoldPaymentLink(id, paymentLink) {
  await pool.execute(
    "UPDATE auction_bid_reservations SET payment_reference = ? WHERE id = ? AND status = 'pending' AND expires_at > NOW()",
    [String(paymentLink).slice(0, 150), id]
  );
}
async function pendingBoldPayments() {
  const [rows] = await pool.query(
    "SELECT id, user_id AS userId, cost, payment_reference AS paymentLink FROM auction_bid_reservations WHERE status = 'pending' AND LEFT(payment_reference, 4) = 'LNK_' ORDER BY created_at LIMIT 100"
  );
  return rows;
}
async function extendPendingBoldReservation(id) {
  await pool.execute(
    "UPDATE auction_bid_reservations SET expires_at = DATE_ADD(NOW(), INTERVAL 120 MINUTE) WHERE id = ? AND status = 'pending' AND user_id IS NOT NULL AND user_id NOT LIKE 'guest:%'",
    [id]
  );
}
async function reservationStatus(id, userId) {
  const [rows] = await pool.execute(
    "SELECT id, auction_id, user_id, guest_details, status, expires_at FROM auction_bid_reservations WHERE id = ?", [id]);
  const row = rows[0];
  if (!row || (userId === null ? !row.guest_details : String(row.user_id) !== String(userId))) fail("Reserva no encontrada.", 404);
  const auction = row.status === "confirmed" ? await get(row.auction_id) : null;
  return { status: row.status, expiresAt: row.expires_at, auction };
}
async function changeReservation(reservationId, userId, action, reference) {
  const [rows] = await pool.execute("SELECT auction_id FROM auction_bid_reservations WHERE id = ?", [reservationId]);
  if (!rows.length) fail("Reserva no encontrada.", 404);
  return transaction(rows[0].auction_id, async (connection, auction) => {
    const [entries] = await connection.execute("SELECT * FROM auction_bid_reservations WHERE id = ? FOR UPDATE", [reservationId]);
    const entry = entries[0];
    if (action === "submit" || action === "cancel") {
      if (userId === null ? !entry.guest_details : String(entry.user_id) !== String(userId)) fail("Reserva no encontrada.", 404);
      if (entry.status !== "pending") fail("La reserva ya no está disponible.", 409);
      if (action === "submit") {
        const ref = String(reference || "").trim();
        if (!ref || ref.length > 150) fail("Ingresa una referencia de pago válida.");
        await connection.execute(
          "UPDATE auction_bid_reservations SET status = 'review', payment_reference = ? WHERE id = ?",
          [ref, reservationId]
        );
      } else await connection.execute("UPDATE auction_bid_reservations SET status = 'cancelled' WHERE id = ?", [reservationId]);
    } else {
      if (entry.status !== "review") fail("El pago ya fue resuelto o venció.", 409);
      let guestAccount = null;
      if (action === "confirm") {
        const applied = await applyConfirmedPurchase(connection, auction, entry);
        if (!applied) fail("La subasta ya cerró.", 409);
        guestAccount = await ensureGuestAccount(connection, entry);
      }
      await connection.execute("UPDATE auction_bid_reservations SET status = ?, resolved_at = NOW() WHERE id = ?",
        [action === "confirm" ? "confirmed" : "rejected", reservationId]);
      if (action === "confirm") {
        await refreshAuctionWinner(connection, auction);
        await connection.execute("UPDATE auctions SET payload = ?, numeric_price = ? WHERE id = ?",
          [JSON.stringify(auction), auction.numericPrice, auction.id]);
        await connection.execute("INSERT INTO auction_bids (auction_id, amount) VALUES (?, ?)", [auction.id, auction.numericPrice]);
      }
      return { recipientId: guestAccount?.userId || (entry.guest_details ? null : entry.user_id), guestAccount };
    }
    return { recipientId: entry.guest_details ? null : entry.user_id };
  });
}
async function resolveBoldWebhook(orderId, action, paymentReference) {
  const [rows] = await pool.execute(
    "SELECT id, auction_id FROM auction_bid_reservations WHERE id = ? OR payment_reference = ? LIMIT 1", [orderId, orderId]);
  if (!rows.length) return { found: false };
  const reservationId = rows[0].id;
  return transaction(rows[0].auction_id, async (connection, auction) => {
    const [entries] = await connection.execute("SELECT * FROM auction_bid_reservations WHERE id = ? FOR UPDATE", [reservationId]);
    const entry = entries[0];
    if (!entry) return { found: false };
    const recipientId = entry.guest_details ? null : entry.user_id;
    const targetStatus = action === "confirm" ? "confirmed" : "rejected";
    if (entry.status === targetStatus) {
      return { found: true, alreadyResolved: true, status: entry.status, recipientId };
    }
    if (entry.status !== "pending" && entry.status !== "review") {
      return { found: true, alreadyResolved: true, status: entry.status, recipientId };
    }
    let finalStatus = targetStatus;
    let guestAccount = null;
    if (action === "confirm") {
      const applied = await applyConfirmedPurchase(connection, auction, entry);
      if (!applied) finalStatus = "rejected";
      else guestAccount = await ensureGuestAccount(connection, entry);
    }
    await connection.execute(
      "UPDATE auction_bid_reservations SET status = ?, payment_reference = COALESCE(NULLIF(?, ''), payment_reference), resolved_at = NOW() WHERE id = ?",
      [finalStatus, paymentReference ? String(paymentReference).slice(0, 150) : null, reservationId]
    );
    if (finalStatus === "confirmed") {
      await refreshAuctionWinner(connection, auction);
      await connection.execute(
        "UPDATE auctions SET payload = ?, numeric_price = ? WHERE id = ?",
        [JSON.stringify(auction), auction.numericPrice, auction.id]
      );
      await connection.execute("INSERT INTO auction_bids (auction_id, amount) VALUES (?, ?)", [auction.id, auction.numericPrice]);
    }
    return { found: true, alreadyResolved: false, status: finalStatus, recipientId: guestAccount?.userId || recipientId, guestAccount };
  });
}
async function reconcileBoldPayments(payments) {
  if (!Array.isArray(payments) || payments.length < 1 || payments.length > 10) fail("Selecciona entre 1 y 10 transacciones.");
  const seenPaymentIds = new Set();
  const matches = [];
  for (const payment of payments) {
    const paymentId = String(payment.paymentId || "").trim();
    const email = String(payment.payerEmail || "").trim().toLowerCase();
    const amount = Math.round(Number(payment.amount));
    if (!paymentId || !email || !Number.isSafeInteger(amount) || amount < 1) fail("Bold no devolvió una transacción completa.");
    if (seenPaymentIds.has(paymentId)) fail("No repitas el mismo ID de transacción.");
    seenPaymentIds.add(paymentId);

    const [already] = await pool.execute("SELECT id, status FROM auction_bid_reservations WHERE payment_reference = ?", [paymentId]);
    if (already.length) {
      if (already[0].status === "confirmed") {
        matches.push({ payment, reservationId: already[0].id, alreadyApproved: true });
        continue;
      }
      fail("El ID de una transacción ya está asociado a otra reserva.", 409);
    }

    const [rows] = await pool.execute(
      "SELECT r.id, r.auction_id, r.cost, r.quantity, r.guest_details, r.status, r.created_at, r.highest_bid, u.email AS account_email FROM auction_bid_reservations r LEFT JOIN users u ON u.id = r.user_id WHERE r.cost = ? AND r.status IN ('pending','review','expired') ORDER BY r.created_at DESC",
      [amount]
    );
    const candidates = rows.filter(row => {
      let guest = row.guest_details;
      if (typeof guest === "string") { try { guest = JSON.parse(guest); } catch { guest = null; } }
      const candidateEmail = String(guest?.email || row.account_email || "").trim().toLowerCase();
      return candidateEmail && candidateEmail === email;
    });
    if (candidates.length !== 1) {
      fail(candidates.length ? "Hay varias reservas con el mismo correo y monto; no se pueden asociar automáticamente." :
        "No encontré una reserva pendiente con el mismo correo y monto que Bold.", 409);
    }
    matches.push({ payment, reservationId: candidates[0].id, auctionId: candidates[0].auction_id, alreadyApproved: false });
  }

  const toApply = matches.filter(match => !match.alreadyApproved);
  if (!toApply.length) return { payments: matches.map(match => ({ paymentId: match.payment.paymentId, status: "confirmed", alreadyApproved: true })) };
  const auctionId = toApply[0].auctionId;
  if (toApply.some(match => Number(match.auctionId) !== Number(auctionId))) fail("Las transacciones corresponden a subastas distintas; concílialas por separado.");

  const result = await transaction(auctionId, async (connection, auction) => {
    if (auction.status !== "open") fail("La subasta ya cerró; requiere conciliación manual.", 409);
    const reservationIds = toApply.map(match => match.reservationId);
    const placeholders = reservationIds.map(() => "?").join(",");
    const [entries] = await connection.execute(
      `SELECT * FROM auction_bid_reservations WHERE id IN (${placeholders}) FOR UPDATE`, reservationIds
    );
    if (entries.length !== reservationIds.length) fail("Una reserva cambió mientras se conciliaba.", 409);
    const entryMap = new Map(entries.map(entry => [String(entry.id), entry]));
    const originalSlots = new Map();
    const [slotRows] = await connection.execute(
      `SELECT reservation_id, slot_index, unit_cost FROM auction_bid_slots WHERE reservation_id IN (${placeholders}) ORDER BY slot_index`, reservationIds
    );
    for (const slot of slotRows) {
      const key = String(slot.reservation_id);
      if (!originalSlots.has(key)) originalSlots.set(key, []);
      originalSlots.get(key).push({ position: Number(slot.slot_index), cost: Number(slot.unit_cost) });
    }
    for (const entry of entries) {
      if (!["pending", "review", "expired"].includes(entry.status)) fail("Una reserva ya no se puede recuperar.", 409);
    }
    await connection.execute(`DELETE FROM auction_bid_slots WHERE reservation_id IN (${placeholders})`, reservationIds);
    const occupied = await occupiedPositions(connection, auctionId);
    const ordered = [...toApply].sort((a, b) => new Date(a.payment.createdAt || 0) - new Date(b.payment.createdAt || 0));
    const applied = [];
    for (const match of ordered) {
      const entry = entryMap.get(String(match.reservationId));
      const quantity = Number(entry.quantity || 1);
      const positions = freePositions(auction.plan.totalBids, occupied, quantity);
      if (!positions) fail("No quedan posiciones disponibles para recuperar todas las pujas pagadas.", 409);
      const quote = quotePositions(auction.plan, positions);
      const previous = originalSlots.get(String(entry.id)) || [];
      let costs = previous.length === quantity && previous.reduce((sum, slot) => sum + slot.cost, 0) === Number(entry.cost)
        ? previous.map(slot => slot.cost)
        : quote?.total === Number(entry.cost) ? quote.costs
          : Array.from({ length: quantity }, (_, index) => Math.floor(Number(entry.cost) / quantity) + (index < Number(entry.cost) % quantity ? 1 : 0));
      costs = costs.map(Math.round);
      const storedHighestBid = Number(entry.highest_bid);
      entry.highest_bid = Number.isFinite(storedHighestBid) && storedHighestBid > 0 ? storedHighestBid : Math.max(...costs);
      const appliedPurchase = await applyConfirmedPurchase(connection, auction, entry);
      if (!appliedPurchase) fail("La subasta ya no tiene capacidad para estas pujas.", 409);
      await connection.query(
        "INSERT INTO auction_bid_slots (auction_id, slot_index, reservation_id, unit_cost) VALUES ?",
        [positions.map((position, index) => [auctionId, position, entry.id, costs[index]])]
      );
      const payment = match.payment;
      await connection.execute(
        "UPDATE auction_bid_reservations SET status = 'confirmed', payment_reference = ?, resolved_at = NOW(), highest_bid = ? WHERE id = ?",
        [String(payment.paymentId).slice(0, 150), entry.highest_bid, entry.id]
      );
      const guestAccount = await ensureGuestAccount(connection, entry);
      await connection.execute("INSERT INTO auction_bids (auction_id, amount) VALUES (?, ?)", [auctionId, auction.numericPrice]);
      applied.push({ paymentId: payment.paymentId, reservationId: entry.id, recipientId: guestAccount?.userId || (entry.guest_details ? null : entry.user_id), guestAccount });
      occupied.push(...positions);
    }
    await refreshAuctionWinner(connection, auction);
    await connection.execute("UPDATE auctions SET payload = ?, numeric_price = ? WHERE id = ?",
      [JSON.stringify(auction), auction.numericPrice, auction.id]);
    return { payments: applied.map(item => ({ ...item, status: "confirmed", auction })), auction };
  });
  return result;
}
async function reviews() {
  const [rows] = await pool.query(
    "SELECT id, auction_id AS auctionId, user_id AS userId, cost, quantity, guest_details AS guestDetails, payment_reference AS paymentReference FROM auction_bid_reservations WHERE status = 'review' AND expires_at > NOW() ORDER BY created_at"
  );
  return rows.map(paymentRow);
}
async function recentSales() {
  const [[totals], [rows]] = await Promise.all([
    pool.query("SELECT COALESCE(SUM(quantity), 0) AS total FROM auction_bid_reservations WHERE status = 'confirmed'"),
    pool.query(
      "SELECT r.id, r.auction_id AS auctionId, r.quantity, COALESCE(r.resolved_at, r.created_at) AS soldAt, a.title FROM auction_bid_reservations r JOIN auctions a ON a.id = r.auction_id WHERE r.status = 'confirmed' ORDER BY COALESCE(r.resolved_at, r.created_at) DESC, r.id DESC LIMIT 5"
    )
  ]);
  return { totalSoldBids: Number(totals[0].total), activities: rows };
}
async function paymentHistory(status) {
  const list = Array.isArray(status) ? status : [status];
  const placeholders = list.map(() => "?").join(",");
  const [rows] = await pool.execute(
    `SELECT r.id, r.auction_id AS auctionId, a.title, r.user_id AS userId, r.cost, r.quantity, r.guest_details AS guestDetails, r.payment_reference AS paymentReference, r.status, r.created_at AS createdAt, r.expires_at AS expiresAt FROM auction_bid_reservations r LEFT JOIN auctions a ON a.id = r.auction_id WHERE r.status IN (${placeholders}) AND (r.status NOT IN ('pending','review') OR r.expires_at > NOW()) ORDER BY r.created_at DESC LIMIT 200`,
    list
  );
  return rows.map(paymentRow);
}
async function allPayments(page) {
  const pageSize = 20;
  const [countRows] = await pool.query("SELECT COUNT(*) AS total FROM auction_bid_reservations");
  const total = Number(countRows[0].total);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(page, totalPages);
  const [payments] = await pool.query(
    "SELECT r.id, r.auction_id AS auctionId, a.title, r.user_id AS userId, r.cost, r.quantity, r.guest_details AS guestDetails, r.payment_reference AS paymentReference, r.status, r.created_at AS createdAt FROM auction_bid_reservations r LEFT JOIN auctions a ON a.id = r.auction_id ORDER BY r.created_at DESC, r.id DESC LIMIT ? OFFSET ?",
    [pageSize, (currentPage - 1) * pageSize]
  );
  return { payments: payments.map(paymentRow), pagination: { page: currentPage, pageSize, total, totalPages } };
}
async function closed() {
  const [rows] = await pool.query("SELECT id, payload FROM auctions ORDER BY id DESC");
  const closedAuctions = rows.map(row => ({ ...decode(row), id: Number(row.id) })).filter(a => a.status === "closed");
  const results = [];
  for (const a of closedAuctions) {
    const winner = await computeAuctionWinner(pool, a.id);
    results.push({
      id: a.id,
      title: a.title,
      winnerId: winner ? (winner.userId || winner.key) : a.lastBidderId,
      winnerBids: winner ? winner.totalBids : (a.winnerBids || 0),
      finalPrice: a.numericPrice,
    });
  }
  return results;
}
async function reviewAuctions() {
  const [rows] = await pool.query("SELECT id, payload FROM auctions ORDER BY id DESC");
  return rows
    .map(row => ({ ...decode(row), id: Number(row.id) }))
    .filter(auction => auction.status === "review")
    .map(auction => ({
      id: auction.id,
      title: auction.title,
      category: auction.category,
      image: auction.image,
      soldBids: Number(auction.soldBids || 0),
      totalBids: Number(auction.plan?.totalBids || 0),
      finalPrice: Number(auction.numericPrice || 0),
    }));
}
async function revenueSummary() {
  const [[total]] = await pool.query("SELECT COALESCE(SUM(cost), 0) AS amount FROM auction_bid_reservations WHERE status = 'confirmed'");
  const [auctions] = await pool.query("SELECT r.auction_id AS id, a.title AS label, SUM(r.cost) AS amount FROM auction_bid_reservations r JOIN auctions a ON a.id = r.auction_id WHERE r.status = 'confirmed' GROUP BY r.auction_id, a.title ORDER BY amount DESC LIMIT 12");
  const [users] = await pool.query("SELECT r.user_id AS id, COALESCE(MAX(NULLIF(CONCAT_WS(' ', u.name, u.lastname), '')), MAX(JSON_UNQUOTE(JSON_EXTRACT(r.guest_details, '$.email'))), r.user_id) AS label, SUM(r.cost) AS amount FROM auction_bid_reservations r LEFT JOIN users u ON u.id = r.user_id WHERE r.status = 'confirmed' GROUP BY r.user_id ORDER BY amount DESC LIMIT 12");
  const [bids] = await pool.query("SELECT s.slot_index + 1 AS position, SUM(s.unit_cost) AS amount FROM auction_bid_slots s JOIN auction_bid_reservations r ON r.id = s.reservation_id WHERE r.status = 'confirmed' GROUP BY s.slot_index ORDER BY s.slot_index LIMIT 20");
  return { total: Number(total.amount), auctions: auctions.map(x => ({ ...x, amount: Number(x.amount) })), users: users.map(x => ({ ...x, amount: Number(x.amount) })), bids: bids.map(x => ({ label: `Puja ${x.position}`, amount: Number(x.amount) })) };
}
async function finalizeAuction(id) {
  return transaction(id, async (connection, auction) => {
    if (auction.status !== "review") fail("La subasta no está pendiente de revisión.", 409);
    if (Number(auction.soldBids || 0) < Number(auction.plan.totalBids)) {
      fail("Aún hay pujas disponibles para vender.", 409);
    }
    auction.status = "closed";
    await refreshAuctionWinner(connection, auction);
    await connection.execute(
      "UPDATE auctions SET payload = ?, numeric_price = ? WHERE id = ?",
      [JSON.stringify(auction), auction.numericPrice, id]
    );
    return {};
  });
}
async function userActivity(userId) {
  const [totals] = await pool.execute(
    "SELECT COALESCE(SUM(quantity), 0) AS bids, COUNT(DISTINCT auction_id) AS auctions FROM auction_bid_reservations WHERE user_id = ? AND status = 'confirmed'", [userId]
  );
  const [participated] = await pool.execute(
    "SELECT DISTINCT a.id, a.payload FROM auctions a JOIN auction_bid_reservations r ON r.auction_id = a.id WHERE r.user_id = ? AND r.status = 'confirmed'", [userId]
  );
  const [recent] = await pool.execute(
    "SELECT r.id, r.auction_id AS auctionId, r.cost, r.quantity, r.created_at AS createdAt, a.payload FROM auction_bid_reservations r JOIN auctions a ON a.id = r.auction_id WHERE r.user_id = ? AND r.status = 'confirmed' ORDER BY r.created_at DESC LIMIT 50", [userId]
  );
  const [daily] = await pool.execute(
    "SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS day, SUM(quantity) AS count FROM auction_bid_reservations WHERE user_id = ? AND status = 'confirmed' AND created_at >= CURDATE() - INTERVAL 6 DAY GROUP BY DATE(created_at) ORDER BY day", [userId]
  );
  const [userAuctionTotals] = await pool.execute(
    "SELECT auction_id, COALESCE(SUM(quantity), 0) AS total, COALESCE(SUM(cost), 0) AS totalCost FROM auction_bid_reservations WHERE user_id = ? AND status = 'confirmed' GROUP BY auction_id",
    [userId]
  );
  const [rejectedRows] = await pool.execute(
    "SELECT r.id, r.auction_id AS auctionId, r.cost, r.quantity, r.payment_reference AS paymentReference, r.created_at AS createdAt, a.payload FROM auction_bid_reservations r JOIN auctions a ON a.id = r.auction_id WHERE r.user_id = ? AND r.status = 'rejected' ORDER BY r.created_at DESC LIMIT 50",
    [userId]
  );
  const [pendingRows] = await pool.execute(
    "SELECT r.id, r.auction_id AS auctionId, r.cost, r.quantity, r.payment_reference AS paymentReference, r.status, r.created_at AS createdAt, r.expires_at AS expiresAt, a.payload FROM auction_bid_reservations r JOIN auctions a ON a.id = r.auction_id WHERE r.user_id = ? AND r.status IN ('pending','review') AND r.expires_at > NOW() ORDER BY r.created_at DESC LIMIT 100",
    [userId]
  );
  const userBidsMap = new Map(userAuctionTotals.map(r => [Number(r.auction_id), Number(r.total)]));
  const userCostMap = new Map(userAuctionTotals.map(r => [Number(r.auction_id), Number(r.totalCost)]));
  const winnerMap = new Map();
  for (const row of participated) {
    const a = decode(row);
    const winner = await computeAuctionWinner(pool, row.id);
    winnerMap.set(Number(row.id), winner?.userId != null ? String(winner.userId) : String(a.winnerId || a.lastBidderId || ""));
  }
  const myAuctions = participated.map(row => {
    const a = decode(row);
    const aId = Number(row.id);
    const isLeading = winnerMap.get(aId) === String(userId);
    const userBids = userBidsMap.get(aId) || 0;
    const totalCost = userCostMap.get(aId) || 0;
    const standingText = a.status === "closed"
      ? (isLeading ? `Ganaste con ${userBids} ${userBids === 1 ? "puja" : "pujas"}` : `Participaste con ${userBids} ${userBids === 1 ? "puja" : "pujas"}`)
      : a.status === "review"
        ? "Todas las pujas fueron vendidas. La subasta está en revisión."
      : (isLeading
        ? `Vas ganando la subasta con tus ${userBids} ${userBids === 1 ? "puja" : "pujas"}`
        : "Alguien te va ganando la subasta. ¡PUJA AHORA! y recupera el primer lugar para ganar el artículo.");
    return {
      id: aId,
      auctionId: aId,
      title: a.title,
      category: a.category,
      image: a.image,
      img: a.img,
      userBids,
      totalCost,
      isLeading,
      standingText,
      status: a.status === "closed" ? (isLeading ? "Ganada" : "Perdida") : a.status === "review" ? "En revisión" : "En curso",
    };
  });
  return {
    bids: Number(totals[0].bids), auctions: Number(totals[0].auctions),
    wins: myAuctions.filter(a => a.status === "Ganada").length,
    myAuctions: {
      inProgress: myAuctions.filter(a => a.status === "En curso"),
      underReview: myAuctions.filter(a => a.status === "En revisión"),
      won: myAuctions.filter(a => a.status === "Ganada"),
      lost: myAuctions.filter(a => a.status === "Perdida"),
      pending: pendingRows.map(row => {
        const a = decode(row);
        return {
          id: row.id,
          reservationId: row.id,
          auctionId: row.auctionId,
          title: a.title,
          category: a.category,
          image: a.image,
          img: a.img,
          userBids: Number(row.quantity),
          totalCost: Number(row.cost),
          paymentReference: row.paymentReference,
          createdAt: row.createdAt,
          expiresAt: row.expiresAt,
          reservationStatus: row.status,
          status: row.status === "review" ? "Pago por revisar" : "Pendiente de pago",
        };
      }),
      rejected: rejectedRows.map(row => {
        const a = decode(row);
        return {
          id: row.id,
          auctionId: row.auctionId,
          title: a.title,
          category: a.category,
          image: a.image,
          img: a.img,
          userBids: row.quantity,
          totalCost: Number(row.cost),
          paymentReference: row.paymentReference,
          createdAt: row.createdAt,
          status: "Rechazada",
        };
      }),
    },
    recent: recent.map(row => {
      const a = decode(row);
      const aId = Number(row.auctionId);
      const isLeading = winnerMap.get(aId) === String(userId);
      const userBids = userBidsMap.get(aId) || Number(row.quantity || 0);
      const standingText = isLeading
        ? `Vas ganando la subasta con tus ${userBids} ${userBids === 1 ? "puja" : "pujas"}`
        : "Alguien te va ganando la subasta. ¡PUJA AHORA! y recupera el primer lugar para ganar el artículo!";
      return { id: row.id, auctionId: row.auctionId, cost: Number(row.cost), quantity: row.quantity, createdAt: row.createdAt,
        title: a.title, category: a.category, image: a.image, img: a.img,
        userBids, isLeading, standingText,
        status: a.status === "closed" ? (isLeading ? "Ganada" : "Finalizada") : "Activa" };
    }),
    daily: daily.map(row => ({ day: row.day, count: Number(row.count) }))
  };
}
async function adminOverview() {
  const [auctions, pending, users, daily, statusTotals, dailyByStatus] = await Promise.all([
    list(), reviews(), pool.query("SELECT COUNT(*) AS total FROM users").then(([rows]) => rows[0]),
    pool.query("SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS day, SUM(quantity) AS total FROM auction_bid_reservations WHERE status = 'confirmed' AND created_at >= CURDATE() - INTERVAL 6 DAY GROUP BY DATE(created_at) ORDER BY day").then(([rows]) => rows),
    pool.query("SELECT status, COUNT(*) AS transactions, COALESCE(SUM(quantity), 0) AS bids, COALESCE(SUM(cost), 0) AS amount FROM auction_bid_reservations GROUP BY status").then(([rows]) => rows),
    pool.query("SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS day, status, COUNT(*) AS transactions, COALESCE(SUM(quantity), 0) AS bids, COALESCE(SUM(cost), 0) AS amount FROM auction_bid_reservations WHERE created_at >= CURDATE() - INTERVAL 6 DAY GROUP BY DATE(created_at), status ORDER BY day").then(([rows]) => rows)
  ]);
  const byId = new Map(auctions.map(a => [Number(a.id), a]));
  const categories = new Map();
  for (const auction of auctions) categories.set(auction.category, (categories.get(auction.category) || 0) + 1);
  return {
    active: auctions.filter(a => a.status === "open").length,
    closed: auctions.filter(a => a.status === "closed").length,
    pending: pending.length, clients: Number(users.total),
    categories: [...categories].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
    daily: daily.map(d => ({ day: d.day, count: Number(d.total) })),
    bidTransactionsByStatus: statusTotals.map(row => ({
      status: row.status,
      transactions: Number(row.transactions),
      bids: Number(row.bids),
      amount: Number(row.amount)
    })),
    dailyTransactions: dailyByStatus.map(row => ({
      day: row.day,
      status: row.status,
      transactions: Number(row.transactions),
      bids: Number(row.bids),
      amount: Number(row.amount)
    })),
    reviews: pending.slice(0, 5).map(r => ({ id: r.id, auctionId: r.auctionId,
      title: byId.get(Number(r.auctionId))?.title || "Subasta #" + r.auctionId, cost: Number(r.cost) })),
    recent: auctions.slice(0, 6).map(a => ({ id: a.id, title: a.title, category: a.category,
      sold: a.soldBids || 0, total: a.plan.totalBids, status: a.status }))
  };
}
module.exports = { list, get, quote, create, update, reserve, boldCheckout, saveBoldPaymentLink, pendingBoldPayments, extendPendingBoldReservation, reservationStatus, changeReservation, resolveBoldWebhook, reconcileBoldPayments, notifyGuestCredentials, computeAuctionWinner, reviews, recentSales, paymentHistory, allPayments, closed, reviewAuctions, finalizeAuction, revenueSummary, userActivity, adminOverview };
