const User = require('../models/User.model');
const { generateTokenPair, verifyRefreshToken } = require('../utils/jwt.utils');
const { sendSuccess } = require('../utils/response.utils');
const AppError = require('../utils/AppError');

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
};

/**
 * POST /api/auth/register
 */
const register = async (req, res, next) => {
  const { name, email, password, role, department, branch, designation } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return next(new AppError('An account with this email already exists.', 409));
  }

  const user = await User.create({
    name, email, password, role, department, branch, designation,
  });

  const { accessToken, refreshToken } = generateTokenPair(user);

  // Persist refresh token
  user.refreshToken = refreshToken;
  await user.save({ validateBeforeSave: false });

  res.cookie('refreshToken', refreshToken, {
    ...COOKIE_OPTIONS,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  sendSuccess(res, 201, 'Account created successfully', {
    user,
    accessToken,
  });
};

/**
 * POST /api/auth/login
 */
const login = async (req, res, next) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password +refreshToken');
  if (!user || !(await user.comparePassword(password))) {
    return next(new AppError('Invalid email or password.', 401));
  }

  if (user.status === 'inactive') {
    return next(new AppError('Your account has been deactivated. Contact your administrator.', 403));
  }

  const { accessToken, refreshToken } = generateTokenPair(user);
  user.refreshToken = refreshToken;
  await user.save({ validateBeforeSave: false });

  res.cookie('refreshToken', refreshToken, {
    ...COOKIE_OPTIONS,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  const userObj = user.toJSON();
  sendSuccess(res, 200, 'Logged in successfully', { user: userObj, accessToken });
};

/**
 * POST /api/auth/refresh
 */
const refresh = async (req, res, next) => {
  const token = req.cookies?.refreshToken || req.body?.refreshToken;

  if (!token) {
    return next(new AppError('No refresh token provided.', 401));
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(token);
  } catch {
    return next(new AppError('Invalid or expired refresh token. Please log in again.', 401));
  }

  const user = await User.findById(decoded.id).select('+refreshToken');
  if (!user || user.refreshToken !== token) {
    return next(new AppError('Refresh token has been revoked. Please log in again.', 401));
  }

  const { accessToken, refreshToken: newRefresh } = generateTokenPair(user);
  user.refreshToken = newRefresh;
  await user.save({ validateBeforeSave: false });

  res.cookie('refreshToken', newRefresh, {
    ...COOKIE_OPTIONS,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  sendSuccess(res, 200, 'Token refreshed', { accessToken });
};

/**
 * POST /api/auth/logout
 */
const logout = async (req, res) => {
  await User.findByIdAndUpdate(req.user.id, { refreshToken: null });
  res.clearCookie('refreshToken', COOKIE_OPTIONS);
  sendSuccess(res, 200, 'Logged out successfully');
};

/**
 * GET /api/auth/me
 */
const getMe = async (req, res) => {
  const user = await User.findById(req.user.id).populate('manager_id', 'name email');
  sendSuccess(res, 200, 'User profile fetched', { user });
};

module.exports = { register, login, refresh, logout, getMe };
