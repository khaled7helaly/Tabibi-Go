const {
  registerUser,
  loginUser,
  refreshAuthToken,
  logoutUser,
  resetPassword: resetPasswordService,
  toPublicUser
} = require("../services/auth.service");
const { setSessionCookie, clearSessionCookie } = require("../utils/sessionCookie");

const sendError = (res, error, fallback = "Internal server error.") =>
  res.status(error.statusCode || 500).json({
    success: false,
    ...(error.code ? { code: error.code } : {}),
    ...(error.field ? { field: error.field } : {}),
    ...(error.data ? { data: error.data } : {}),
    message: error.message || fallback
  });

// Register
const register = async (req, res) => {
  try {
    const { fullName, email, phone, password, role } = req.body;

    const result = await registerUser({
      fullName,
      email,
      phone,
      password,
      role
    });

    return res.status(201).json({
      success: true,
      message: "Account created. Please verify your email.",
      data: {
        user: result.user
      }
    });
  } catch (error) {
    console.error("Register Error:", error.message);
    return sendError(res, error);
  }
};

// Login
const login = async (req, res) => {
  try {
    const { identifier, phone, email, password } = req.body;

    const result = await loginUser({
      identifier,
      phone,
      email,
      password
    });

    setSessionCookie(res, result.tokens.accessToken);

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      data: result
    });
  } catch (error) {
    console.error("Login Error:", error.message);
    return sendError(res, error);
  }
};

// Refresh Token
const refreshTokenController = async (req, res) => {
  try {
    const { refreshToken } = req.body || {};

    const result = await refreshAuthToken(refreshToken);

    return res.status(200).json({
      success: true,
      message: "Token refreshed successfully.",
      data: result
    });
  } catch (error) {
    console.error("Refresh Token Error:", error.message);
    return sendError(res, error);
  }
};

// Logout
const logout = async (req, res) => {
  try {
    const refreshToken = req.body?.refreshToken;

    if (refreshToken) {
      await logoutUser(refreshToken);
    }

    clearSessionCookie(res);

    return res.status(200).json({
      success: true,
      message: "Logged out successfully."
    });
  } catch (error) {
    console.error("Logout Error:", error.message);
    return sendError(res, error);
  }
};

// Reset Password
const resetPasswordController = async (req, res) => {
  try {
    const { resetToken, newPassword } = req.body;

    await resetPasswordService({
      resetToken,
      newPassword
    });

    return res.status(200).json({
      success: true,
      message: "Password reset successfully."
    });
  } catch (error) {
    console.error("Reset Password Error:", error.message);
    return sendError(res, error);
  }
};

// Get current user
const getMe = async (req, res) => {
  try {
    return res.status(200).json({
      success: true,
      message: "User profile retrieved successfully.",
      data: {
        user: {
          ...toPublicUser(req.user),
          isActive: req.user.isActive,
          createdAt: req.user.createdAt
        }
      }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Internal server error."
    });
  }
};

module.exports = {
  register,
  login,
  refreshTokenController,
  logout,
  resetPasswordController,
  getMe
};
