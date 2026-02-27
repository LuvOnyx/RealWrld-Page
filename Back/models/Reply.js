import mongoose from "mongoose";

const { Schema } = mongoose;

const ReplySchema = new Schema(
  {
    post: {
      type: Schema.Types.ObjectId,
      ref: "ForumPost",
      required: true,
    },
    author: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 5000,
    },
    // For nested replies (reply to a reply)
    parentReply: {
      type: Schema.Types.ObjectId,
      ref: "Reply",
      default: null,
    },
    likes: [
      {
        type: Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    hearts: [
      {
        type: Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    isEdited: {
      type: Boolean,
      default: false,
    },
    editedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

// Indexes
ReplySchema.index({ post: 1, createdAt: 1 });
ReplySchema.index({ author: 1, createdAt: -1 });
ReplySchema.index({ parentReply: 1 });

// Virtual for like count
ReplySchema.virtual("likes_count").get(function () {
  return this.likes?.length || 0;
});

// Virtual for heart count
ReplySchema.virtual("hearts_count").get(function () {
  return this.hearts?.length || 0;
});

ReplySchema.set("toJSON", { virtuals: true });
ReplySchema.set("toObject", { virtuals: true });

export default mongoose.models.Reply || mongoose.model("Reply", ReplySchema);
