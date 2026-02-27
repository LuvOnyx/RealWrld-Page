import express from "express";
import passport from "../config/passport.js";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

const router = express.Router();

// Middleware to verify JWT
export const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({ error: "Access token required" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.userId);

    if (!req.user) {
      return res.status(404).json({ error: "User not found" });
    }

    next();
  } catch (error) {
    return res.status(403).json({ error: "Invalid or expired token" });
  }
};

// Helper function to generate OAuth callback redirect
const generateOAuthRedirect = (user, redirectUrl) => {
  const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, {
    expiresIn: "30d",
  });

  const userData = {
    id: user._id,
    username: user.username,
    email: user.email,
    full_name: user.full_name || user.username,
    avatar: user.avatar,
    role: user.role,
    provider: user.provider,
    bio: user.bio,
    country: user.country || "",
    posts_count: user.posts_count || 0,
    replies_count: user.replies_count || 0,
  };

  const baseUrl = redirectUrl || process.env.FRONTEND_URL;
  return `${baseUrl}/auth/callback?token=${token}&user=${encodeURIComponent(JSON.stringify(userData))}`;
};

// ... (registration and login routes remain unchanged)

// Discord OAuth
router.get("/discord", (req, res, next) => {
  if (!process.env.DISCORD_CLIENT_ID) {
    return res.status(503).json({ error: "Discord OAuth not configured" });
  }

  const state = req.query.redirect_url
    ? Buffer.from(
        JSON.stringify({ redirect_url: req.query.redirect_url }),
      ).toString("base64")
    : undefined;

  passport.authenticate("discord", { state })(req, res, next);
});

router.get(
  "/discord/callback",
  passport.authenticate("discord", {
    session: false,
    failureRedirect: `${process.env.FRONTEND_URL}/login?error=discord_auth_failed`,
  }),
  (req, res) => {
    let redirectUrl;
    try {
      if (req.query.state) {
        const state = JSON.parse(
          Buffer.from(req.query.state, "base64").toString(),
        );
        redirectUrl = state.redirect_url;
      }
    } catch (e) {
      console.error("Failed to parse state:", e);
    }
    res.redirect(generateOAuthRedirect(req.user, redirectUrl));
  },
);

// Google OAuth
router.get("/google", (req, res, next) => {
  if (!process.env.GOOGLE_CLIENT_ID) {
    return res.status(503).json({ error: "Google OAuth not configured" });
  }

  const state = req.query.redirect_url
    ? Buffer.from(
        JSON.stringify({ redirect_url: req.query.redirect_url }),
      ).toString("base64")
    : undefined;

  passport.authenticate("google", { scope: ["profile", "email"], state })(
    req,
    res,
    next,
  );
});

router.get(
  "/google/callback",
  passport.authenticate("google", {
    session: false,
    failureRedirect: `${process.env.FRONTEND_URL}/login?error=google_auth_failed`,
  }),
  (req, res) => {
    let redirectUrl;
    try {
      if (req.query.state) {
        const state = JSON.parse(
          Buffer.from(req.query.state, "base64").toString(),
        );
        redirectUrl = state.redirect_url;
      }
    } catch (e) {
      console.error("Failed to parse state:", e);
    }
    res.redirect(generateOAuthRedirect(req.user, redirectUrl));
  },
);

// GitHub OAuth
router.get("/github", (req, res, next) => {
  if (!process.env.GITHUB_CLIENT_ID) {
    return res.status(503).json({ error: "GitHub OAuth not configured" });
  }

  const state = req.query.redirect_url
    ? Buffer.from(
        JSON.stringify({ redirect_url: req.query.redirect_url }),
      ).toString("base64")
    : undefined;

  passport.authenticate("github", { scope: ["user:email"], state })(
    req,
    res,
    next,
  );
});

