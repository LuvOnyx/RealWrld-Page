import mongoose from "mongoose";

const { Schema } = mongoose;

const RankSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
    },

    description: {
      type: String,
      default: "",
    },

    // Badge styling
    color: {
      type: String,
      default: "#8B5CF6", // Purple default
    },

    glowColor: {
      type: String,
      default: "#8B5CF6",
    },

    icon: {
      type: String,
      default: "Star", // Lucide icon name
    },

    style: {
      type: String,
      enum: [
        "solid",
        "gradient",
        "outline",
        "glow",
        "animated",
        "glass",
        "soft",
        "neon",
        "metallic",
        "holographic",
        "fire",
        "pixel",
        "cyberpunk",
        "aurora",
        "diamond",
        "lava",
        "ice",
        "cosmic",
        "rainbow",
      ],
      default: "solid",
    },

    gradientFrom: {
      type: String,
      default: null,
    },

    gradientTo: {
      type: String,
      default: null,
    },

    // Rank properties
    isDefault: {
      type: Boolean,
      default: false,
    },

    isSpecial: {
      type: Boolean,
      default: false,
    },

    order: {
      type: Number,
      default: 0,
    },

    // Permissions/features this rank unlocks
    permissions: {
      canPin: { type: Boolean, default: false },
      canLock: { type: Boolean, default: false },
      canModerate: { type: Boolean, default: false },
      customBadgeColor: { type: Boolean, default: false },
      prioritySupport: { type: Boolean, default: false },
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    // Visual effects
    effects: {
      type: [String],
      default: [],
    },

    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
  },
);

// Create slug from name
RankSchema.pre("save", function () {
  if (this.isModified("name")) {
    this.slug = this.name
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9-]/g, "");
  }
});

export default mongoose.models.Rank || mongoose.model("Rank", RankSchema);
