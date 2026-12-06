import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import User from '../models/User.js';

let ioInstance = null;

/**
 * Initialize Socket.IO with JWT handshake authentication and user/role rooms.
 * @param {import('http').Server} httpServer
 */
export function initSocketIO(httpServer) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: env.clientUrl,
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
      credentials: true,
    },
  });

  // Authenticate every socket connection via JWT
  ioInstance.use(async (socket, next) => {
    try {
      const authToken =
        socket.handshake.auth?.token ||
        (socket.handshake.headers?.authorization || '').replace(/^Bearer\s+/i, '');

      if (!authToken) {
        return next(new Error('Unauthorized: Missing socket JWT token'));
      }

      const decoded = jwt.verify(authToken, env.jwtSecret);
      const user = await User.findById(decoded.sub);
      if (!user || !user.isActive) {
        return next(new Error('Unauthorized: Account inactive or not found'));
      }

      socket.user = {
        _id: String(user._id),
        role: user.role,
        name: user.name,
      };
      return next();
    } catch (err) {
      return next(new Error('Unauthorized: Invalid or expired socket token'));
    }
  });

  ioInstance.on('connection', (socket) => {
    const { _id, role } = socket.user;
    socket.join(`user:${_id}`);
    socket.join(`role:${role}`);

    socket.emit('socket:ready', {
      userId: _id,
      role,
      connectedAt: new Date().toISOString(),
    });
  });

  return ioInstance;
}

export function getIO() {
  return ioInstance;
}

/**
 * Emit an event safely to a specific user's room.
 */
export function emitToUser(userId, event, payload) {
  if (!ioInstance || !userId) return;
  ioInstance.to(`user:${String(userId)}`).emit(event, payload);
}

/**
 * Emit an event safely to all connected sockets of a role.
 */
export function emitToRole(role, event, payload) {
  if (!ioInstance || !role) return;
  ioInstance.to(`role:${role}`).emit(event, payload);
}
