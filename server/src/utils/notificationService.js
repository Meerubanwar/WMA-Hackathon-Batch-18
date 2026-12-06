import Notification from '../models/Notification.js';
import { emitToUser } from '../sockets/socketHandler.js';

/**
 * Persist a notification in MongoDB and emit it in real time via Socket.IO
 * along with the recipient's updated unread count.
 */
export async function createAndEmitNotification({
  recipient,
  type,
  title,
  message,
  booking = null,
}) {
  const notification = await Notification.create({
    recipient,
    type,
    title,
    message,
    booking,
  });

  const unreadCount = await Notification.countDocuments({
    recipient,
    isRead: false,
  });

  emitToUser(recipient, 'notification:new', {
    notification,
    unreadCount,
  });

  return notification;
}
