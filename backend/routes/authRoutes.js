
import express from "express";
import jwt from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library";
import { loginUser, registerUser } from "../controllers/authController.js";
import User from "../models/User.js";

const router = express.Router();

const googleClient = new OAuth2Client(
  process.env.GOOGLE_CLIENT_ID
);

// Normal register & login routes
router.post("/register", registerUser);
router.post("/login", loginUser);

// Google login
router.post("/google-login", async (req, res) => {
  try {
    const { credential } = req.body;

    if (!credential) {
      return res.status(400).json({
        message: "Google credential is required",
      });
    }

    if (!process.env.GOOGLE_CLIENT_ID) {
      return res.status(500).json({
        message: "Google login is not configured",
      });
    }

    // Verify Google credential
    let payload;

    try {
      const ticket = await googleClient.verifyIdToken({
        idToken: credential,
        audience: process.env.GOOGLE_CLIENT_ID,
      });

      payload = ticket.getPayload();
    } catch {
      return res.status(401).json({
        message: "Invalid Google credential",
      });
    }

    // Check verified email
    if (!payload?.email || !payload.email_verified) {
      return res.status(401).json({
        message: "Google email is not verified",
      });
    }

    // Only trust Google-authoritative email addresses
    if (
      !payload.email.endsWith("@gmail.com") &&
      !payload.hd
    ) {
      return res.status(403).json({
        message: "Please sign in using email and password",
      });
    }

    // Check if user already exists
    const user = await User.findOne({
      email: payload.email,
    });

    if (!user) {
      return res.status(404).json({
        message: "User does not exist. Please register first.",
      });
    }

    // Generate JWT token
    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.status(200).json({
      success: true,
      message: "Google login successful",
      token,
      role: user.role,
    });
  } catch (error) {
    console.error("Google login error:", error.message);

    res.status(500).json({
      message: "Google login failed",
    });
  }
});

export default router;
