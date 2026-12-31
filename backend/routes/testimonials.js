const { Router } = require("express");
const { pool } = require("../database/config");
const { validateJwt } = require("../middlewares/validate-jwt");
const { publish } = require("../services/workspaceEvents");

const router = Router();

let tableEnsured = false;
async function ensureTable() {
  if (tableEnsured) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS testimonials (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id VARCHAR(64) NOT NULL,
      auction_id INT NULL,
      display_name VARCHAR(150) NOT NULL,
      use_alias BOOLEAN DEFAULT FALSE,
      city VARCHAR(100),
      product_title VARCHAR(255) NOT NULL,
      bids_bought INT NOT NULL DEFAULT 0,
      quote TEXT NOT NULL,
      product_image TEXT NOT NULL,
      avatar_image TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX (user_id),
      INDEX (created_at)
    )
  `);
  tableEnsured = true;
}

router.get("/", async (req, res, next) => {
  try {
    const rawPage = Number(req.query.page ?? 1);
    const rawLimit = Number(req.query.limit ?? 3);
    const page = Number.isSafeInteger(rawPage) && rawPage > 0 ? rawPage : 1;
    const limit = Number.isSafeInteger(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 30) : 3;

    if (process.env.PROJECT_DATABASE !== "1") {
      return res.json({
        ok: true,
        testimonials: [],
        pagination: { page: 1, limit, total: 0, totalPages: 1 },
      });
    }
    await ensureTable();
    const [[countRow]] = await pool.query("SELECT COUNT(*) AS total FROM testimonials");
    const total = Number(countRow?.total || 0);
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const currentPage = Math.min(page, totalPages);
    const offset = (currentPage - 1) * limit;

    const [rows] = await pool.query(
      "SELECT id, auction_id AS auctionId, display_name AS winnerName, use_alias AS useAlias, city, product_title AS productTitle, bids_bought AS bidsBought, quote, product_image AS productImage, avatar_image AS avatar, created_at AS createdAt FROM testimonials ORDER BY id DESC LIMIT ? OFFSET ?",
      [limit, offset]
    );
    res.json({
      ok: true,
      testimonials: rows,
      pagination: { page: currentPage, limit, total, totalPages },
    });
  } catch (error) {
    next(error);
  }
});

router.get("/my", validateJwt, async (req, res, next) => {
  try {
    await ensureTable();
    const [mine] = await pool.execute(
      "SELECT id, auction_id AS auctionId, display_name AS winnerName, use_alias AS useAlias, city, product_title AS productTitle, bids_bought AS bidsBought, quote, product_image AS productImage, avatar_image AS avatar, created_at AS createdAt FROM testimonials WHERE user_id = ? ORDER BY id DESC",
      [req.id]
    );
    const [users] = await pool.execute("SELECT name, lastname, city FROM users WHERE id = ?", [req.id]);
    const user = users[0] || {};

    let wonAuctions = [];
    if (process.env.PROJECT_DATABASE === "1") {
      const { computeAuctionWinner } = require("../data/auctionRepository");
      const [auctionRows] = await pool.query("SELECT id, title, payload FROM auctions ORDER BY id DESC");
      for (const row of auctionRows) {
        const payload = typeof row.payload === "string" ? JSON.parse(row.payload) : (row.payload || {});
        if (payload.status !== "closed") continue;
        const winner = await computeAuctionWinner(pool, row.id);
        if (winner && String(winner.userId) === String(req.id)) {
          wonAuctions.push({
            id: Number(row.id),
            title: row.title || payload.title,
            bidsBought: winner.totalBids,
            image: payload.image || payload.images?.[0] || "",
          });
        }
      }
    }

    res.json({
      ok: true,
      realName: [user.name, user.lastname].filter(Boolean).join(" ").trim() || "Cliente",
      city: user.city || "",
      wonAuctions,
      testimonials: mine,
    });
  } catch (error) {
    next(error);
  }
});

router.post("/", validateJwt, async (req, res, next) => {
  try {
    await ensureTable();
    const [users] = await pool.execute("SELECT name, lastname, city FROM users WHERE id = ?", [req.id]);
    const user = users[0];
    if (!user) {
      return res.status(404).json({ ok: false, message: "Usuario no encontrado." });
    }

    const useAlias = Boolean(req.body.useAlias);
    const alias = String(req.body.alias || "").trim();
    const realName = [user.name, user.lastname].filter(Boolean).join(" ").trim() || "Cliente";
    const displayName = useAlias ? alias : realName;

    if (useAlias && (!alias || alias.length > 150)) {
      return res.status(400).json({ ok: false, message: "Ingresa un alias válido (máximo 150 caracteres)." });
    }

    const productTitle = String(req.body.productTitle || "").trim();
    const quote = String(req.body.quote || "").trim();
    const city = String(req.body.city || user.city || "").trim();
    const productImage = String(req.body.productImage || "").trim();
    const avatarImage = String(req.body.avatarImage || "").trim() || null;
    const auctionId = req.body.auctionId ? Number(req.body.auctionId) : null;
    const bidsBought = Math.max(0, Number(req.body.bidsBought || 0));

    if (!productTitle || productTitle.length > 255) {
      return res.status(400).json({ ok: false, message: "Indica el nombre del producto ganado." });
    }
    if (!quote || quote.length < 10) {
      return res.status(400).json({ ok: false, message: "Escribe tu testimonio (mínimo 10 caracteres)." });
    }
    if (!productImage) {
      return res.status(400).json({ ok: false, message: "Sube al menos una imagen del premio o tu testimonio." });
    }

    const [result] = await pool.execute(
      "INSERT INTO testimonials (user_id, auction_id, display_name, use_alias, city, product_title, bids_bought, quote, product_image, avatar_image) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      [req.id, Number.isSafeInteger(auctionId) ? auctionId : null, displayName, useAlias ? 1 : 0, city || null, productTitle, bidsBought, quote, productImage, avatarImage]
    );

    await publish(req, [
      { audience: "admin", kind: "user", title: "Nuevo testimonio publicado", message: `${displayName} · ${productTitle}` },
    ]);

    res.status(201).json({
      ok: true,
      testimonial: {
        id: result.insertId,
        auctionId,
        winnerName: displayName,
        useAlias,
        city,
        productTitle,
        bidsBought,
        quote,
        productImage,
        avatar: avatarImage,
      },
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
