let io;

export function setIO(nextIO) {
  io = nextIO;
}

export function emitToUser(userId, event, payload) {
  if (!io) return;
  io.to(`user:${userId}`).emit(event, payload);
}

export function disconnectUser(userId) {
  if (!io) return;
  const room = `user:${userId}`;
  io.to(room).emit("account:suspended", {});
  io.in(room).disconnectSockets(true);
}
