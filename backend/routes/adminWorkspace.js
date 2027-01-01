const { Router } = require("express");
const { validateJwtAdmin } = require("../middlewares/validate-jwt");
const { pool } = require("../database/config");
const { publish } = require("../services/workspaceEvents");
const multer = require("multer");
const router = Router();
const uploadQr = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024, files: 1 } }).single("qr");

function imageMime(buffer) {
  if (!buffer || buffer.length < 12) return null;
  if (buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "image/png";
  if (buffer[0] === 255 && buffer[1] === 216 && buffer[2] === 255) return "image/jpeg";
  if (buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  return null;
}
const CRYPTO_COINS = new Set(["USDT", "USDC", "BTC", "LTC", "ETH", "BNB"]);
const CRYPTO_NETWORKS = new Set([
  "TRX", "SOL", "Sol", "BSC", "BEP20", "Polygon", "Optimism", "ERC20",
  "Bitcoin", "SegWit", "Lightning", "Litecoin", "Ethereum", "OPBNB", "ETH",
]);
const NETWORK_CANONICAL = {
  TRX: "TRX",
  SOL: "SOL",
  BSC: "BSC",
  BEP20: "BEP20",
  POLYGON: "Polygon",
  OPTIMISM: "Optimism",
  ERC20: "ERC20",
  BITCOIN: "Bitcoin",
  SEGWIT: "SegWit",
  LIGHTNING: "Lightning",
  LITECOIN: "Litecoin",
  ETHEREUM: "Ethereum",
  OPBNB: "OPBNB",
  ETH: "ETH",
};

async function ensureCryptoWalletsTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS crypto_wallets (
      id INT AUTO_INCREMENT PRIMARY KEY,
      coin VARCHAR(16) NOT NULL,
      network VARCHAR(24) NOT NULL,
      address VARCHAR(255) NOT NULL,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uq_coin_network (coin, network)
    )
  `);
}

router.get("/crypto-wallets", validateJwtAdmin, async (req, res, next) => {
  try {
    await ensureCryptoWalletsTable();
    const [rows] = await pool.query("SELECT coin, network, address, updated_at AS updatedAt FROM crypto_wallets ORDER BY coin, network");
    res.json({ ok: true, wallets: rows });
  } catch (error) { next(error); }
});

router.put("/crypto-wallets", validateJwtAdmin, async (req, res, next) => {
  try {
    await ensureCryptoWalletsTable();
    const items = Array.isArray(req.body?.wallets) ? req.body.wallets : [];
    for (const item of items) {
      const coin = String(item?.coin || "").trim().toUpperCase();
      const network = String(item?.network || "").trim();
      const normalizedNetwork = NETWORK_CANONICAL[network.toUpperCase()] || network;
      const address = String(item?.address || "").trim();
      if (!CRYPTO_COINS.has(coin) || !CRYPTO_NETWORKS.has(normalizedNetwork)) {
        return res.status(400).json({ ok: false, message: "Moneda o red cripto no válida." });
      }
      if (address.length > 255) {
        return res.status(400).json({ ok: false, message: "La dirección de wallet es demasiado larga." });
      }
      if (address) {
        await pool.execute(
          "INSERT INTO crypto_wallets (coin, network, address) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE address = VALUES(address), updated_at = CURRENT_TIMESTAMP",
          [coin, normalizedNetwork, address]
        );
      } else {
        await pool.execute("DELETE FROM crypto_wallets WHERE coin = ? AND network = ?", [coin, normalizedNetwork]);
      }
    }
    const [rows] = await pool.query("SELECT coin, network, address, updated_at AS updatedAt FROM crypto_wallets ORDER BY coin, network");
    await publish(req);
    res.json({ ok: true, wallets: rows, message: "Wallets cripto guardadas." });
  } catch (error) { next(error); }
});

router.get("/payment-details", validateJwtAdmin, async (req, res, next) => {
  try {
    const [rows] = await pool.query("SELECT breb_key, updated_at FROM payment_details WHERE id = 1");
    const row = rows[0];
    res.json({ ok: true, payment: row ? { key: row.breb_key, hasQr: true, updatedAt: row.updated_at } : null });
  } catch (error) { next(error); }
});
router.put("/payment-details", validateJwtAdmin, (req, res, next) => {
  uploadQr(req, res, error => {
    if (error) return res.status(400).json({ ok: false, message: "El QR debe pesar máximo 2 MB." });
    next();
  });
}, async (req, res, next) => {
  try {
    const key = String(req.body.key || "").trim();
    if (!key || key.length > 150) return res.status(400).json({ ok: false, message: "Ingresa una llave Bre-B válida." });
    if (req.file) {
      const mime = imageMime(req.file.buffer);
      if (!mime) return res.status(400).json({ ok: false, message: "El QR debe ser PNG, JPEG o WebP." });
      await pool.execute(
        "INSERT INTO payment_details (id, breb_key, qr_data, qr_mime) VALUES (1, ?, ?, ?) ON DUPLICATE KEY UPDATE breb_key = VALUES(breb_key), qr_data = VALUES(qr_data), qr_mime = VALUES(qr_mime), updated_at = CURRENT_TIMESTAMP",
        [key, req.file.buffer, mime]
      );
    } else {
      const [result] = await pool.execute("UPDATE payment_details SET breb_key = ?, updated_at = CURRENT_TIMESTAMP WHERE id = 1", [key]);
      if (!result.affectedRows) return res.status(400).json({ ok: false, message: "Sube el QR para completar la configuración." });
    }
    await publish(req);
    res.json({ ok: true, message: "Configuración de pagos guardada." });
  } catch (error) { next(error); }
});

router.get("/directory", validateJwtAdmin, async (req, res, next) => {
  try {
    const [clientsRes, advisorsRes, reservationRows, auctionRows] = await Promise.all([
      pool.query("SELECT id, name, lastname, email, phone, isVerified FROM users ORDER BY name, lastname"),
      pool.query("SELECT id, name, lastname, email, phone, isVerified FROM advisors ORDER BY name, lastname"),
      pool.query("SELECT id, auction_id, user_id, quantity, cost, guest_details, status, COALESCE(resolved_at, created_at) AS paid_at FROM auction_bid_reservations ORDER BY id DESC"),
      pool.query("SELECT id, title, payload FROM auctions ORDER BY id DESC"),
    ]);

    const clients = clientsRes[0];
    const advisors = advisorsRes[0];
    const reservations = reservationRows[0];
    const auctionsList = auctionRows[0];

    const clientMap = new Map(clients.map(c => [String(c.id), c]));
    const guestMap = new Map();
    const auctionWinnerMap = new Map();

    for (const r of reservations) {
      const guest = r.guest_details ? (typeof r.guest_details === "string" ? JSON.parse(r.guest_details) : r.guest_details) : null;
      if (guest) {
        const email = String(guest.email || "").trim().toLowerCase();
        const key = email || String(r.user_id);
        const prev = guestMap.get(key) || {
          id: key,
          name: guest.name || "",
          lastname: guest.lastname || "",
          email: guest.email || "",
          phone: guest.phone || "",
          isVerified: r.status === "confirmed",
          totalBids: 0,
        };
        if (r.status === "confirmed") {
          prev.totalBids += Number(r.quantity || 0);
          prev.isVerified = true;
        }
        guestMap.set(key, prev);
      }

      if (r.status === "confirmed") {
        const aId = Number(r.auction_id);
        if (!auctionWinnerMap.has(aId)) auctionWinnerMap.set(aId, new Map());
        const byParticipant = auctionWinnerMap.get(aId);
        const email = guest?.email ? String(guest.email).trim().toLowerCase() : null;
        const pKey = guest ? `guest:${email || r.user_id}` : `user:${r.user_id}`;
        const client = guest ? null : clientMap.get(String(r.user_id));
        const curr = byParticipant.get(pKey) || {
          id: `${aId}-${pKey}`,
          auctionId: aId,
          name: guest ? guest.name : (client?.name || `Cliente #${r.user_id}`),
          lastname: guest ? guest.lastname : (client?.lastname || ""),
          email: guest ? guest.email : (client?.email || "—"),
          phone: guest ? guest.phone : (client?.phone || "—"),
          isGuest: Boolean(guest),
          isVerified: true,
          totalBids: 0,
        };
        curr.totalBids += Number(r.quantity || 0);
        byParticipant.set(pKey, curr);
      }
    }

    const winners = [];
    for (const aRow of auctionsList) {
      const payload = typeof aRow.payload === "string" ? JSON.parse(aRow.payload) : (aRow.payload || {});
      const byParticipant = auctionWinnerMap.get(Number(aRow.id));
      if (!byParticipant || !byParticipant.size) continue;
      let top = null;
      for (const participant of byParticipant.values()) {
        if (!top || participant.totalBids > top.totalBids) top = participant;
      }
      if (top) {
        winners.push({
          ...top,
          auctionTitle: aRow.title || payload.title || `Subasta #${aRow.id}`,
          auctionStatus: payload.status === "closed" ? "Finalizada" : "Líder actual",
        });
      }
    }

    res.json({
      ok: true,
      clients,
      advisors,
      guests: [...guestMap.values()],
      winners,
    });
  } catch (error) { next(error); }
});

router.get("/requests", validateJwtAdmin, async (req, res, next) => {
  try {
    const [issues, pending, pqrs] = await Promise.all([
      pool.query("SELECT id, fullname, title, description, updated_at AS date FROM issues ORDER BY updated_at DESC LIMIT 100"),
      pool.query("SELECT id, fullname, title, description, updated_at AS date FROM pending_issues ORDER BY updated_at DESC LIMIT 100"),
      pool.query("SELECT id, fullname, title, description, created_at AS date FROM pqrs_data ORDER BY created_at DESC LIMIT 100")
    ]);
    res.json({ ok: true, requests: {
      issues: issues[0], pending: pending[0], pqrs: pqrs[0]
    } });
  } catch (error) { next(error); }
});
module.exports = router;
