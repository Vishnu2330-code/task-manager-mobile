const bcrypt = require("bcryptjs");
const crypto = require("crypto");

const User = require("../models/User");
const RefreshSession = require("../models/RefreshSession");
const PasswordResetToken = require("../models/PasswordResetToken");
const Invitation = require("../models/Invitation");

const {
  createAccessToken,
  createRefreshToken,
  hashToken,
} = require("../utils/tokens");

const {
  normalizeEmail,
  isValidEmail,
  isValidPassword,
} = require("../utils/validators");

const ALLOWED_ROLES = new Set(["admin", "manager", "member"]);

function getExpectedEnvInviteCode(role) {
  if (role === "admin") {
    return process.env.ADMIN_INVITE_CODE || "";
  }
  if (role === "manager") {
    return process.env.MANAGER_INVITE_CODE || "";
  }
  return "";
}

function timingSafeEquals(provided, expected) {
  if (typeof provided !== "string" || !expected) {
    return false;
  }

  const providedBuf = Buffer.from(provided.trim(), "utf8");
  const expectedBuf = Buffer.from(expected.trim(), "utf8");

  if (providedBuf.length !== expectedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(providedBuf, expectedBuf);
}

function publicUser(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

async function issueTokens(user) {
  return {
    user: publicUser(user),
    accessToken: createAccessToken(user),
    refreshToken: await createRefreshToken(user._id),
  };
}

// SIGNUP (PUBLIC MEMBER SIGNUP, OR AUTHORIZED INVITE-BASED ADMIN/MANAGER SIGNUP)
exports.signup = async (req, res) => {
  try {
    const { name, email, password, requestedRole, inviteCode } =
      req.body || {};

    const targetRole = requestedRole
      ? String(requestedRole).trim().toLowerCase()
      : "member";

    if (!ALLOWED_ROLES.has(targetRole)) {
      return res.status(400).json({
        message: "Invalid account role",
      });
    }

    const cleanName = String(name || "").trim();
    const cleanEmail = normalizeEmail(email);

    let matchedDbInvite = null;

    if (targetRole !== "member") {
      const cleanCode =
        typeof inviteCode === "string" ? inviteCode.trim() : "";

      if (!cleanCode) {
        return res.status(403).json({
          message: "Authorized invitation code is required",
        });
      }

      // 1. Check single-use MongoDB Invitation records first
      const codeHash = hashToken(cleanCode);
      const dbInvite = await Invitation.findOne({
        codeHash,
        role: targetRole,
        usedAt: null,
        expiresAt: { $gt: new Date() },
      });

      if (dbInvite) {
        if (dbInvite.email && dbInvite.email !== cleanEmail) {
          return res.status(403).json({
            message:
              "This invitation code is restricted to a different email address",
          });
        }
        matchedDbInvite = dbInvite;
      } else {
        // 2. Fallback to configured server-side env invite code
        const expectedEnvCode = getExpectedEnvInviteCode(targetRole);
        if (!expectedEnvCode || !timingSafeEquals(cleanCode, expectedEnvCode)) {
          return res.status(403).json({
            message: "Invalid or expired invitation code",
          });
        }
      }
    }

    if (
      !cleanName ||
      cleanName.length > 100 ||
      !isValidEmail(cleanEmail) ||
      !isValidPassword(password)
    ) {
      return res.status(400).json({
        message:
          "Enter valid details and a 12+ character password (max 72 bytes)",
      });
    }

    const exists = await User.findOne({ email: cleanEmail });
    if (exists) {
      return res.status(409).json({
        message: "Email already registered",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
      name: cleanName,
      email: cleanEmail,
      password: hashedPassword,
      role: targetRole,
    });

    if (matchedDbInvite) {
      await Invitation.updateOne(
        { _id: matchedDbInvite._id, usedAt: null },
        { $set: { usedBy: user._id, usedAt: new Date() } }
      );
    }

    const session = await issueTokens(user);
    return res.status(201).json(session);
  } catch (error) {
    console.error("Signup error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        message: "Email already registered",
      });
    }

    return res.status(500).json({
      message: "Signup failed",
    });
  }
};

// LOGIN
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (typeof email !== "string" || typeof password !== "string") {
      return res.status(400).json({
        message: "Email and password are required",
      });
    }

    const cleanEmail = normalizeEmail(email);
    if (!isValidEmail(cleanEmail) || !password) {
      return res.status(400).json({
        message: "Enter a valid email and password",
      });
    }

    const user = await User.findOne({ email: cleanEmail }).select(
      "+password"
    );

    const valid = user
      ? await bcrypt.compare(password, user.password)
      : false;

    if (!valid) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    return res.json(await issueTokens(user));
  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      message: "Login failed",
    });
  }
};

