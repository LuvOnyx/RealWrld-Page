import express from "express";
import { authenticateToken } from "../middleware/auth.js";
import Message from "../models/Message.js";
import Conversation from "../models/Conversation.js";
import User from "../models/User.js";
import Notification from "../models/Notifications.js";

const router = express.Router();

// Get all conversations for current user
router.get("/conversations", authenticateToken, async (req, res) => {
  try {
    const conversations = await Conversation.find({
      participants: req.user._id,
    })
      .populate("participants", "username avatar full_name")
      .populate("lastMessage")
      .sort({ lastMessageAt: -1 });

    res.json(conversations);
  } catch (error) {
    console.error("Get conversations error:", error);
    res.status(500).json({ error: "Failed to fetch conversations" });
  }
});

// Get or create conversation with a user
router.post("/conversations", authenticateToken, async (req, res) => {
  try {
    const { recipientId } = req.body;

    if (!recipientId) {
      return res.status(400).json({ error: "Recipient ID required" });
    }

    if (recipientId === req.user._id.toString()) {
      return res.status(400).json({ error: "Cannot message yourself" });
    }

    // Check if conversation already exists
    let conversation = await Conversation.findOne({
      participants: { $all: [req.user._id, recipientId] },
    }).populate("participants", "username avatar full_name");

    if (!conversation) {
      const recipientUser = await User.findById(recipientId);
      if (!recipientUser) {
        return res.status(404).json({ error: "Recipient not found" });
      }

      // Check if user is followed by recipient
      const isFollowed =
        recipientUser.following &&
        recipientUser.following.includes(req.user._id);
      const acceptsRequests = recipientUser.accepts_message_requests !== false;

      let status = "accepted";
      let requestedBy = null;

      if (!isFollowed) {
        if (!acceptsRequests) {
          return res
            .status(403)
            .json({ error: "This user does not accept message requests." });
        }
        status = "requested";
        requestedBy = req.user._id;
      }

      // Create new conversation
      conversation = new Conversation({
        participants: [req.user._id, recipientId],
        unreadCounts: [
          { user: req.user._id, count: 0 },
          { user: recipientId, count: 0 },
        ],
        status,
        requestedBy,
      });
      await conversation.save();
      await conversation.populate("participants", "username avatar full_name");
    }

    res.json(conversation);
  } catch (error) {
    console.error("Create conversation error:", error);
    res.status(500).json({ error: "Failed to create conversation" });
  }
});

// Get messages for a conversation
router.get(
  "/conversations/:id/messages",
  authenticateToken,
  async (req, res) => {
    try {
      const { page = 1, limit = 50 } = req.query;

      // Verify user is participant
      const conversation = await Conversation.findOne({
        _id: req.params.id,
        participants: req.user._id,
      });

      if (!conversation) {
        return res.status(404).json({ error: "Conversation not found" });
      }

      const messages = await Message.find({ conversation: req.params.id })
        .populate("sender", "username avatar")
        .sort({ createdAt: -1 })
        .limit(parseInt(limit))
        .skip((parseInt(page) - 1) * parseInt(limit));

      // Mark messages as read
      await Message.updateMany(
        {
          conversation: req.params.id,
          sender: { $ne: req.user._id },
          isRead: false,
        },
        { isRead: true, readAt: new Date() },
      );

      // Reset unread count
      const unreadEntry = conversation.unreadCounts.find(
        (u) => u.user.toString() === req.user._id.toString(),
      );
      if (unreadEntry) {
        unreadEntry.count = 0;
        await conversation.save();
      }

      res.json({
        messages: messages.reverse(), // Oldest first for display
        conversation,
      });
    } catch (error) {
      console.error("Get messages error:", error);
      res.status(500).json({ error: "Failed to fetch messages" });
    }
  },
);

