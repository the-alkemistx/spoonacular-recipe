const { createApp } = require("./app");
const { env } = require("./config/env");
const { testConnection } = require("./config/db");

async function start() {
  await testConnection();

  const app = createApp();

  const server = app.listen(env.port, () => {
    console.log(`Recipe Management System listening on port ${env.port}`);
  });

  server.on("error", (error) => {
    if (error.code === "EADDRINUSE") {
      console.error(`Port ${env.port} is already in use. Stop the process using that port or set a different DB_SERVER_PORT in your .env.`);
      process.exit(1);
    }
    throw error;
  });
}

start().catch((error) => {
  console.error("Failed to start server:", error);
  process.exit(1);
});

