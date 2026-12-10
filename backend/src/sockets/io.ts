import type { Server } from "socket.io";

let ioInstance: Server | null = null;

export const CHAT_ROOM = "group-chat";
export const STAFF_PRESENCE_ROOM = "staff-presence";
export const STAFF_NOTIFICATION_ROOM = "staff-notifications";
export const NOTIFICATION_NAMESPACE = "/notifications";

export function getUserRoom(userId: string): string {
  return `user:${userId}`;
}

export function setIO(io: Server): void {
  ioInstance = io;
}

export function getIO(): Server | null {
  return ioInstance;
}
