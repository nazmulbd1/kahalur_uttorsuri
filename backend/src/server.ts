import http from "http";
import app from "./app";
import { connectDatabase, disconnectDatabase } from "./config/db";
import { env } from "./config/env";
import { initChatSocket } from "./sockets/chat.socket";
import { initNotificationSocket } from "./sockets/notification.socket";
import { sendPendingDeletionRemindersIfDue } from "./services/accountDeletion.service";

let server: http.Server | null = null;

/**
 * Render free tier এ server 15 মিনিট inactive থাকলে sleep করে।
 * Production এ প্রতি 14 মিনিটে নিজের /health endpoint ping করে
 * server কে জাগিয়ে রাখা হয়।
 */
function startKeepAlivePing() {
  if (!env.IS_PROD) return;

  const PING_INTERVAL_MS = 14 * 60 * 1000; // 14 মিনিট
  const selfUrl = `${env.SERVER_URL}/health`;
  const protocol = selfUrl.startsWith("https") ? "https" : "http";

  setInterval(() => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require(protocol) as typeof import("http");
    const req = mod.get(selfUrl, (res) => {
      res.resume(); // body consume না করলে connection leak হয়
      console.log(`[keep-alive] ping → ${selfUrl} (${res.statusCode})`);
    });
    req.on("error", (err: Error) => {
      console.warn(`[keep-alive] ping failed: ${err.message}`);
    });
    req.setTimeout(10_000, () => {
      req.destroy();
      console.warn("[keep-alive] ping timed out");
    });
  }, PING_INTERVAL_MS).unref();

  console.log(`[keep-alive] self-ping চালু: প্রতি 14 মিনিটে → ${selfUrl}`);
}

async function bootstrap() {
  await connectDatabase();

  server = http.createServer(app);
  const io = initChatSocket(server);
  initNotificationSocket(io);

  // কনফিগারযোগ্য রিমাইন্ডার: দিনে একবার পেন্ডিং ডিলিট অনুরোধ পরীক্ষা (অটো-ডিলিট ছাড়া)
  const ONE_DAY_MS = 24 * 60 * 60 * 1000;
  setInterval(() => {
    void sendPendingDeletionRemindersIfDue().catch(() => undefined);
  }, ONE_DAY_MS).unref();

  // Render free tier cold start প্রতিরোধে self-ping
  startKeepAlivePing();

  server.listen(env.PORT, () => {
    console.log(
      `সার্ভার চলছে: http://localhost:${env.PORT} (${env.NODE_ENV})`
    );
    console.log(`API ডকুমেন্টেশন: http://localhost:${env.PORT}/api-docs`);
  });
}

async function shutdown(signal: string) {
  console.log(`\n${signal} সিগন্যাল পাওয়া গেছে, সার্ভার বন্ধ হচ্ছে...`);
  if (server) {
    server.close(async () => {
      await disconnectDatabase();
      console.log("সার্ভার ও ডাটাবেস সংযোগ নিরাপদভাবে বন্ধ হয়েছে");
      process.exit(0);
    });
  } else {
    process.exit(0);
  }
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

process.on("unhandledRejection", (reason) => {
  console.error("Unhandled Rejection:", reason);
  shutdown("unhandledRejection");
});

process.on("uncaughtException", (err) => {
  console.error("Uncaught Exception:", err);
  process.exit(1);
});

bootstrap().catch((err) => {
  console.error("সার্ভার চালু করতে ব্যর্থ হয়েছে:", err);
  process.exit(1);
});
