import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const { Schema } = mongoose;

const UserSchema = new Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: 3,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: /.+\@.+\..+/,
    },

    password: {
      type: String,
      required: false, // optional for OAuth
      minlength: 6,
      select: false, // never return by default
    },

    // OAuth fields
    provider: {
      type: String,
      enum: ["local", "discord", "google", "github"],
      default: "local",
    },

    provider_id: {
      type: String,
      sparse: true,
    },

    full_name: {
      type: String,
      default: "",
      trim: true,
    },

    country: {
      type: String,
      default: "",
      trim: true,
    },

    role: {
      type: String,
      enum: ["user", "member", "moderator", "admin"],
      default: "user",
    },

    avatar: {
      type: String,
      default: null,
    },

    // Profile card customization
    cover_image: {
      type: String,
      default: null,
    },

    cover_offset_y: {
      type: Number,
      default: 50, // Default to center (50%)
      min: 0,
      max: 100,
    },

    card_glow_color: {
      type: String,
      default: "#8B5CF6", // Purple default
    },

    bio: {
      type: String,
      default: "",
      trim: true,
      maxlength: 500,
    },

    posts: [
      {
        type: Schema.Types.ObjectId,
        ref: "ForumPost",
      },
    ],

    posts_count: {
      type: Number,
      default: 0,
      min: 0,
    },

    replies_count: {
      type: Number,
      default: 0,
      min: 0,
    },

    followers: [
      {
        type: Schema.Types.ObjectId,
        ref: "User",
      },
    ],

    followers_count: {
      type: Number,
      default: 0,
      min: 0,
    },

    following: [
      {
        type: Schema.Types.ObjectId,
        ref: "User",
      },
    ],

    following_count: {
      type: Number,
      default: 0,
      min: 0,
    },

    last_login: {
      type: Date,
      default: Date.now,
    },

    // Ranks and badges
    ranks: [
      {
        type: Schema.Types.ObjectId,
        ref: "Rank",
      },
    ],

    primaryRank: {
      type: Schema.Types.ObjectId,
      ref: "Rank",
      default: null,
    },

    // Ban status
    isBanned: {
      type: Boolean,
      default: false,
    },

    banReason: {
      type: String,
      default: null,
    },

    bannedAt: {
      type: Date,
      default: null,
    },

    bannedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    // Leveling System
    xp: {
      type: Number,
      default: 0,
      min: 0,
    },

    level: {
      type: Number,
      default: 1,
      min: 1,
    },

    // Achievement tracking
    achievements: [
      {
        achievement: {
          type: Schema.Types.ObjectId,
          ref: "Achievement",
        },
        unlockedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],

    // Activity stats for achievements
    likes_received: {
      type: Number,
      default: 0,
      min: 0,
    },

    likes_given: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Streak tracking
    current_streak: {
      type: Number,
      default: 0,
    },

    longest_streak: {
      type: Number,
      default: 0,
    },

    last_active_date: {
      type: Date,
      default: null,
    },

    total_days_active: {
      type: Number,
      default: 1,
    },

    // Privacy settings
    show_achievements: {
      type: Boolean,
      default: true,
    },

    show_level: {
      type: Boolean,
      default: true,
    },

    show_stats: {
      type: Boolean,
      default: true,
    },

    show_replies: {
      type: Boolean,
      default: true,
    },

    show_likes: {
      type: Boolean,
      default: true,
    },

    show_followers: {
      type: Boolean,
      default: true,
    },

    // Messaging privacy
    read_receipts: {
      type: Boolean,
      default: true,
    },

    accepts_message_requests: {
      type: Boolean,
      default: true,
    },

    created_at: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true, // adds createdAt & updatedAt
  },
);

/**
 * Pre-save hook: hash password for local users only.
 */
UserSchema.pre("save", async function () {
  // If password is not modified, missing, or this is an OAuth user, skip hashing
  const isLocal = !this.provider || this.provider === "local";

  if (!isLocal || !this.isModified("password") || !this.password) {
    return;
  }

  const saltRounds = 10;
  const salt = await bcrypt.genSalt(saltRounds);
  this.password = await bcrypt.hash(this.password, salt);
});

/**
 * Instance method: compare passwords.
 * Make sure to query with `.select('+password')` when using this.
 */
UserSchema.methods.comparePassword = async function (candidatePassword) {
  // For OAuth-only accounts, password may be undefined/null
  if (!this.password || !candidatePassword) {
    return false;
  }
  return bcrypt.compare(candidatePassword, this.password);
};

/**
 * Helper method to calculate XP needed for next level
 */
UserSchema.methods.getXpNeeded = function () {
  // Linear scaling: Level 1 requires 100, Level 2 requires 200, etc.
  // Formula: Level * 100
  return this.level * 100;
};

/**
 * Helper method to add XP and handle leveling up
 * Returns true if leveled up
 */
UserSchema.methods.addXp = function (amount) {
  this.xp += amount;
  let leveledUp = false;

  // Loop in case of massive XP gain (multiple levels)
  while (true) {
    const needed = this.getXpNeeded();
    if (this.xp >= needed) {
      this.xp -= needed;
      this.level += 1;
      leveledUp = true;
    } else {
      break;
    }
  }

  return leveledUp;
};

/**
 * Indexes
 * Only define compound indexes here (single-field indexes auto-created by unique/index flags)
 */

// Ensure provider + provider_id combination is unique for OAuth identities
UserSchema.index(
  { provider: 1, provider_id: 1 },
  {
    unique: true,
    partialFilterExpression: { provider_id: { $exists: true, $ne: null } },
  },
);

export default mongoose.models.User || mongoose.model("User", UserSchema);
