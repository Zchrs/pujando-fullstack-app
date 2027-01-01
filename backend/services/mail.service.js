const nodemailer = require("nodemailer");

function buildTransporter(overridePort) {
  const host = process.env.EMAIL_SERVER || "127.0.0.1";
  const port = Number(overridePort || process.env.EMAIL_SERVER_PORT || 1025);
  const secure = overridePort
    ? port === 465
    : (process.env.EMAIL_SECURE ? process.env.EMAIL_SECURE === "true" : port === 465);
  const useAuth =
    process.env.EMAIL_AUTH !== "false" &&
    Boolean(process.env.EMAIL_USER || process.env.EMAIL_SENDER_TO_VERIFY) &&
    Boolean(process.env.EMAIL_PASSWORD);

  const config = {
    host,
    port,
    secure,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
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
    const isDev = process.env.NODE_ENV !== "production";
    const connErr = ["ECONNREFUSED", "ECONNECTION", "ETIMEDOUT", "ESOCKET"].includes(err.code);
    const configuredPort = Number(process.env.EMAIL_SERVER_PORT || 1025);

    if (!isDev && connErr && configuredPort === 465) {
      try {
        console.warn(`[mail] Falló SMTP :465 (${err.code || err.message}), reintentando por :587 STARTTLS...`);
        const fallback587 = buildTransporter(587);
        return await fallback587.sendMail(payload);
      } catch (retryErr) {
        console.error("[mail] Error en reintento :587:", retryErr.code, retryErr.responseCode, retryErr.message);
        throw retryErr;
      }
    }

    if (!isDev || !connErr) {
      console.error("[mail] Error enviando correo:", err.code, err.responseCode, err.response || err.message);
      throw err;
    }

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
