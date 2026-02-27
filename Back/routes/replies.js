import express from "express";
import { authenticateToken } from "../middleware/auth.js";
import Reply from "../models/Reply.js";
import Post from "../models/Post.js";
import User from "../models/User.js";
import Notification from "../models/Notifications.js";

const router = express.Router();

// Get replies for a post
router.get("/post/:postId", async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query;

    const replies = await Reply.find({
      post: req.params.postId,
      parentReply: null, // Only top-level replies
    })
      .populate({
        path: "author",
        select: "username avatar role full_name xp primaryRank",
        populate: { path: "primaryRank" },
      })
      .populate("likes", "username")
      .populate("hearts", "username")
      .populate({
        path: "parentReply",
        populate: { path: "author", select: "username avatar" },
      })
      .sort({ createdAt: 1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));

    // Get nested replies for each reply
    const repliesWithNested = await Promise.all(
      replies.map(async (reply) => {
        const nestedReplies = await Reply.find({ parentReply: reply._id })
          .populate({
            path: "author",
            select: "username avatar role xp primaryRank",
            populate: { path: "primaryRank" },
          })
          .populate("likes", "username")
          .populate("hearts", "username")
          .sort({ createdAt: 1 })
          .limit(10);

        return {
          ...reply.toJSON(),
          nestedReplies,
        };
      }),
    );

    const total = await Reply.countDocuments({
      post: req.params.postId,
      parentReply: null,
    });

    res.json({
      replies: repliesWithNested,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    console.error("Get replies error:", error);
    res.status(500).json({ error: "Failed to fetch replies" });
  }
});

// Get replies by a specific user
router.get("/user/:userId", async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;

    const replies = await Reply.find({ author: req.params.userId })
      .populate({
        path: "author",
        select: "username avatar role full_name xp primaryRank",
        populate: { path: "primaryRank" },
      })
      .populate("post", "title")
      .populate("likes", "username")
      .populate("hearts", "username")
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));

    const total = await Reply.countDocuments({ author: req.params.userId });

    res.json({
      replies,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    console.error("Get user replies error:", error);
    res.status(500).json({ error: "Failed to fetch user replies" });
  }
});

// Create a reply/comment
router.post("/post/:postId", authenticateToken, async (req, res) => {
  try {
    const { content, parentReplyId } = req.body;

    if (!content || content.trim().length < 1) {
      return res.status(400).json({ error: "Reply content is required" });
    }

    // Check if post exists and is not locked
    const post = await Post.findById(req.params.postId);
    if (!post) {
      return res.status(404).json({ error: "Post not found" });
    }
    if (post.isLocked) {
      return res
        .status(403)
        .json({ error: "This post is locked and cannot receive new replies" });
    }

    // If replying to another reply, verify it exists
    if (parentReplyId) {
      const parentReply = await Reply.findById(parentReplyId);
      if (!parentReply) {
        return res.status(404).json({ error: "Parent reply not found" });
      }
    }

    const reply = new Reply({
      post: req.params.postId,
      author: req.user._id,
      content: content.trim(),
      parentReply: parentReplyId || null,
    });

    await reply.save();
    await reply.populate({
      path: "author",
      select: "username avatar role full_name xp primaryRank",
      populate: { path: "primaryRank" },
    });

    // Update post's comment count
    await Post.findByIdAndUpdate(req.params.postId, {
      $inc: { comments_count: 1 },
    });

    // Update user's reply count and XP (Gamification)
    const user = await User.findById(req.user._id);
    user.replies_count += 1;

    // Add XP for replying (e.g., 25 XP)
    const XP_REWARD = 25;
    user.xp += XP_REWARD;

    // Simple Level Up Logic
    const xpNeeded = user.level * 100;
    if (user.xp >= xpNeeded) {
      user.level += 1;
      user.xp -= xpNeeded;
    }

    await user.save();

    // Create notification for post author
    if (post.author.toString() !== req.user._id.toString()) {
      await Notification.create({
        recipient: post.author,
        type: "post_reply",
        message: `${req.user.username} commented on your post "${post.title.substring(0, 30)}..."`,
        relatedPost: post._id,
        relatedReply: reply._id,
        relatedUser: req.user._id,
      });
    }

    // If replying to a reply, notify that reply's author too
    if (parentReplyId) {
      const parentReply = await Reply.findById(parentReplyId);
      if (
        parentReply &&
        parentReply.author.toString() !== req.user._id.toString()
      ) {
        await Notification.create({
          recipient: parentReply.author,
          type: "post_reply",
          message: `${req.user.username} replied to your comment`,
          relatedPost: post._id,
          relatedReply: reply._id,
          relatedUser: req.user._id,
        });
      }
    }

    res.status(201).json(reply);
  } catch (error) {
    console.error("Create reply error:", error);
    res.status(500).json({ error: "Failed to create reply" });
  }
});

