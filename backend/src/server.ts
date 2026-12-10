import http from "http";
import app from "./app";
import { connectDatabase, disconnectDatabase } from "./config/db";
import { env } from "./config/env";
import { initChatSocket } from "./sockets/chat.socket";
import { initNotificationSocket } from "./sockets/notification.socket";
import { sendPendingDeletionRemindersIfDue } from "./services/accountDeletion.service";

let server: http.Server | null = null;

async function bootstrap() {
  await connectDatabase();

  server = http.createServer(app);
  const io = initChatSocket(server);
  initNotificationSocket(io);

  // কনফিগারযোগ্য রিমাইন্ডার: দিনে একবার পেন্ডিং ডিলিট অনুরোধ পরীক্ষা (অটো-ডিলিট ছাড়া)
  const ONE_DAY_MS = 24 * 60 * 60 * 1000;
  setInterval(() => {
    void sendPendingDeletionRemindersIfDue().catch(() => undefined);
  }, ONE_DAY_MS).unref();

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
