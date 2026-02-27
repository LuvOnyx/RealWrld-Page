import express from "express";
import User from "../models/User.js";
import { authenticateToken } from "../middleware/auth.js";

const router = express.Router();

// Helper to build query
const buildQuery = (id) => {
  const isUsername = id.startsWith("@");
  const isObjectId = /^[0-9a-fA-F]{24}$/.test(id);

  if (isObjectId) {
    return { _id: id };
  } else if (isUsername) {
    return { username: id.substring(1) };
  } else {
    return { username: id };
  }
};

// Follow a user
router.post("/:id/follow", authenticateToken, async (req, res) => {
  try {
    const userToFollow = await User.findOne(buildQuery(req.params.id));
    if (!userToFollow) {
      return res.status(404).json({ error: "User not found" });
    }

    if (req.user._id.toString() === userToFollow._id.toString()) {
      return res.status(400).json({ error: "You cannot follow yourself" });
    }

    if (!req.user.following.includes(userToFollow._id)) {
      req.user.following.push(userToFollow._id);
      req.user.following_count = (req.user.following_count || 0) + 1;
      await req.user.save();
    }

    if (!userToFollow.followers.includes(req.user._id)) {
      userToFollow.followers.push(req.user._id);
      userToFollow.followers_count = (userToFollow.followers_count || 0) + 1;
      await userToFollow.save();
    }

    res.json({ message: "Successfully followed user", following: true });
  } catch (error) {
    console.error("Follow error:", error);
    res.status(500).json({ error: "Server error" });
  }
});

// Unfollow a user
router.delete("/:id/follow", authenticateToken, async (req, res) => {
  try {
    const userToUnfollow = await User.findOne(buildQuery(req.params.id));
    if (!userToUnfollow) {
      return res.status(404).json({ error: "User not found" });
    }

    const initialFollowingLength = req.user.following.length;
    req.user.following = req.user.following.filter(
      (id) => id.toString() !== userToUnfollow._id.toString(),
    );
    if (req.user.following.length < initialFollowingLength) {
      req.user.following_count = Math.max(
        0,
        (req.user.following_count || 1) - 1,
      );
      await req.user.save();
    }

    const initialFollowersLength = userToUnfollow.followers.length;
    userToUnfollow.followers = userToUnfollow.followers.filter(
      (id) => id.toString() !== req.user._id.toString(),
    );
    if (userToUnfollow.followers.length < initialFollowersLength) {
      userToUnfollow.followers_count = Math.max(
        0,
        (userToUnfollow.followers_count || 1) - 1,
      );
      await userToUnfollow.save();
    }

    res.json({ message: "Successfully unfollowed user", following: false });
  } catch (error) {
    console.error("Unfollow error:", error);
    res.status(500).json({ error: "Server error" });
  }
});

// Get user followers
router.get("/:id/followers", async (req, res) => {
  try {
    const user = await User.findOne(buildQuery(req.params.id)).populate({
      path: "followers",
      select: "-password -email -provider -provider_id -__v",
      populate: { path: "primaryRank" },
    });
    if (!user) return res.status(404).json({ error: "User not found" });

    // Check privacy setting
    if (user.show_followers === false) {
      return res
        .status(403)
        .json({ error: "This user has hidden their followers" });
    }

    res.json(user.followers);
  } catch (error) {
    console.error("Get followers error:", error);
    res.status(500).json({ error: "Server error" });
  }
});

// Get user following
router.get("/:id/following", async (req, res) => {
  try {
    const user = await User.findOne(buildQuery(req.params.id)).populate({
      path: "following",
      select: "-password -email -provider -provider_id -__v",
      populate: { path: "primaryRank" },
    });
    if (!user) return res.status(404).json({ error: "User not found" });

    if (user.show_followers === false) {
      return res
        .status(403)
        .json({ error: "This user has hidden their following list" });
    }

    res.json(user.following);
  } catch (error) {
    console.error("Get following error:", error);
    res.status(500).json({ error: "Server error" });
  }
});

// Get public user profile by ID
router.get("/:id", async (req, res) => {
  // Check if id is actually a username (if it starts with @ or isn't a valid ObjectId)
  const isUsername = req.params.id.startsWith("@");

  // If it's likely an ObjectId (24 hex chars)
  const isObjectId = /^[0-9a-fA-F]{24}$/.test(req.params.id);

  console.log(
    `[Users Route] Fetching user: ${req.params.id} (Type: ${isUsername ? "Username" : "ID"})`,
  );

  try {
    let query = {};
    if (isObjectId) {
      query = { _id: req.params.id };
    } else if (isUsername) {
      query = { username: req.params.id.substring(1) }; // Remove @
    } else {
      // Fallback: try as username if not objectId
      query = { username: req.params.id };
    }

    const user = await User.findOne(query)
      .select("-password -email -provider -provider_id -__v") // Exclude sensitive info but keep privacy settings
      .populate("primaryRank")
      .populate("ranks");

    if (!user) {
      console.log(`[Users Route] User not found: ${req.params.id}`);
      return res.status(404).json({ error: "User not found" });
    }

    console.log(`[Users Route] Found user: ${user.username}`);
    res.json(user);
  } catch (error) {
    console.error(`[Users Route] Error fetching user ${req.params.id}:`, error);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
