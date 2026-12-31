const bcrypt = require("bcrypt");
const { pool } = require("../database/config");
const { sendMail } = require("../services/mail.service");

const normalizeEmail = (value) =>
  typeof value === "string" ? value.trim().toLowerCase() : value;

const sendCode = async (req, res) => {
  const email = normalizeEmail(req.body?.email);
  if (!email) {
    return res.status(400).json({ error: "El correo es requerido" });
  }
  const code = Math.floor(100000 + Math.random() * 900000).toString();

  try {
    await pool.execute(
      "INSERT INTO recovery_codes (email, code) VALUES (?, ?)",
      [email, code],
    );

    await sendMail({
      from: process.env.EMAIL_SENDER_TO_RECOVERY || "support@pujando.co",
      to: email,
      subject: "Tu código de recuperación de Pujando",
      text: `Tu código de recuperación de Pujando es: ${code}. Válido por 15 minutos. Si no solicitaste este código, ignora este mensaje.`,
      html: `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#0D0F12;padding:32px 16px;font-family:Arial,Helvetica,sans-serif;">
  <tr><td align="center">
    <table role="presentation" width="100%" style="max-width:520px;background-color:#181B20;border:1px solid #2A2E37;border-top:4px solid #FFC107;border-radius:16px;" cellpadding="0" cellspacing="0">
      <tr><td style="padding:36px 36px 8px 36px;text-align:center;">
        <div style="font-size:22px;font-weight:800;color:#FFFFFF;letter-spacing:-0.01em;">Pujando<span style="color:#FFC107;">.co</span></div>
      </td></tr>
      <tr><td style="padding:12px 36px 0 36px;text-align:center;">
        <div style="font-size:20px;font-weight:800;color:#FFFFFF;">Recupera tu contraseña</div>
        <p style="margin:12px 0 0 0;font-size:14px;line-height:1.6;color:#9CA3AF;">Usa el siguiente código para restablecer tu contraseña. Es válido por <span style="color:#EDEDEF;font-weight:700;">15 minutos</span>.</p>
      </td></tr>
      <tr><td style="padding:24px 36px 4px 36px;text-align:center;">
        <div style="display:inline-block;background-color:#121418;border:1px solid #2E333D;border-radius:12px;padding:16px 28px;">
          <span style="font-size:32px;font-weight:800;letter-spacing:0.35em;text-indent:0.35em;color:#FFC107;">${code}</span>
        </div>
      </td></tr>
      <tr><td style="padding:16px 36px 0 36px;text-align:center;">
        <p style="margin:0;font-size:13px;line-height:1.6;color:#9CA3AF;">Si no solicitaste este código, ignora este mensaje. Nunca compartas este código con nadie.</p>
      </td></tr>
      <tr><td style="padding:28px 36px 36px 36px;text-align:center;border-top:1px solid #262A33;">
        <p style="margin:0;font-size:12px;color:#71717A;">Pujando.co · Subastas en vivo</p>
      </td></tr>
    </table>
  </td></tr>
</table>`,
    });

    res.json({ success: true, message: "Código enviado" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error al enviar código" });
  }
};

const verifyCode = async (req, res) => {
  const email = normalizeEmail(req.body?.email);
  const code = String(req.body?.code ?? "").trim();

  try {
    // 🔴 Eliminar códigos vencidos para ese correo antes de verificar
    await pool.execute(
      `DELETE FROM recovery_codes 
       WHERE email = ? AND used = 0 AND TIMESTAMPDIFF(MINUTE, created_at, NOW()) > 15`,
      [email],
    );

    const [rows] = await pool.execute(
      `SELECT * FROM recovery_codes
       WHERE email = ? AND code = ? AND used = 0
       ORDER BY created_at DESC
       LIMIT 1`,
      [email, code],
    );

    if (rows.length === 0) {
      // Diagnóstico en servidor (sin filtrar el motivo al cliente):
      // permite distinguir código inexistente vs. expirado/usado.
      const [matches] = await pool.execute(
        `SELECT used, TIMESTAMPDIFF(MINUTE, created_at, NOW()) AS age_min
         FROM recovery_codes WHERE email = ? AND code = ? ORDER BY id DESC LIMIT 1`,
        [email, code],
      );
      const match = matches[0];
      const reason = !match
        ? "sin coincidencia para ese correo"
        : match.used
          ? "código ya usado"
          : `código expirado (${match.age_min} min)`;
      console.warn(
        `[recovery] verificación rechazada (${reason}) email=${email}`,
      );
      return res.status(400).json({ error: "Código inválido o ya usado" });
    }

    // ✅ Ya no se marca como usado aquí
    res.json({ success: true, message: "Código válido" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Código incorrecto" });
  }
};

const resetPassword = async (req, res) => {
  const email = normalizeEmail(req.body?.email);
  const { password } = req.body;

  try {
    // Verifica si hay un código válido reciente y no usado
    const [codes] = await pool.execute(
      `SELECT * FROM recovery_codes
       WHERE email = ? AND used = 0
       ORDER BY created_at DESC LIMIT 1`,
      [email],
    );

    if (codes.length === 0) {
      return res
        .status(400)
        .json({ error: "Código no válido para este usuario" });
    }

    const codeId = codes[0].id;
    const hash = await bcrypt.hash(password, 10);

    // Actualiza la contraseña en la tabla que corresponda al correo
    // (clientes en `users`, asesores en `advisors`)
    await pool.execute(`UPDATE users SET password = ? WHERE email = ?`, [
      hash,
      email,
    ]);
    await pool.execute(`UPDATE advisors SET password = ? WHERE email = ?`, [
      hash,
      email,
    ]);

    // Marca el código como usado
    await pool.execute(`UPDATE recovery_codes SET used = 1 WHERE id = ?`, [
      codeId,
    ]);

    res.json({ success: true, message: "Contraseña actualizada" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error al restablecer contraseña" });
  }
};

module.exports = {
  sendCode,
  verifyCode,
  resetPassword,
};
