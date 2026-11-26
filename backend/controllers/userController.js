const crypto = require("crypto");

const User = require("../models/User");
const Invitation = require("../models/Invitation");
const { hashToken } = require("../utils/tokens");
const {
  isValidObjectId,
  isValidEmail,
  normalizeEmail,
  escapeRegex,
  parsePagination,
} = require("../utils/validators");

// LIST / SEARCH USERS (ADMIN & MANAGER — used for adding project members & admin panel)
exports.listUsers = async (req, res) => {
  try {
    const { search = "", role = "" } = req.query;
    const { page, limit, skip } = parsePagination(req.query, {
      page: 1,
      limit: 25,
      maxLimit: 100,
    });

    const filter = {};
    if (role && ["admin", "manager", "member"].includes(String(role))) {
      filter.role = String(role);
    }

    if (search && String(search).trim()) {
      const regex = new RegExp(escapeRegex(String(search).trim()), "i");
      filter.$or = [{ name: regex }, { email: regex }];
    }

    const [users, total] = await Promise.all([
      User.find(filter)
        .select("_id name email role createdAt")
        .sort({ name: 1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      User.countDocuments(filter),
    ]);

    return res.json({
      users,
      pagination: {
        page,
        limit,
        total,
        pages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    console.error("List users error:", error);
    return res.status(500).json({ message: "Failed to load users" });
  }
};

// UPDATE USER ROLE (ADMIN ONLY)
exports.updateUserRole = async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body || {};

    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    if (!["admin", "manager", "member"].includes(role)) {
      return res.status(400).json({ message: "Invalid role" });
    }

    const target = await User.findById(id);
    if (!target) {
      return res.status(404).json({ message: "User not found" });
    }

    // Prevent removing the last admin
    if (target.role === "admin" && role !== "admin") {
      const adminCount = await User.countDocuments({ role: "admin" });
      if (adminCount <= 1) {
        return res.status(400).json({
          message: "Cannot demote the last remaining admin account",
        });
      }
    }

    target.role = role;
    await target.save();

    return res.json({
      user: {
        _id: target._id,
        name: target.name,
        email: target.email,
        role: target.role,
        createdAt: target.createdAt,
      },
    });
  } catch (error) {
    console.error("Update user role error:", error);
    return res.status(500).json({ message: "Failed to update user role" });
  }
};

// CREATE SINGLE-USE INVITATION CODE (ADMIN ONLY)
exports.createInvitation = async (req, res) => {
  try {
    const { role = "manager", email = "", expiresInHours = 72 } = req.body || {};

    if (!["admin", "manager"].includes(role)) {
      return res.status(400).json({
        message: "Invitations can only be created for admin or manager roles",
      });
    }

    const cleanEmail = email ? normalizeEmail(email) : "";
    if (cleanEmail && !isValidEmail(cleanEmail)) {
      return res.status(400).json({
        message: "Enter a valid email address or leave blank",
      });
    }

    const hours = Math.min(720, Math.max(1, Number(expiresInHours) || 72));
    const prefix = role === "admin" ? "ADM" : "MGR";
    const randomPart = crypto.randomBytes(4).toString("hex").toUpperCase();
    const rawCode = `${prefix}-${randomPart}`;

    const invitation = await Invitation.create({
      codeHash: hashToken(rawCode),
      codePreview: `${prefix}-****${randomPart.slice(-4)}`,
      role,
      email: cleanEmail,
      createdBy: req.user._id,
      expiresAt: new Date(Date.now() + hours * 60 * 60 * 1000),
    });

    return res.status(201).json({
      code: rawCode,
      invitation: {
        _id: invitation._id,
        codePreview: invitation.codePreview,
        role: invitation.role,
        email: invitation.email,
        expiresAt: invitation.expiresAt,
        createdAt: invitation.createdAt,
      },
    });
  } catch (error) {
    console.error("Create invitation error:", error);
    return res.status(500).json({ message: "Failed to create invitation" });
  }
};

// LIST INVITATIONS (ADMIN ONLY)
exports.listInvitations = async (req, res) => {
  try {
    const invitations = await Invitation.find({})
      .populate("createdBy", "name email")
      .populate("usedBy", "name email")
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    const now = new Date();
    const formatted = invitations.map((inv) => ({
      _id: inv._id,
      codePreview: inv.codePreview,
      role: inv.role,
      email: inv.email,
      createdBy: inv.createdBy,
      usedBy: inv.usedBy,
      usedAt: inv.usedAt,
      expiresAt: inv.expiresAt,
      createdAt: inv.createdAt,
      status: inv.usedAt
        ? "used"
        : new Date(inv.expiresAt) <= now
        ? "expired"
        : "active",
    }));

    return res.json({ invitations: formatted });
  } catch (error) {
    console.error("List invitations error:", error);
    return res.status(500).json({ message: "Failed to load invitations" });
  }
};