router.get(
  "/github/callback",
  passport.authenticate("github", {
    session: false,
    failureRedirect: `${process.env.FRONTEND_URL}/login?error=github_auth_failed`,
  }),
  (req, res) => {
    let redirectUrl;
    try {
      if (req.query.state) {
        const state = JSON.parse(
          Buffer.from(req.query.state, "base64").toString(),
        );
        redirectUrl = state.redirect_url;
      }
    } catch (e) {
      console.error("Failed to parse state:", e);
    }
    res.redirect(generateOAuthRedirect(req.user, redirectUrl));
  },
);
// LOCAL AUTH - Register
router.post("/register", async (req, res) => {
  try {
    const { email, username, password, full_name, country } = req.body;

    // Validation
    if (!email || !username || !password) {
      return res
        .status(400)
        .json({ error: "Email, username, and password are required" });
    }

    if (password.length < 6) {
      return res
        .status(400)
        .json({ error: "Password must be at least 6 characters" });
    }

    if (username.length < 3) {
      return res
        .status(400)
        .json({ error: "Username must be at least 3 characters" });
    }

    // Check if user exists
    const existingUser = await User.findOne({
      $or: [{ email: email.toLowerCase() }, { username }],
    });

    if (existingUser) {
      if (existingUser.email === email.toLowerCase()) {
        return res.status(400).json({ error: "Email already registered" });
      }
      return res.status(400).json({ error: "Username already taken" });
    }

    // Create user
    const user = new User({
      email: email.toLowerCase(),
      username,
      password, // Will be hashed by pre-save hook
      full_name: full_name || username,
      country: country || "",
      provider: "local",
    });

    await user.save();

    // Generate token
    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, {
      expiresIn: "30d",
    });

    res.status(201).json({
      token,
      user: {
        id: user._id,
        email: user.email,
        username: user.username,
        full_name: user.full_name,
        avatar: user.avatar,
        role: user.role,
        provider: user.provider,
        country: user.country,
        bio: user.bio || "",
        posts_count: 0,
        replies_count: 0,
        created_at: user.created_at,
      },
    });
  } catch (error) {
    console.error("Registration error:", error);
    res.status(500).json({ error: "Failed to register" });
  }
});

// LOCAL AUTH - Login
router.post("/login", async (req, res) => {
  try {
    const { login, password } = req.body; // login can be email or username

    if (!login || !password) {
      return res
        .status(400)
        .json({ error: "Email/username and password are required" });
    }

    // Find user by email or username (need to select password explicitly)
    const user = await User.findOne({
      $or: [{ email: login.toLowerCase() }, { username: login }],
    }).select("+password");

    if (!user) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    // Check if account is OAuth-only
    if (user.provider !== "local") {
      return res.status(400).json({
        error: `This account uses ${user.provider} login. Please sign in with ${user.provider}.`,
      });
    }

    // Verify password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    // Update last login
    user.last_login = new Date();
    await user.save();

    // Generate token
    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, {
      expiresIn: "30d",
    });

    res.json({
      token,
      user: {
        id: user._id,
        email: user.email,
        username: user.username,
        full_name: user.full_name,
        avatar: user.avatar,
        role: user.role,
        provider: user.provider,
        country: user.country || "",
        posts_count: user.posts_count || 0,
        replies_count: user.replies_count || 0,
        bio: user.bio || "",
        created_at: user.created_at,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ error: "Failed to login" });
  }
});

// Get current user
router.get("/me", authenticateToken, async (req, res) => {
  try {
    // Populate ranks for the user
    await req.user.populate("ranks primaryRank achievements.achievement");

    // Calculate level progress
    // Calculate level progress (Relative XP model)
    const xp = req.user.xp || 0;
    const level = req.user.level || 1;

    // Use helper if available, otherwise fallback to formula
    const xpNeededForLevel = req.user.getXpNeeded
      ? req.user.getXpNeeded()
      : level * 100;

    const xpInCurrentLevel = xp; // Since XP resets on level up, current XP IS the progress
    const xpPercentage = Math.min(
      100,
      Math.round((xpInCurrentLevel / xpNeededForLevel) * 100),
    );

    res.json({
      id: req.user._id,
      email: req.user.email,
      username: req.user.username,
      full_name: req.user.full_name || req.user.username,
      avatar: req.user.avatar,
      cover_image: req.user.cover_image || null,
      card_glow_color: req.user.card_glow_color || "#8B5CF6",
      role: req.user.role,
      posts_count: req.user.posts_count || 0,
      replies_count: req.user.replies_count || 0,
      followers_count: req.user.followers_count || 0,
      following_count: req.user.following_count || 0,
      followers: req.user.followers || [],
      following: req.user.following || [],
      bio: req.user.bio || "",
      provider: req.user.provider || "local",
      country: req.user.country || "",
      created_at: req.user.created_at || req.user.createdAt,
      ranks: req.user.ranks || [],
      primaryRank: req.user.primaryRank || null,
      // Leveling data
      level,
      xp,
      xpProgress: xpInCurrentLevel,
      xpNeeded: xpNeededForLevel,
      xpPercentage,
      // Streak data
      current_streak: req.user.current_streak || 0,
      longest_streak: req.user.longest_streak || 0,
      total_days_active: req.user.total_days_active || 1,
      // Achievement summary
      achievements_count: req.user.achievements?.length || 0,
      likes_received: req.user.likes_received || 0,
      likes_given: req.user.likes_given || 0,
      // Privacy settings
      show_achievements: req.user.show_achievements !== false,
      show_level: req.user.show_level !== false,
      show_stats: req.user.show_stats !== false,
      show_followers: req.user.show_followers !== false,
      // Messaging privacy
      read_receipts: req.user.read_receipts !== false,
      accepts_message_requests: req.user.accepts_message_requests !== false,
    });
  } catch (error) {
    console.error("Get me error:", error);
    res.status(500).json({ error: "Failed to get user data" });
  }
});

