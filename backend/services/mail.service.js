const nodemailer = require("nodemailer");

function buildTransporter() {
  const host = process.env.EMAIL_SERVER || "127.0.0.1";
  const port = Number(process.env.EMAIL_SERVER_PORT || 1025);
  const secure = process.env.EMAIL_SECURE === "true" || port === 465;
  const useAuth =
    process.env.EMAIL_AUTH !== "false" &&
    Boolean(process.env.EMAIL_USER || process.env.EMAIL_SENDER_TO_VERIFY) &&
    Boolean(process.env.EMAIL_PASSWORD);

  const config = {
    host,
    port,
    secure,
    tls: { rejectUnauthorized: false },
  };

  if (useAuth) {
    config.auth = {
      user: process.env.EMAIL_USER || process.env.EMAIL_SENDER_TO_VERIFY,
      pass: process.env.EMAIL_PASSWORD,
    };
  }

  return nodemailer.createTransport(config);
}

async function sendMail({ to, subject, html, text, from }) {
  const transporter = buildTransporter();
  const sender =
    from ||
    process.env.EMAIL_FROM ||
    `"Pujando" <${process.env.EMAIL_SENDER_TO_VERIFY || "noreply@pujando.co"}>`;

  const payload = {
    from: sender,
    to,
    subject,
    html,
    ...(text ? { text } : {}),
  };

  try {
    return await transporter.sendMail(payload);
  } catch (err) {
    // En desarrollo suele no haber un SMTP local (p. ej. Mailpit en :1025):
    // en vez de tumbar el flujo, se simula el envío y el correo (con el
    // código) queda en la consola del backend. En producción se relanza.
    const isDev = process.env.NODE_ENV !== "production";
    const connErr = ["ECONNREFUSED", "ECONNECTION", "ETIMEDOUT", "ESOCKET"].includes(err.code);
    if (!isDev || !connErr) throw err;

    console.warn(
      `[mail] SMTP ${process.env.EMAIL_SERVER || "127.0.0.1"}:${process.env.EMAIL_SERVER_PORT || 1025} no disponible (${err.code}). Modo dev: correo simulado ->`
    );
    const fallback = nodemailer.createTransport({ jsonTransport: true });
    const info = await fallback.sendMail(payload);
    console.log("[mail:dev] to:", to, "| subject:", subject, "| text:", text || html);
    return info;
  }
}

module.exports = { buildTransporter, sendMail };
