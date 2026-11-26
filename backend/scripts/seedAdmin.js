require("dotenv").config();

const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const User = require("../models/User");
const { isValidEmail, isValidPassword, normalizeEmail } = require("../utils/validators");

async function seedAdmin() {
  const name = (process.env.SEED_ADMIN_NAME || "System Admin").trim();
  const email = normalizeEmail(
    process.env.SEED_ADMIN_EMAIL || "admin@taskmanager.local"
  );
  const password =
    process.env.SEED_ADMIN_PASSWORD || "AdminSecurePass123!";

  if (!isValidEmail(email)) {
    throw new Error("SEED_ADMIN_EMAIL must be a valid email address");
  }

  if (!isValidPassword(password)) {
    throw new Error(
      "SEED_ADMIN_PASSWORD must be 12-72 characters long"
    );
  }

  await connectDB();

  let user = await User.findOne({ email });
  if (user) {
    if (user.role !== "admin") {
      user.role = "admin";
      await user.save();
      console.log(`Promoted existing user ${email} to admin.`);
    } else {
      console.log(`Admin account already exists: ${email}`);
    }
  } else {
    const hashedPassword = await bcrypt.hash(password, 12);
    user = await User.create({
      name,
      email,
      password: hashedPassword,
      role: "admin",
    });
    console.log(`Provisioned admin account: ${user.email} (${user._id})`);
  }

  await mongoose.disconnect();
}

seedAdmin().catch(async (error) => {
  console.error("Admin provisioning failed:", error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