// Update user profile
router.patch("/update-profile", authenticateToken, async (req, res) => {
  try {
    const allowedUpdates = [
      "username",
      "full_name",
      "bio",
      "avatar",
      "country",
      "cover_image",
      "card_glow_color",
      "glow_opacity",
      "cover_offset_y",
      "show_achievements",
      "show_level",
      "show_stats",
      "show_replies",
      "show_likes",
      "show_followers",
      "read_receipts",
      "accepts_message_requests",
    ];

    const updates = {};

    // Filter only allowed fields
    allowedUpdates.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    // Validate and check username
    if (updates.username) {
      // Validate username format (lowercase, numbers, underscores only)
      const usernameRegex = /^[a-z0-9_]+$/;
      if (!usernameRegex.test(updates.username)) {
        return res.status(400).json({
          error:
            "Username can only contain lowercase letters, numbers, and underscores",
        });
      }

      if (updates.username.length < 3) {
        return res
          .status(400)
          .json({ error: "Username must be at least 3 characters" });
      }

      if (updates.username.length > 30) {
        return res
          .status(400)
          .json({ error: "Username must be 30 characters or less" });
      }

      // Check if username is already taken by another user
      const existingUser = await User.findOne({
        username: updates.username,
        _id: { $ne: req.user._id },
      });

      if (existingUser) {
        return res.status(400).json({ error: "Username is already taken" });
      }
    }

    // Validate bio length
    if (updates.bio && updates.bio.length > 500) {
      return res
        .status(400)
        .json({ error: "Bio must be 500 characters or less" });
    }

    // Validate full_name length
    if (updates.full_name && updates.full_name.length > 50) {
      return res
        .status(400)
        .json({ error: "Full name must be 50 characters or less" });
    }

    // Update user
    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true },
    );

    if (!updatedUser) {
      return res.status(404).json({ error: "User not found" });
    }

    // Return updated user data
    res.json({
      id: updatedUser._id,
      email: updatedUser.email,
      username: updatedUser.username,
      full_name: updatedUser.full_name || updatedUser.username,
      avatar: updatedUser.avatar,
      role: updatedUser.role,
      posts_count: updatedUser.posts_count || 0,
      replies_count: updatedUser.replies_count || 0,
      bio: updatedUser.bio || "",
      followers_count: updatedUser.followers_count || 0,
      following_count: updatedUser.following_count || 0,
      followers: updatedUser.followers || [],
      following: updatedUser.following || [],
      show_achievements: updatedUser.show_achievements !== false,
      show_level: updatedUser.show_level !== false,
      show_stats: updatedUser.show_stats !== false,
      show_replies: updatedUser.show_replies !== false,
      show_likes: updatedUser.show_likes !== false,
      show_followers: updatedUser.show_followers !== false,
      provider: updatedUser.provider || "local",
      country: updatedUser.country || "",
      created_at: updatedUser.created_at || updatedUser.createdAt,
      read_receipts: updatedUser.read_receipts !== false,
      accepts_message_requests: updatedUser.accepts_message_requests !== false,
    });
  } catch (error) {
    console.error("Profile update error:", error);
    res.status(500).json({ error: "Failed to update profile" });
  }
});

// Get user profile by ID (public view)
router.get("/profile/:userId", async (req, res) => {
  try {
    const user = await User.findById(req.params.userId).select("-password");

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json({
      id: user._id,
      username: user.username,
      full_name: user.full_name || user.username,
      avatar: user.avatar,
      role: user.role,
      posts_count: user.posts_count || 0,
      replies_count: user.replies_count || 0,
      bio: user.bio || "",
      created_at: user.created_at || user.createdAt,
    });
  } catch (error) {
    console.error("Get profile error:", error);
    res.status(500).json({ error: "Failed to get user profile" });
  }
});

export default router;
