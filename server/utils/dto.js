// Data Transfer Objects: the exact shape sent to clients, so internal fields (password hash, __v) never leak.
const toUserDTO = (user, { withCreatedAt = false } = {}) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  ...(withCreatedAt && { createdAt: user.createdAt }),
});

module.exports = { toUserDTO };
