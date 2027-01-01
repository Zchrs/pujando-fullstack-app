const axios = require("axios");
const { createHash, createHmac, timingSafeEqual } = require("crypto");

const BOLD_API_URL = process.env.BOLD_API_URL || "https://integrations.api.bold.co";

function boldEnabled() {
  return Boolean(process.env.BOLD_IDENTITY_KEY);
}

function checkoutData(reservation) {
  const orderId = reservation.id;
  const amount = Number(reservation.cost);
  const currency = "COP";
  const signature = createHash("sha256")
    .update(`${orderId}${amount}${currency}${process.env.BOLD_SECRET_KEY || ""}`)
    .digest("hex");
  return { orderId, amount, currency, signature, apiKey: process.env.BOLD_IDENTITY_KEY };
}

async function createPaymentLink(reservation) {
  const orderId = reservation.id;
  const amount = Math.round(Number(reservation.cost));
  const currency = "COP";

  let guest = null;
  if (reservation.guest_details) {
    try {
      guest = typeof reservation.guest_details === "string"
        ? JSON.parse(reservation.guest_details)
        : reservation.guest_details;
    } catch {
      guest = null;
    }
  }

  const body = {
    amount_type: "CLOSE",
    amount: {
      total_amount: amount,
      currency,
    },
    reference: String(orderId),
    description: "Compra de pujas en Pujando",
    ...(guest?.email ? { payer_email: guest.email } : {}),
  };

  const { data } = await axios.post(`${BOLD_API_URL}/online/link/v1`, body, {
    headers: {
      Authorization: `x-api-key ${process.env.BOLD_IDENTITY_KEY}`,
      "Content-Type": "application/json",
    },
    timeout: 15000,
  });

  const payload = data?.payload || {};
  if (!payload.url) {
    const err = new Error("Bold no devolvió una URL de pago.");
    err.status = 502;
    throw err;
  }

  return {
    orderId,
    amount,
    currency,
    paymentLink: payload.payment_link || payload.link_id || null,
    url: payload.url,
  };
}

async function getPaymentLink(paymentLink) {
  if (!paymentLink) return null;
  const { data } = await axios.get(
    `${BOLD_API_URL}/online/link/v1/${encodeURIComponent(paymentLink)}`,
    {
      headers: { Authorization: `x-api-key ${process.env.BOLD_IDENTITY_KEY}` },
      timeout: 10000,
    }
  );
  return data?.payload || data || null;
}

async function getPaymentNotifications(paymentId) {
  const identityKey = process.env.BOLD_DATAPHONE_IDENTITY_KEY || process.env.BOLD_NOTIFICATION_IDENTITY_KEY;
  if (!identityKey) {
    const error = new Error("Falta BOLD_DATAPHONE_IDENTITY_KEY para consultar transacciones Bold.");
    error.status = 503;
    throw error;
  }
  const { data } = await axios.get(
    `${BOLD_API_URL}/payments/webhook/notifications/${encodeURIComponent(paymentId)}`,
    {
      headers: { Authorization: `x-api-key ${identityKey}` },
      timeout: 12000,
    }
  );
  return Array.isArray(data?.notifications) ? data.notifications : [];
}

function verifyWebhookSignature(rawBody, receivedSignature, secretKey = process.env.BOLD_WEBHOOK_SECRET || process.env.BOLD_SECRET_KEY) {
  if (!rawBody || !receivedSignature || !secretKey) return false;
  const bodyBuffer = Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(String(rawBody), "utf8");
  const bodyBase64 = bodyBuffer.toString("base64");
  const expectedHex = createHmac("sha256", String(secretKey)).update(bodyBase64).digest("hex");
  const receivedHex = String(receivedSignature).trim().toLowerCase();

  const expectedBuf = Buffer.from(expectedHex, "utf8");
  const receivedBuf = Buffer.from(receivedHex, "utf8");
  if (expectedBuf.length !== receivedBuf.length) return false;
  return timingSafeEqual(expectedBuf, receivedBuf);
}

function parseBoldEvent(rawBody) {
  const text = Buffer.isBuffer(rawBody) ? rawBody.toString("utf8") : String(rawBody || "");
  const event = JSON.parse(text);
  const data = event?.data || {};
  const orderId = data?.metadata?.reference || data?.metadata?.order_id || data?.reference ||
    data?.order_id || data?.orderId || event?.subject || null;
  const paymentId = data?.payment_id || event?.id || orderId || null;
  return {
    event,
    type: String(event?.type || ""),
    orderId: orderId ? String(orderId) : null,
    paymentId: paymentId ? String(paymentId) : null,
    data,
  };
}

module.exports = {
  boldEnabled,
  checkoutData,
  createPaymentLink,
  getPaymentLink,
  getPaymentNotifications,
  verifyWebhookSignature,
  parseBoldEvent,
};