// RESTORE SESSION / ROTATE REFRESH TOKEN
exports.refresh = async (req, res) => {
  try {
    const { refreshToken } = req.body || {};

    if (
      typeof refreshToken !== "string" ||
      !/^[a-f0-9]{96}$/.test(refreshToken)
    ) {
      return res.status(401).json({
        message: "Invalid refresh token",
      });
    }

    const session = await RefreshSession.findOneAndDelete({
      tokenHash: hashToken(refreshToken),
      expiresAt: { $gt: new Date() },
    });

    if (!session) {
      return res.status(401).json({
        message: "Refresh token expired or invalid",
      });
    }

    const user = await User.findById(session.user);

    if (!user) {
      return res.status(401).json({
        message: "User no longer exists",
      });
    }

    return res.json(await issueTokens(user));
  } catch (error) {
    console.error("Refresh error:", error);

    return res.status(500).json({
      message: "Unable to refresh session",
    });
  }
};

// CURRENT USER
exports.me = async (req, res) => {
  return res.json({
    user: publicUser(req.user),
  });
};

// LOGOUT
exports.logout = async (req, res) => {
  try {
    const { refreshToken } = req.body || {};

    if (typeof refreshToken === "string" && refreshToken.trim()) {
      await RefreshSession.deleteOne({
        tokenHash: hashToken(refreshToken.trim()),
      });
    }

    return res.json({
      message: "Logged out successfully",
    });
  } catch (error) {
    console.error("Logout error:", error);

    return res.status(500).json({
      message: "Logout failed",
    });
  }
};

// FORGOT PASSWORD
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body || {};
    const cleanEmail = normalizeEmail(email);

    if (!isValidEmail(cleanEmail)) {
      return res.status(400).json({
        message: "Enter a valid email address",
      });
    }

    const user = await User.findOne({ email: cleanEmail });

    const responseBody = {
      message:
        "If an account exists for that email, a password reset code has been generated.",
    };

    if (user) {
      // Invalidate previous unused reset tokens for this user
      await PasswordResetToken.deleteMany({ user: user._id });

      const rawToken = crypto.randomBytes(24).toString("hex");
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

      await PasswordResetToken.create({
        user: user._id,
        tokenHash: hashToken(rawToken),
        expiresAt,
      });

      // In local development / test environments without SMTP configured,
      // expose the token in the response so mobile/API workflows can be verified.
      if (process.env.NODE_ENV !== "production") {
        responseBody.devResetToken = rawToken;
        responseBody.expiresInMinutes = 15;
      }
    }

    return res.json(responseBody);
  } catch (error) {
    console.error("Forgot password error:", error);
    return res.status(500).json({
      message: "Unable to process password reset request",
    });
  }
};

// RESET PASSWORD
exports.resetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body || {};

    if (typeof token !== "string" || !token.trim()) {
      return res.status(400).json({
        message: "Reset token is required",
      });
    }

    if (!isValidPassword(newPassword)) {
      return res.status(400).json({
        message: "Password must be 12-72 characters long",
      });
    }

    const record = await PasswordResetToken.findOne({
      tokenHash: hashToken(token.trim()),
      used: false,
      expiresAt: { $gt: new Date() },
    });

    if (!record) {
      return res.status(400).json({
        message: "Reset token is invalid or has expired",
      });
    }

    const user = await User.findById(record.user);
    if (!user) {
      return res.status(400).json({
        message: "Account no longer exists",
      });
    }

    user.password = await bcrypt.hash(newPassword, 12);
    await user.save();

    record.used = true;
    await record.save();

    // Revoke all existing refresh sessions so compromised sessions cannot persist
    await RefreshSession.deleteMany({ user: user._id });

    return res.json({
      message: "Password reset successful. Please log in with your new password.",
    });
  } catch (error) {
    console.error("Reset password error:", error);
    return res.status(500).json({
      message: "Unable to reset password",
    });
  }
};
