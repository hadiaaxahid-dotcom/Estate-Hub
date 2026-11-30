const Notification = require('../models/Notification');

const notifyUser = async (io, { user, title, message, type = 'system', link = '' }) => {
  const notification = await Notification.create({ user, title, message, type, link });
  const payload = notification.toObject();
  if (io) io.to(`user:${user}`).emit('notification:new', payload);
  return notification;
};

module.exports = notifyUser;
