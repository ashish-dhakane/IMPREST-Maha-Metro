const authService = require('../services/authService');
const notificationService = require('../services/notificationService');
const { asyncHandler } = require('../middlewares/errorHandler');

const successResponse = (data, message = '') => ({ success: true, data, message });
const errorResponse = (message) => ({ success: false, data: null, message });

const login = asyncHandler(async (req, res) => {

  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json(errorResponse('Email and password are required'));
  }

  const result = await authService.login(email, password);
  console.log("result",result);
  
  //  login notification
  // try {
  //   await notificationService.createNotification(
  //     result.user.userId,
  //     'Login Successful',
  //     `Welcome back, ${result.user.userName}!`,
  //     'login'
  //   );
  // } catch (notificationError) {
  //   // Don't fail login if notification fails
  //   console.warn('Failed to create login notification:', notificationError.message);
  // }

  res.json(successResponse(result, 'Login successful'));
});

const register = asyncHandler(async (req, res) => {
  const { email, password, userName, roleId, departmentId } = req.body;

  if (!email || !password || !userName ) {
    return res.status(400).json(errorResponse('All fields are required'));
  }

  const userData = {
    email,
    password,
    userName,
    roleId: roleId || 3, // Default to User role
    departmentId,
  };

  const result = await authService.register(userData);

  res.status(201).json(successResponse(result, 'User registered successfully'));
});

const getProfile = asyncHandler(async (req, res) => {
  const userId = req.user.userId;
  const profile = await authService.getProfile(userId);

  res.json(successResponse(profile, 'Profile retrieved successfully'));
});

module.exports = {
  login,
  register,
  getProfile,
};