import mongoose from 'mongoose';

const { Schema } = mongoose;

const PostSchema = new Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    minlength: 3,
    maxlength: 200
  },
  content: {
    type: String,
    required: true,
    minlength: 10
  },
  category: {
    type: String,
    enum: ['general', 'announcements', 'support', 'guides', 'feedback', 'off-topic'],
    default: 'general'
  },
  author: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  image: {
    type: String,
    default: null
  },
  // Likes (thumbs up)
  likes: [{
    type: Schema.Types.ObjectId,
    ref: 'User'
  }],
  // Hearts (separate from likes - for love/favorite)
  hearts: [{
    type: Schema.Types.ObjectId,
    ref: 'User'
  }],
  // Retweets/Shares
  retweets: [{
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User'
    },
    retweetedAt: {
      type: Date,
      default: Date.now
    }
  }],
  // If this post is a retweet, reference the original
  retweetOf: {
    type: Schema.Types.ObjectId,
    ref: 'ForumPost',
    default: null
  },
  // Comment count (denormalized for performance)
  comments_count: {
    type: Number,
    default: 0,
    min: 0
  },
  views: {
    type: Number,
    default: 0,
    min: 0
  },
  isPinned: {
    type: Boolean,
    default: false
  },
  isLocked: {
    type: Boolean,
    default: false
  },
  // File attachments
  attachments: [{
    filename: String,
    originalName: String,
    size: Number,
    sizeFormatted: String,
    mimetype: String,
    category: {
      type: String,
      enum: ['archive', 'code', 'image', 'document', 'sql', 'other']
    },
    icon: String,
    color: String,
    extension: String,
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }]
}, {
  timestamps: true // adds createdAt & updatedAt
});

// Indexes for performance
PostSchema.index({ author: 1, createdAt: -1 });
PostSchema.index({ category: 1, createdAt: -1 });
PostSchema.index({ isPinned: -1, createdAt: -1 });

// Virtual for like count
PostSchema.virtual('likes_count').get(function () {
  return this.likes?.length || 0;
});

// Virtual for heart count
PostSchema.virtual('hearts_count').get(function () {
  return this.hearts?.length || 0;
});

// Virtual for retweet count
PostSchema.virtual('retweets_count').get(function () {
  return this.retweets?.length || 0;
});

// Ensure virtuals are included in JSON
PostSchema.set('toJSON', { virtuals: true });
PostSchema.set('toObject', { virtuals: true });

export default mongoose.models.ForumPost || mongoose.model('ForumPost', PostSchema);
