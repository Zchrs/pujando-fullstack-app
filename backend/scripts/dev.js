const { spawn } = require("child_process");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env.development") });
process.env.DB_PORT = process.env.DB_PORT || "3307";
process.env.PROJECT_DATABASE = "1";
const database = require("./managedDatabase");

let server;
let stopping = false;
async function stop(code) {
  if (stopping) return;
  stopping = true;
  if (server && server.exitCode === null) server.kill();
  await database.stop();
  process.exit(code);
}
process.on("SIGINT", () => { void stop(0); });
process.on("SIGTERM", () => { void stop(0); });

async function main() {
  await database.start();
  if (stopping) return;
  server = spawn(process.execPath, [require.resolve("nodemon/bin/nodemon.js"), "--ignore", "DB/data/**", "index.js"], {
    cwd: path.join(__dirname, ".."), stdio: "inherit", windowsHide: true,
    env: process.env,
  });
  server.on("error", error => {
    console.error("[dev] " + error.message);
    void stop(1);
  });
  server.on("exit", code => { void stop(code || 0); });
}
main().catch(error => {
  console.error("[dev] " + error.message);
  void stop(1);
});
