import mongoose from 'mongoose';

const { Schema } = mongoose;

const NotificationSchema = new Schema({
  recipient: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  type: {
    type: String,
    enum: ['post_reply', 'post_like', 'post_heart', 'post_retweet', 'reply_like', 'mention', 'follow', 'moderation', 'level_up'],
    required: true
  },
  message: {
    type: String,
    required: true
  },
  relatedPost: {
    type: Schema.Types.ObjectId,
    ref: 'ForumPost',
    default: null
  },
  relatedReply: {
    type: Schema.Types.ObjectId,
    ref: 'Reply',
    default: null
  },
  relatedUser: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  isRead: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Indexes
NotificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });
NotificationSchema.index({ recipient: 1, createdAt: -1 });

export default mongoose.models.Notification || mongoose.model('Notification', NotificationSchema);