// Send a message
router.post(
  "/conversations/:id/messages",
  authenticateToken,
  async (req, res) => {
    try {
      const { content, attachment } = req.body;

      if (!content || content.trim().length < 1) {
        return res.status(400).json({ error: "Message content required" });
      }

      // Verify user is participant
      const conversation = await Conversation.findOne({
        _id: req.params.id,
        participants: req.user._id,
      });

      if (!conversation) {
        return res.status(404).json({ error: "Conversation not found" });
      }

      // Create message
      const message = new Message({
        conversation: req.params.id,
        sender: req.user._id,
        content: content.trim(),
        attachment: attachment || null,
      });

      await message.save();
      await message.populate("sender", "username avatar");

      // Update conversation
      conversation.lastMessage = message._id;
      conversation.lastMessageAt = new Date();

      // Increment unread count for other participants
      for (const participant of conversation.participants) {
        if (participant.toString() !== req.user._id.toString()) {
          const unreadEntry = conversation.unreadCounts.find(
            (u) => u.user.toString() === participant.toString(),
          );
          if (unreadEntry) {
            unreadEntry.count += 1;
          } else {
            conversation.unreadCounts.push({ user: participant, count: 1 });
          }

          // Create notification for recipient
          await Notification.create({
            recipient: participant,
            type: "mention", // Reusing mention type for DMs
            message: `${req.user.username} sent you a message`,
            relatedUser: req.user._id,
          });
        }
      }

      await conversation.save();

      res.status(201).json(message);
    } catch (error) {
      console.error("Send message error:", error);
      res.status(500).json({ error: "Failed to send message" });
    }
  },
);

// Get unread message count
router.get("/unread-count", authenticateToken, async (req, res) => {
  try {
    const conversations = await Conversation.find({
      participants: req.user._id,
    });

    let totalUnread = 0;
    for (const conv of conversations) {
      const unreadEntry = conv.unreadCounts.find(
        (u) => u.user.toString() === req.user._id.toString(),
      );
      if (unreadEntry) {
        totalUnread += unreadEntry.count;
      }
    }

    res.json({ unreadCount: totalUnread });
  } catch (error) {
    console.error("Get unread count error:", error);
    res.status(500).json({ error: "Failed to get unread count" });
  }
});

// Search users to message
router.get("/users/search", authenticateToken, async (req, res) => {
  try {
    const { q } = req.query;

    if (!q || q.length < 2) {
      return res.json([]);
    }

    const users = await User.find({
      _id: { $ne: req.user._id },
      $or: [
        { username: { $regex: q, $options: "i" } },
        { full_name: { $regex: q, $options: "i" } },
      ],
    })
      .select("username avatar full_name accepts_message_requests followers")
      .limit(20); // Increase limit slightly as we might filter some out in JS

    // Filter out users who have message requests off AND we don't follow them
    const filteredUsers = users.filter((user) => {
      const acceptsRequests = user.accepts_message_requests !== false;
      const isFollowedByMe = user.followers?.includes(req.user._id);

      return acceptsRequests || isFollowedByMe;
    });

    // Return top 10 after filter
    res.json(filteredUsers.slice(0, 10));
  } catch (error) {
    console.error("Search users error:", error);
    res.status(500).json({ error: "Failed to search users" });
  }
});

// Accept message request
router.patch(
  "/conversations/:id/accept",
  authenticateToken,
  async (req, res) => {
    try {
      const conversation = await Conversation.findOne({
        _id: req.params.id,
        participants: req.user._id,
        status: "requested",
        requestedBy: { $ne: req.user._id }, // MUST be the receiver accepting, not the sender
      });

      if (!conversation) {
        return res.status(404).json({ error: "Message request not found" });
      }

      conversation.status = "accepted";
      await conversation.save();

      res.json(conversation);
    } catch (error) {
      console.error("Accept request error:", error);
      res.status(500).json({ error: "Failed to accept message request" });
    }
  },
);

// Decline message request
router.delete(
  "/conversations/:id/decline",
  authenticateToken,
  async (req, res) => {
    try {
      const conversation = await Conversation.findOne({
        _id: req.params.id,
        participants: req.user._id,
        status: "requested",
        requestedBy: { $ne: req.user._id },
      });

      if (!conversation) {
        return res.status(404).json({ error: "Message request not found" });
      }

      // Also delete associated messages if any
      await Message.deleteMany({ conversation: conversation._id });
      await Conversation.deleteOne({ _id: conversation._id });

      res.json({ message: "Message request declined" });
    } catch (error) {
      console.error("Decline request error:", error);
      res.status(500).json({ error: "Failed to decline message request" });
    }
  },
);

export default router;
