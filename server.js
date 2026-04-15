/* Custom Next.js server with Socket.IO (for local+docker)
   - Dev: npm run dev:ws
   - Prod: npm run build && npm run start:ws
*/
const http = require("http");
const next = require("next");
const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const { PrismaClient } = require("@prisma/client");

const dev = process.env.NODE_ENV !== "production";
const port = parseInt(process.env.PORT || "3000", 10);

const app = next({ dev, hostname: "0.0.0.0", port });
const handle = app.getRequestHandler();

function getCookie(headers, name) {
  const raw = headers.cookie || "";
  const parts = raw.split(";").map(s => s.trim());
  for (const p of parts) {
    if (p.startsWith(name + "=")) return decodeURIComponent(p.slice(name.length + 1));
  }
  return null;
}

function verify(token) {
  try {
    const secret = process.env.JWT_SECRET;
    if (!secret) return null;
    return jwt.verify(token, secret, { algorithms: ["HS256"] });
  } catch {
    return null;
  }
}

async function main() {
  await app.prepare();
  const prisma = new PrismaClient();

  const server = http.createServer((req, res) => handle(req, res));

  const io = new Server(server, {
    cors: {
      origin: true,
      credentials: true,
    },
  });

  io.use(async (socket, nextFn) => {
    const token = getCookie(socket.request.headers, "gc_session");
    if (!token) return nextFn(new Error("unauthorized"));
    const payload = verify(token);
    if (!payload) return nextFn(new Error("unauthorized"));
    socket.data.session = payload;

    // auto-join member rooms
    try {
      const members = await prisma.chatRoomMember.findMany({
        where: { userId: payload.userId },
        select: { roomId: true },
      });
      for (const m of members) socket.join(m.roomId);
    } catch (e) {
      // ignore
    }

    return nextFn();
  });

  io.on("connection", (socket) => {
    const session = socket.data.session;

    socket.on("joinRoom", async (roomId) => {
      if (!roomId) return;
      const ok = await prisma.chatRoomMember.findFirst({
        where: { roomId, userId: session.userId },
      });
      if (ok) socket.join(roomId);
    });

    socket.on("leaveRoom", async (roomId) => {
      if (!roomId) return;
      socket.leave(roomId);
    });

    socket.on("sendMessage", async ({ roomId, body }) => {
      if (!roomId || !body) return;
      const member = await prisma.chatRoomMember.findFirst({
        where: { roomId, userId: session.userId },
      });
      if (!member) return;

      const msg = await prisma.chatMessage.create({
        data: { roomId, senderId: session.userId, body: String(body).slice(0, 2000) },
      });

      io.to(roomId).emit("newMessage", {
        id: msg.id,
        roomId: msg.roomId,
        senderId: msg.senderId,
        body: msg.body,
        createdAt: msg.createdAt,
      });
    });
  });

  server.listen(port, () => {
    console.log(`> Ready on http://localhost:${port}  (ws enabled)`);
  });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
