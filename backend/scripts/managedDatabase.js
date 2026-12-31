const { spawn, spawnSync } = require("child_process");
const fs = require("fs");
const path = require("path");
const mysql = require("mysql2/promise");
const { auctions } = require("../data/auctionsStore");

const root = path.join(__dirname, "..");
const dataDir = path.join(root, "DB", "data");
const port = Number(process.env.DB_PORT || 3307);
const options = {
  host: process.env.DB_HOST || "localhost",
  port, user: process.env.DB_USERNAME || "root",
  password: process.env.DB_PASSWORD || "", connectTimeout: 1500,
};
let child;
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

function binaries() {
  const base = process.env.XAMPP_MYSQL_DIR || "C:/xampp/mysql";
  const executable = process.env.MYSQLD_PATH ||
    (process.platform === "win32" && fs.existsSync(path.join(base, "bin", "mysqld.exe"))
      ? path.join(base, "bin", "mysqld.exe") : "mysqld");
  const installer = process.env.MYSQL_INSTALL_DB_PATH ||
    path.join(path.dirname(executable), process.platform === "win32" ? "mysql_install_db.exe" : "mariadb-install-db");
  return { executable, installer, basedir: path.dirname(path.dirname(executable)) };
}

async function connect() { return mysql.createConnection(options); }

async function initializeSchema(connection) {
  const [rows] = await connection.query("SELECT @@datadir AS directory");
  if (path.resolve(rows[0].directory).toLowerCase() !== path.resolve(dataDir).toLowerCase()) {
    throw new Error("El puerto está ocupado por otra instancia de MySQL.");
  }
  const database = process.env.DB_NAME || "gavic_db";
  await connection.query("CREATE DATABASE IF NOT EXISTS " + mysql.escapeId(database) + " CHARACTER SET utf8mb4");
  await connection.changeUser({ database });
  const schema = fs.readFileSync(path.join(root, "DB", "schema.sql"), "utf8");
  for (const statement of schema.split(";").map(s => s.trim()).filter(Boolean)) {
    await connection.query(statement);
  }
  const [quantityColumns] = await connection.query(
    "SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'auction_bid_reservations' AND COLUMN_NAME = 'quantity'"
  );
  if (!quantityColumns.length) {
    await connection.query("ALTER TABLE auction_bid_reservations ADD COLUMN quantity INT NOT NULL DEFAULT 1");
  }
  const [guestColumns] = await connection.query(
    "SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'auction_bid_reservations' AND COLUMN_NAME = 'guest_details'"
  );
  if (!guestColumns.length) await connection.query("ALTER TABLE auction_bid_reservations ADD COLUMN guest_details TEXT");
  const [resolvedColumns] = await connection.query(
    "SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'auction_bid_reservations' AND COLUMN_NAME = 'resolved_at'"
  );
  if (!resolvedColumns.length) await connection.query("ALTER TABLE auction_bid_reservations ADD COLUMN resolved_at DATETIME");
  const [highestColumns] = await connection.query(
    "SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'auction_bid_reservations' AND COLUMN_NAME = 'highest_bid'"
  );
  if (!highestColumns.length) {
    await connection.query("ALTER TABLE auction_bid_reservations ADD COLUMN highest_bid BIGINT");
    await connection.query("UPDATE auction_bid_reservations SET highest_bid = cost WHERE quantity = 1");
  }
  await require("./migrateBidSlots").migrateBidSlots(connection);
  const [idColumns] = await connection.query(
    "SELECT EXTRA FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'auctions' AND COLUMN_NAME = 'id'"
  );
  if (!idColumns[0]?.EXTRA.includes("auto_increment")) {
    await connection.query("ALTER TABLE auctions MODIFY id INT NOT NULL AUTO_INCREMENT");
  }
  for (const auction of auctions) {
    await connection.execute(
      "INSERT IGNORE INTO auctions (id, title, category, payload, numeric_price) VALUES (?, ?, ?, ?, ?)",
      [auction.id, auction.title, auction.category, JSON.stringify(auction), auction.numericPrice]
    );
  }
}

async function start() {
  let connection;
  try { connection = await connect(); }
  catch (error) {
    if (error.code !== "ECONNREFUSED") throw error;
  }
  if (connection) {
    try { await initializeSchema(connection); } finally { await connection.end(); }
    console.log("[dev] Base local disponible.");
    return;
  }
  if (!["localhost", "127.0.0.1", "::1"].includes(options.host)) {
    throw new Error("La base administrada requiere un host local.");
  }
  const { executable, installer, basedir } = binaries();
  if (!fs.existsSync(path.join(dataDir, "mysql"))) {
    fs.mkdirSync(dataDir, { recursive: true });
    console.log("[dev] Inicializando backend/DB/data...");
    const result = spawnSync(installer, ["--datadir=" + dataDir, "--port=" + port], {
      cwd: root, stdio: "inherit", windowsHide: true,
    });
    if (result.error || result.status !== 0) {
      throw new Error("No se pudo inicializar MySQL. Configura MYSQL_INSTALL_DB_PATH.");
    }
  }
  const args = ["--no-defaults", "--datadir=" + dataDir, "--port=" + port, "--console"];
  if (basedir !== ".") args.push("--basedir=" + basedir);
  if (process.platform === "win32") args.push("--standalone");
  child = spawn(executable, args, { cwd: root, windowsHide: true, stdio: "inherit" });
  let launchError;
  child.on("error", error => { launchError = error; });
  for (let i = 0; i < 60; i++) {
    if (launchError) throw launchError;
    if (child.exitCode !== null) throw new Error("MySQL terminó antes de iniciar.");
    try { connection = await connect(); }
    catch (error) {
      if (error.code !== "ECONNREFUSED") throw error;
      await delay(500);
      continue;
    }
    try { await initializeSchema(connection); } finally { await connection.end(); }
    console.log("[dev] Base local disponible en backend/DB.");
    return;
  }
  throw new Error("MySQL no respondió a tiempo.");
}

async function stop() {
  if (!child || child.exitCode !== null || !child.pid) return;
  try {
    const connection = await connect();
    const [rows] = await connection.query("SELECT @@datadir AS directory");
    if (path.resolve(rows[0].directory).toLowerCase() === path.resolve(dataDir).toLowerCase()) {
      await connection.query("SHUTDOWN");
    }
    await connection.end().catch(() => {});
  } catch {
    console.warn("[dev] No se pudo solicitar el cierre de la base local.");
  }
}
module.exports = { start, stop };
