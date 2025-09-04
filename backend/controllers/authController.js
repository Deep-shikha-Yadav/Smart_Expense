const User = require('../models/User');
const { generateToken, generateResetToken, hashToken } = require('../config/jwt');
const { sendWelcomeEmail, sendPasswordResetEmail } = require('../services/emailService');
const { formatUserForAPI, formatSuccessResponse, formatErrorResponse } = require('../utils/formatters');
const { HTTP_STATUS, ERROR_MESSAGES, SUCCESS_MESSAGES } = require('../utils/constants');
const { asyncHandler } = require('../middleware/errorHandler');

// Register new user
// Register new user
const register = asyncHandler(async (req, res) => {
  let { fullName, email, phoneNumber, password, selectedCategories } = req.body;

  // 🔍 Fix for Postman/URL-encoded parsing issue
  if (selectedCategories && !Array.isArray(selectedCategories)) {
    selectedCategories = Object.values(selectedCategories);
  }

  console.log("Received categories:", selectedCategories);

  // Check if user already exists
  const existingUser = await User.findOne({ 
    $or: [{ email }, { phoneNumber }] 
  });
  
  if (existingUser) {
    const message = existingUser.email === email ? 
      ERROR_MESSAGES.EMAIL_ALREADY_EXISTS : 
      ERROR_MESSAGES.PHONE_ALREADY_EXISTS;
    
    return res.status(HTTP_STATUS.CONFLICT).json(
      formatErrorResponse(message, [], 'USER_EXISTS')
    );
  }

  // Create new user
  const user = await User.create({
    fullName,
    email,
    phoneNumber,
    password,
    selectedCategories,
    isEmailVerified: false
  });

  // Generate JWT token
  const token = generateToken({
    userId: user._id,
    email: user.email,
    subscriptionType: user.subscriptionType
  });

  // Send welcome email (don't block response)
  sendWelcomeEmail(user.email, user.fullName).catch(err => 
    console.error('Welcome email failed:', err.message)
  );

  res.status(HTTP_STATUS.CREATED).json(
    formatSuccessResponse({
      token,
      user: formatUserForAPI(user)
    }, SUCCESS_MESSAGES.REGISTRATION_SUCCESS)
  );
});


// Login user
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // Find user and include password for comparison
  const user = await User.findOne({ email }).select('+password');
  
  if (!user || !(await user.comparePassword(password))) {
    return res.status(HTTP_STATUS.UNAUTHORIZED).json(
      formatErrorResponse(ERROR_MESSAGES.INVALID_CREDENTIALS, [], 'INVALID_CREDENTIALS')
    );
  }

  // Update last login
  user.lastLoginAt = new Date();
  await user.save();

  // Generate JWT token
  const token = generateToken({
    userId: user._id,
    email: user.email,
    subscriptionType: user.subscriptionType
  });

  res.status(HTTP_STATUS.OK).json(
    formatSuccessResponse({
      token,
      user: formatUserForAPI(user)
    }, SUCCESS_MESSAGES.LOGIN_SUCCESS)
  );
});

// Get current user profile
const getProfile = asyncHandler(async (req, res) => {
  res.status(HTTP_STATUS.OK).json(
    formatSuccessResponse(formatUserForAPI(req.user), 'Profile retrieved successfully')
  );
});

// Update user profile
const updateProfile = asyncHandler(async (req, res) => {
  const updates = {};
  const allowedFields = ['fullName', 'phoneNumber', 'selectedCategories', 'language', 'emailNotifications'];
  
  allowedFields.forEach(field => {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  });

  const user = await User.findByIdAndUpdate(
    req.user._id,
    updates,
    { new: true, runValidators: true }
  );

  res.status(HTTP_STATUS.OK).json(
    formatSuccessResponse(formatUserForAPI(user), SUCCESS_MESSAGES.PROFILE_UPDATED)
  );
});

// Request password reset
const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  
  const user = await User.findOne({ email });
  if (!user) {
    return res.status(HTTP_STATUS.NOT_FOUND).json(
      formatErrorResponse(ERROR_MESSAGES.USER_NOT_FOUND, [], 'USER_NOT_FOUND')
    );
  }

  // Generate reset token
  const { token, hashedToken, expires } = generateResetToken();
  
  user.passwordResetToken = hashedToken;
  user.passwordResetExpires = expires;
  await user.save();

  // Send reset email
  try {
    await sendPasswordResetEmail(user.email, user.fullName, token);
    
    res.status(HTTP_STATUS.OK).json(
      formatSuccessResponse(null, SUCCESS_MESSAGES.PASSWORD_RESET_SENT)
    );
  } catch (error) {
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save();
    
    throw new Error('Email could not be sent');
  }
});

// Reset password with token
const resetPassword = asyncHandler(async (req, res) => {
  const { token, newPassword } = req.body;
  
  // Hash token to compare with database
  const hashedToken = hashToken(token);
  
  const user = await User.findOne({
    passwordResetToken: hashedToken,
    passwordResetExpires: { $gt: Date.now() }
  });

  if (!user) {
    return res.status(HTTP_STATUS.BAD_REQUEST).json(
      formatErrorResponse('Token is invalid or has expired', [], 'INVALID_TOKEN')
    );
  }

  // Update password
  user.password = newPassword;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  await user.save();

  res.status(HTTP_STATUS.OK).json(
    formatSuccessResponse(null, SUCCESS_MESSAGES.PASSWORD_CHANGED)
  );
});

// Change password (authenticated)
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  
  const user = await User.findById(req.user._id).select('+password');
  
  if (!(await user.comparePassword(currentPassword))) {
    return res.status(HTTP_STATUS.BAD_REQUEST).json(
      formatErrorResponse('Current password is incorrect', [], 'INVALID_PASSWORD')
    );
  }

  user.password = newPassword;
  await user.save();

  res.status(HTTP_STATUS.OK).json(
    formatSuccessResponse(null, SUCCESS_MESSAGES.PASSWORD_CHANGED)
  );
});

module.exports = {
  register,
  login,
  getProfile,
  updateProfile,
  forgotPassword,
  resetPassword,
  changePassword
};
