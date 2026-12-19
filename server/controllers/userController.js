const asyncHandler = require('../utils/asyncHandler');
const userService = require('../services/userService');
const { validateProfileUpdate } = require('../validators/authValidator');
const { toUserDTO } = require('../utils/dto');

// @route GET /api/users/me  @access Private
const getProfile = (req, res) => {
  res.json({ success: true, data: toUserDTO(req.user, { withCreatedAt: true }) });
};

// @route PATCH /api/users/me  @access Private (name and phone only)
const updateProfile = asyncHandler(async (req, res) => {
  const user = await userService.updateProfile(req.user._id, validateProfileUpdate(req.body));
  res.json({ success: true, data: toUserDTO(user) });
});

// @route GET /api/users/admin/dashboard  @access Admin
const getDashboard = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await userService.dashboardStats() });
});

// @route GET /api/users/admin/users  @access Admin
const getAllUsers = asyncHandler(async (req, res) => {
  const users = await userService.listCustomers();
  res.json({ success: true, count: users.length, data: users });
});

module.exports = { getProfile, updateProfile, getDashboard, getAllUsers };
