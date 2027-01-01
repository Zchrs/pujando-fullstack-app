const { Router } = require("express");
const { pool } = require("../database/config");
const router = Router();

let cryptoRatesCache = { data: null, expiresAt: 0 };

async function fetchJsonWithTimeout(url, timeoutMs = 5000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { signal: controller.signal, headers: { Accept: "application/json" } });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

async function loadLiveCryptoRates() {
  try {
    const cg = await fetchJsonWithTimeout(
      "https://api.coingecko.com/api/v3/simple/price?ids=tether,usd-coin,bitcoin,litecoin,ethereum,binancecoin&vs_currencies=cop,usd"
    );
    const map = {
      USDT: cg?.tether,
      USDC: cg?.["usd-coin"],
      BTC: cg?.bitcoin,
      LTC: cg?.litecoin,
      ETH: cg?.ethereum,
      BNB: cg?.binancecoin,
    };
    if (Object.values(map).every(item => Number(item?.cop) > 0 && Number(item?.usd) > 0)) {
      return {
        source: "coingecko",
        rates: {
          USDT: { cop: Number(map.USDT.cop), usd: Number(map.USDT.usd) },
          USDC: { cop: Number(map.USDC.cop), usd: Number(map.USDC.usd) },
          BTC: { cop: Number(map.BTC.cop), usd: Number(map.BTC.usd) },
          LTC: { cop: Number(map.LTC.cop), usd: Number(map.LTC.usd) },
          ETH: { cop: Number(map.ETH.cop), usd: Number(map.ETH.usd) },
          BNB: { cop: Number(map.BNB.cop), usd: Number(map.BNB.usd) },
        },
      };
    }
  } catch { /* fallback to Coinbase */ }

  const cb = await fetchJsonWithTimeout("https://api.coinbase.com/v2/exchange-rates?currency=USD");
  const r = cb?.data?.rates || {};
  const copPerUsd = Number(r.COP);
  if (!copPerUsd || !Number(r.BTC) || !Number(r.LTC) || !Number(r.ETH)) {
    throw new Error("No se pudieron obtener las tasas cripto en tiempo real.");
  }
  const toRate = (symbol, fallbackPerUsd) => {
    const perUsd = Number(r[symbol]) || fallbackPerUsd;
    const usd = 1 / perUsd;
    return { cop: copPerUsd * usd, usd };
  };
  let bnb = Number(r.BNB) ? toRate("BNB") : null;
  if (!bnb) {
    const ticker = await fetchJsonWithTimeout("https://api.binance.com/api/v3/ticker/price?symbol=BNBUSDT");
    const bnbUsd = Number(ticker?.price);
    if (bnbUsd > 0) bnb = { cop: copPerUsd * bnbUsd, usd: bnbUsd };
  }
  if (!bnb) throw new Error("No se pudo obtener la tasa BNB en tiempo real.");
  return {
    source: "coinbase",
    rates: {
      USDT: toRate("USDT", 1),
      USDC: toRate("USDC", 1),
      BTC: toRate("BTC"),
      LTC: toRate("LTC"),
      ETH: toRate("ETH"),
      BNB: bnb,
    },
  };
}

router.get("/", async (req, res, next) => {
  try {
    const [rows] = await pool.query("SELECT breb_key, updated_at FROM payment_details WHERE id = 1");
    const row = rows[0];
    res.json({ ok: true, payment: row ? { key: row.breb_key, hasQr: true, updatedAt: row.updated_at } : null });
  } catch (error) { next(error); }
});
router.get("/qr", async (req, res, next) => {
  try {
    const [rows] = await pool.query("SELECT qr_data, qr_mime FROM payment_details WHERE id = 1");
    if (!rows.length) return res.sendStatus(404);
    res.set("Cache-Control", "no-store");
    res.type(rows[0].qr_mime).send(rows[0].qr_data);
  } catch (error) { next(error); }
});
router.get("/crypto-wallets", async (req, res, next) => {
  try {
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
    const [rows] = await pool.query("SELECT coin, network, address, updated_at AS updatedAt FROM crypto_wallets WHERE TRIM(address) <> '' ORDER BY coin, network");
    res.json({ ok: true, wallets: rows });
  } catch (error) { next(error); }
});
router.get("/crypto-rates", async (req, res) => {
  try {
    const now = Date.now();
    if (cryptoRatesCache.data && cryptoRatesCache.expiresAt > now && req.query.refresh !== "1") {
      return res.json(cryptoRatesCache.data);
    }
    const live = await loadLiveCryptoRates();
    const payload = { ok: true, base: "COP", updatedAt: new Date().toISOString(), ...live };
    cryptoRatesCache = { data: payload, expiresAt: now + 20_000 };
    res.json(payload);
  } catch (error) {
    if (cryptoRatesCache.data) {
      return res.json({ ...cryptoRatesCache.data, stale: true });
    }
    res.status(503).json({ ok: false, message: "No se pudieron consultar las tasas de cambio en tiempo real." });
  }
});
module.exports = router;