// Update a reply
router.patch("/:id", authenticateToken, async (req, res) => {
  try {
    const reply = await Reply.findById(req.params.id);

    if (!reply) {
      return res.status(404).json({ error: "Reply not found" });
    }

    // Only author or admin can edit
    if (
      reply.author.toString() !== req.user._id.toString() &&
      req.user.role !== "admin"
    ) {
      return res
        .status(403)
        .json({ error: "Not authorized to edit this reply" });
    }

    const { content } = req.body;

    if (!content || content.trim().length < 1) {
      return res.status(400).json({ error: "Reply content is required" });
    }

    reply.content = content.trim();
    reply.isEdited = true;
    reply.editedAt = new Date();

    await reply.save();
    await reply.populate({
      path: "author",
      select: "username avatar role xp primaryRank",
      populate: { path: "primaryRank" },
    });

    res.json(reply);
  } catch (error) {
    console.error("Update reply error:", error);
    res.status(500).json({ error: "Failed to update reply" });
  }
});

// Delete a reply
router.delete("/:id", authenticateToken, async (req, res) => {
  try {
    const reply = await Reply.findById(req.params.id);

    if (!reply) {
      return res.status(404).json({ error: "Reply not found" });
    }

    // Only author or admin can delete
    if (
      reply.author.toString() !== req.user._id.toString() &&
      req.user.role !== "admin"
    ) {
      return res
        .status(403)
        .json({ error: "Not authorized to delete this reply" });
    }

    // Update post's comment count
    await Post.findByIdAndUpdate(reply.post, {
      $inc: { comments_count: -1 },
    });

    // Update user's reply count
    await User.findByIdAndUpdate(reply.author, {
      $inc: { replies_count: -1 },
    });

    // Delete any nested replies
    await Reply.deleteMany({ parentReply: reply._id });

    await Reply.findByIdAndDelete(req.params.id);

    res.json({ message: "Reply deleted successfully" });
  } catch (error) {
    console.error("Delete reply error:", error);
    res.status(500).json({ error: "Failed to delete reply" });
  }
});

// Toggle like on a reply
router.post("/:id/like", authenticateToken, async (req, res) => {
  try {
    const reply = await Reply.findById(req.params.id);

    if (!reply) {
      return res.status(404).json({ error: "Reply not found" });
    }

    const userId = req.user._id;
    const hasLiked = reply.likes.includes(userId);

    if (hasLiked) {
      reply.likes = reply.likes.filter(
        (id) => id.toString() !== userId.toString(),
      );
    } else {
      reply.likes.push(userId);

      // Create notification
      if (reply.author.toString() !== userId.toString()) {
        await Notification.create({
          recipient: reply.author,
          type: "reply_like",
          message: `${req.user.username} liked your comment`,
          relatedPost: reply.post,
          relatedReply: reply._id,
          relatedUser: userId,
        });
      }
    }

    await reply.save();
    await reply.populate("likes", "username");

    res.json({
      likes: reply.likes,
      likes_count: reply.likes.length,
      hasLiked: !hasLiked,
    });
  } catch (error) {
    console.error("Like reply error:", error);
    res.status(500).json({ error: "Failed to like reply" });
  }
});

// Toggle heart on a reply
router.post("/:id/heart", authenticateToken, async (req, res) => {
  try {
    const reply = await Reply.findById(req.params.id);

    if (!reply) {
      return res.status(404).json({ error: "Reply not found" });
    }

    const userId = req.user._id;
    const hasHearted = reply.hearts?.includes(userId);

    if (hasHearted) {
      reply.hearts = reply.hearts.filter(
        (id) => id.toString() !== userId.toString(),
      );
    } else {
      if (!reply.hearts) reply.hearts = [];
      reply.hearts.push(userId);

      // Create notification
      if (reply.author.toString() !== userId.toString()) {
        await Notification.create({
          recipient: reply.author,
          type: "reply_like",
          message: `${req.user.username} hearted your comment`,
          relatedPost: reply.post,
          relatedReply: reply._id,
          relatedUser: userId,
        });
      }
    }

    await reply.save();
    await reply.populate("hearts", "username");

    res.json({
      hearts: reply.hearts,
      hearts_count: reply.hearts.length,
      hasHearted: !hasHearted,
    });
  } catch (error) {
    console.error("Heart reply error:", error);
    res.status(500).json({ error: "Failed to heart reply" });
  }
});

export default router;
