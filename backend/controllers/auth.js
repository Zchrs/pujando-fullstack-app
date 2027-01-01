const {response} = require("express");
const bcrypt = require('bcrypt');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const mysqls = require("mysql2/promise");
const { sendMail } = require("../services/mail.service");
const { v4: uuidv4 } = require('uuid');
const { publish } = require("../services/workspaceEvents");


async function sendVerificationEmail({ id, name, email, verificationToken }) {
  const frontBase = (process.env.VITE_APP_FRONT_URL || "http://localhost:5173/").replace(/\/+$/, "");
  const verifyUrl = `${frontBase}/#/clients/account/verify/${id}/${verificationToken}`;

  await sendMail({
    to: email,
    subject: "Verifica tu correo electrónico - Pujando.co",
    text: `Hola ${name}, verifica tu correo en Pujando.co abriendo este enlace: ${verifyUrl}`,
    html: `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#0D0F12;padding:32px 16px;font-family:Arial,Helvetica,sans-serif;">
  <tr><td align="center">
    <table role="presentation" width="100%" style="max-width:520px;background-color:#181B20;border:1px solid #2A2E37;border-top:4px solid #FFC107;border-radius:16px;" cellpadding="0" cellspacing="0">
      <tr><td style="padding:36px 36px 8px 36px;text-align:center;">
        <div style="font-size:22px;font-weight:800;color:#FFFFFF;letter-spacing:-0.01em;">Pujando<span style="color:#FFC107;">.co</span></div>
      </td></tr>
      <tr><td style="padding:12px 36px 0 36px;text-align:center;">
        <div style="font-size:20px;font-weight:800;color:#FFFFFF;">Verifica tu correo electrónico</div>
        <p style="margin:12px 0 0 0;font-size:14px;line-height:1.6;color:#9CA3AF;">Hola <span style="color:#EDEDEF;font-weight:700;">${name}</span>, confirma tu dirección de correo para activar tu cuenta y empezar a pujar.</p>
      </td></tr>
      <tr><td style="padding:26px 36px 8px 36px;text-align:center;">
        <a href="${verifyUrl}" style="display:inline-block;background-color:#FFC107;color:#111318;font-size:15px;font-weight:800;text-decoration:none;padding:14px 30px;border-radius:10px;">Verificar mi correo</a>
      </td></tr>
      <tr><td style="padding:16px 36px 24px 36px;text-align:center;">
        <p style="margin:0 0 8px 0;font-size:12px;line-height:1.6;color:#9CA3AF;">Si el botón no funciona, copia y pega este enlace en tu navegador:</p>
        <p style="margin:0;font-size:12px;line-height:1.5;word-break:break-all;"><a href="${verifyUrl}" style="color:#FFC107;text-decoration:underline;">${verifyUrl}</a></p>
      </td></tr>
      <tr><td style="padding:24px 36px 32px 36px;text-align:center;border-top:1px solid #262A33;">
        <p style="margin:0;font-size:12px;color:#71717A;">Pujando.co · Subastas en vivo</p>
      </td></tr>
    </table>
  </td></tr>
</table>`,
  });
}

