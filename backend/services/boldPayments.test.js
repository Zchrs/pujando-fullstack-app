const test = require("node:test");
const assert = require("node:assert/strict");
const { createHmac } = require("crypto");
const { verifyWebhookSignature, parseBoldEvent } = require("./boldPayments");

function signPayload(rawBody, secret) {
  const b64 = Buffer.from(rawBody).toString("base64");
  return createHmac("sha256", secret).update(b64).digest("hex");
}

test("verifyWebhookSignature acepta firma HMAC-SHA256 válida sobre body en Base64", () => {
  const secret = "test_bold_secret_123";
  const rawBody = Buffer.from(
    JSON.stringify({
      id: "evt-1",
      type: "SALE_APPROVED",
      subject: "res-uuid-1",
      data: { payment_id: "pay-1", metadata: { reference: "res-uuid-1" } },
    })
  );
  const sig = signPayload(rawBody, secret);
  assert.equal(verifyWebhookSignature(rawBody, sig, secret), true);
  assert.equal(verifyWebhookSignature(rawBody, sig.toUpperCase(), secret), true);
});

test("verifyWebhookSignature rechaza firmas inválidas, vacías o cuerpos alterados", () => {
  const secret = "test_bold_secret_123";
  const rawBody = Buffer.from(JSON.stringify({ type: "SALE_APPROVED", subject: "res-1" }));
  const sig = signPayload(rawBody, secret);

  assert.equal(verifyWebhookSignature(rawBody, "0".repeat(64), secret), false);
  assert.equal(verifyWebhookSignature(rawBody, "", secret), false);
  assert.equal(verifyWebhookSignature(Buffer.from('{"type":"SALE_APPROVED","subject":"res-2"}'), sig, secret), false);
});

test("parseBoldEvent extrae type, orderId y paymentId desde metadata.reference, order_id o subject", () => {
  const evt1 = parseBoldEvent(
    Buffer.from(JSON.stringify({
      id: "evt-10",
      type: "SALE_APPROVED",
      subject: "fallback-ref",
      data: { payment_id: "pay-99", metadata: { reference: "order-abc" } },
    }))
  );
  assert.equal(evt1.type, "SALE_APPROVED");
  assert.equal(evt1.orderId, "order-abc");
  assert.equal(evt1.paymentId, "pay-99");

  const evt2 = parseBoldEvent(
    Buffer.from(JSON.stringify({
      id: "evt-11",
      type: "SALE_REJECTED",
      subject: "order-xyz",
      data: {},
    }))
  );
  assert.equal(evt2.type, "SALE_REJECTED");
  assert.equal(evt2.orderId, "order-xyz");
  assert.equal(evt2.paymentId, "evt-11");
});
