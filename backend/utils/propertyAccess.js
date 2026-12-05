const idOf = (value) => String(value && value._id ? value._id : value || '');

const canManageProperty = (user, property) => {
  if (!user || !property) return false;
  const role = String(user.role || '').toLowerCase();
  if (role === 'admin') return true;
  const userId = idOf(user.id || user._id);
  if (role === 'owner') return userId === idOf(property.owner);
  if (role === 'agent') return userId === idOf(property.agent);
  return false;
};

const getManagedPropertyFilter = (user) => {
  if (!user) return null;
  const role = String(user.role || '').toLowerCase();
  if (role === 'admin') return {};
  const userId = idOf(user.id || user._id);
  if (!userId) return null;
  if (role === 'owner') return { owner: userId };
  if (role === 'agent') return { agent: userId };
  return null;
};

module.exports = { canManageProperty, getManagedPropertyFilter };