// Crear usuarios
const createUser = async (req, res) => {
  // Genera ambos identificadores al inicio
  const userId = uuidv4(); // ID único para el usuario
  const verificationToken = crypto.randomBytes(32).toString('hex'); // Token para verificación
  let connection;

  try {
    connection = await mysqls.createConnection({
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USERNAME,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
    });

    // Hashea la contraseña
    const hashedPassword = await bcrypt.hash(req.body.password, 10);

    await connection.beginTransaction();

    // Inserta el usuario con AMBOS identificadores
    const [result] = await connection.execute(
      `INSERT INTO users (
        id, country, name, lastname, state, city, phone,
        email, address, role, password, verificationToken
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        req.body.country || null,
        req.body.name,
        req.body.lastname,
        req.body.state || null,
        req.body.city || null,
        req.body.phone,
        req.body.email,
        req.body.address || null,
        "user",
        hashedPassword,
        verificationToken
      ]
    );

    if (result.affectedRows > 0) {
      try {
        await sendVerificationEmail({
          id: userId,
          name: req.body.name,
          email: req.body.email,
          verificationToken,
        });
      } catch (mailErr) {
        await connection.rollback();
        console.error("Error enviando correo de verificación:", mailErr.code, mailErr.response || mailErr.message);
        return res.status(502).json({
          ok: false,
          emailSent: false,
          error: `No se pudo enviar el correo de verificación: ${mailErr.message}`,
          msg: `No se pudo enviar el correo de verificación: ${mailErr.message}`,
        });
      }

      await connection.commit();
      await publish(req, [{ audience: "admin", kind: "user", title: "Nuevo cliente registrado", message: req.body.name + " " + req.body.lastname }]);
      
      res.status(201).json({
        id: userId,
        emailSent: true,
        message: 'Usuario registrado. Por favor verifica tu correo.',
      });
    }
  } catch (error) {
    if (connection) await connection.rollback().catch(() => {});
    console.error('Error en createUser:', error);
    res.status(500).json({ 
      error: "Error en el servidor",
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  } finally {
    if (connection) await connection.end().catch(() => {});
  }
};

const verifyUser = async (req, res) => {
  const { token } = req.params;
  let connection;

  try {
    connection = await mysqls.createConnection({
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USERNAME,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
    });
    const [rows] = await connection.query(
      'SELECT * FROM users WHERE verificationToken = ?',
      [token]
    );

    if (rows.length === 0) {
      const [verified] = await connection.query('SELECT id FROM users WHERE id = ? AND isVerified = 1', [token]);
      if (verified.length) return res.status(200).json({ success: true, message: 'El correo ya está verificado' });
      return res.status(400).json({ success: false, message: 'Token inválido o expirado.' });
    }

    await connection.query(
      'UPDATE users SET isVerified = 1, verificationToken = NULL WHERE verificationToken = ?',
      [token]
    );

    await publish(req, [{ audience: "admin", kind: "user", title: "Cliente verificado", message: rows[0].name + " " + rows[0].lastname }]);
    res.status(200).json({ success: true, message: 'Correo verificado exitosamente.' });
  } catch (error) {
    console.error('Error verifying user:', error);
    res.status(500).json({ message: 'Internal server error.' });
  } finally {
    if (connection) await connection.end().catch(() => {});
  }
};

const loginUser = async (req, res) => {
  let connection;
  try {
    connection = await mysqls.createConnection({
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USERNAME,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
    });

    const { email, password } = req.body;
    const findUserQuery = "SELECT * FROM users WHERE email = ?";
    const [results] = await connection.query(findUserQuery, [email]);

    if (results.length === 0) {
      console.log("Usuario y/o contraseña incorrecto.");
      return res.status(400).json({ error: "Usuario y/o contraseña incorrecta." });
    }

    const user = results[0];

    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) {
      console.log("Contraseña incorrecta.");
      return res.status(400).json({ error: "Contraseña incorrecta." });
    }

    if (!user.isVerified) {
      return res.status(403).json({
        ok: false,
        unverified: true,
        error: "Debes verificar tu correo electrónico antes de iniciar sesión.",
        msg: "Debes verificar tu correo electrónico antes de iniciar sesión.",
      });
    }

    const role = 'user';
    const generateJwt = (id, name, lastname, email, role) => {
      const payload = { id, email, name, lastname, role };
      const secretKey = process.env.SECRET_JWT_SEED;
      const options = { expiresIn: '2h' };
      return jwt.sign(payload, secretKey, options);
    };

    const { id, name, lastname, city, phone, address } = user;
    const token = generateJwt(id, name, lastname, email, role);

    res.json({
      ok: true,
      msg: "Login successful",
      user: {
        id,
        name,
        lastname,
        city,
        phone,
        email,
        address,
        isVerified: true,
        role,
        token,
      },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      ok: false,
      msg: "Please contact the administrator",
    });
  } finally {
    if (connection) await connection.end().catch(() => {});
  }
};

// const renewToken = async (req, res) => {
//   const role = 'user';
//   const user = req;
//   const { id, name, lastname, city, phone, email, address } = user;
//   // console.log(id, name, email, 'require desde renew');
//   const generateJwt = (id, name, lastname, email, role) => {
//     const payload = {
//       id,
//       name,
//       lastname,
//       city,
//       phone,
//       email,
//       address,
//       role
//     };
//     const secretKey = process.env.SECRET_JWT_SEED;
//     const options = {
//       expiresIn: '2h' 
//     };
//     const token = jwt.sign(payload, secretKey, options);
//     return token;
//   };

//   const token = generateJwt( id, name, lastname, email, role );

//   res.json({
//     ok: true,
//     id,
//     name,
//     lastname,
//     city,
//     phone,
//     email,
//     address,
//     role,
//     token
//   });
// };

const renewToken = async (req, res) => {
  const role = "user";
  const { id } = req;
  let connection;

  try {
    connection = await mysqls.createConnection({
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USERNAME,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
    });

    const [rows] = await connection.query("SELECT * FROM users WHERE id = ?", [id]);

    if (rows.length === 0) {
      return res.status(404).json({ ok: false, msg: "Usuario no encontrado" });
    }

    const user = rows[0];
    if (!user.isVerified) {
      return res.status(403).json({
        ok: false,
        unverified: true,
        msg: "Debes verificar tu correo electrónico antes de ingresar.",
      });
    }

    const { name, lastname, email, address, phone, city } = user;

    const generateJwtAdv = (id, name, lastname, email, role) => {
      const payload = { id, name, lastname, email, role };
      const secretKey = process.env.SECRET_JWT_SEED;
      const options = { expiresIn: "2h" };
      return jwt.sign(payload, secretKey, options);
    };

    const token = generateJwtAdv(id, name, lastname, email, role);

    res.json({
      ok: true,
      id,
      name,
      lastname,
      email,
      address,
      phone,
      city,
      isVerified: true,
      role,
      token
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, msg: "Error renovando el token" });
  } finally {
    if (connection) await connection.end().catch(() => {});
  }
};

const verifyEmail = async (req, res) => {
  const { token } = req.params; // Obtiene el token de la URL

  try {
    // 1. Conecta a la base de datos
    const connection = await mysqls.createConnection({
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USERNAME,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
    });

    // 2. Busca al usuario con el token de verificación
    const [users] = await connection.execute(
      'SELECT * FROM users WHERE verificationToken = ?',
      [token]
    );

    if (users.length === 0) {
      await connection.end();
      return res.status(400).json({ error: 'Token inválido o expirado' });
    }

    const user = users[0];

    // 3. Si el usuario ya está verificado
    if (user.isVerified) {
      await connection.end();
      return res.status(200).json({ success: true, message: 'El correo ya está verificado' });
    }

    // 4. Actualiza el usuario como verificado y limpia el token
    await connection.execute(
      'UPDATE users SET isVerified = true, verificationToken = NULL WHERE id = ?',
      [user.id]
    );

    await connection.end();

    // 5. Respuesta exitosa
    await publish(req, [{ audience: "admin", kind: "user", title: "Cliente verificado", message: user.name + " " + user.lastname }]);
    res.status(200).json({ 
      success: true,
      message: 'Correo verificado exitosamente' 
    });

  } catch (error) {
    console.error('Error en verifyEmail:', error);
    res.status(500).json({ error: 'Error al verificar el correo' });
  }
};

async function getVerificationToken(userId) {
  let connection;
  try {
    // Crea una conexión a la base de datos
    connection = await mysqls.createConnection({
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USERNAME,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
    });

    console.log('Buscando token para usuario ID:', userId);

    // Realiza la consulta para obtener el token
    const [userRows] = await connection.execute(
      'SELECT id, verificationToken FROM users WHERE id = ?', 
      [userId]
    );

    // Verifica si se encontró el usuario
    if (userRows.length === 0) {
      console.log('No se encontró usuario con ID:', userId);
      return null; // Mejor que retornar array vacío para distinguir "no encontrado" de "error"
    }

    const userData = userRows[0];
    console.log('Datos encontrados:', userData);

    return {
      id: userData.id,
      token: userData.verificationToken
    };

  } catch (error) {
    console.error('Error al obtener el token:', error);
    throw error;
  } finally {
    if (connection) {
      await connection.end();
      console.log('Conexión cerrada');
    }
  }
}

const updateProfile = async (req, res) => {
  const { id } = req;
  const name = String(req.body.name || "").trim();
  const lastname = String(req.body.lastname || "").trim();
  const phone = String(req.body.phone || "").trim();
  const email = String(req.body.email || "").trim().toLowerCase();
  const city = String(req.body.city || "").trim();
  const address = String(req.body.address || "").trim();
  const newPassword = String(req.body.password || "");
  const currentPassword = String(req.body.currentPassword || "");

  if (!name || !lastname || !email || !phone) {
    return res.status(400).json({ ok: false, msg: "Nombre, apellido, correo y teléfono son obligatorios." });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ ok: false, msg: "Ingresa un correo electrónico válido." });
  }
  if (newPassword && newPassword.length < 7) {
    return res.status(400).json({ ok: false, msg: "La nueva contraseña debe tener al menos 7 caracteres." });
  }
  if (!currentPassword) {
    return res.status(400).json({ ok: false, msg: "Ingresa tu contraseña actual para guardar los cambios." });
  }

  let connection;
  try {
    connection = await mysqls.createConnection({
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USERNAME,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
    });

    const [existing] = await connection.execute("SELECT id, password FROM users WHERE id = ?", [id]);
    if (!existing.length) {
      return res.status(404).json({ ok: false, msg: "Usuario no encontrado." });
    }
    const passwordMatches = await bcrypt.compare(currentPassword, existing[0].password || "");
    if (!passwordMatches) {
      return res.status(401).json({ ok: false, msg: "La contraseña actual es incorrecta." });
    }

    const [emailClash] = await connection.execute("SELECT id FROM users WHERE email = ? AND id <> ?", [email, id]);
    if (emailClash.length) {
      return res.status(409).json({ ok: false, msg: "Ese correo ya está registrado por otro usuario." });
    }

    if (newPassword) {
      const hashedPassword = await bcrypt.hash(newPassword, 10);
      await connection.execute(
        "UPDATE users SET name = ?, lastname = ?, phone = ?, email = ?, city = ?, address = ?, password = ? WHERE id = ?",
        [name, lastname, phone, email, city, address, hashedPassword, id]
      );
    } else {
      await connection.execute(
        "UPDATE users SET name = ?, lastname = ?, phone = ?, email = ?, city = ?, address = ? WHERE id = ?",
        [name, lastname, phone, email, city, address, id]
      );
    }

    const role = "user";
    const token = jwt.sign(
      { id, name, lastname, email, role },
      process.env.SECRET_JWT_SEED,
      { expiresIn: "2h" }
    );

    await publish(req);

    res.json({
      ok: true,
      msg: "Perfil actualizado correctamente.",
      id,
      name,
      lastname,
      email,
      phone,
      city,
      address,
      role,
      token,
    });
  } catch (error) {
    console.error("Error actualizando perfil:", error);
    res.status(500).json({ ok: false, msg: "No se pudo actualizar el perfil." });
  } finally {
    if (connection) await connection.end();
  }
};

module.exports = {
  createUser,
  loginUser,
  verifyEmail,
  verifyUser,
  getVerificationToken,
  renewToken,
  updateProfile
};
