import mongoose from 'mongoose';

const { Schema } = mongoose;

const AchievementSchema = new Schema({
    // Achievement info
    name: {
        type: String,
        required: true,
        unique: true
    },

    slug: {
        type: String,
        required: true,
        unique: true,
        lowercase: true
    },

    description: {
        type: String,
        required: true
    },

    // Visual
    icon: {
        type: String,
        default: 'Trophy' // Lucide icon name
    },

    color: {
        type: String,
        default: '#F59E0B'
    },

    // Rarity/Tier
    tier: {
        type: String,
        enum: ['common', 'uncommon', 'rare', 'epic', 'legendary'],
        default: 'common'
    },

    // XP reward for unlocking
    xpReward: {
        type: Number,
        default: 50
    },

    // Category for grouping
    category: {
        type: String,
        enum: ['posts', 'social', 'engagement', 'milestones', 'special'],
        default: 'milestones'
    },

    // Unlock criteria
    criteria: {
        type: {
            type: String,
            enum: ['posts_count', 'replies_count', 'likes_received', 'likes_given', 'days_active', 'level', 'rank', 'streak', 'first_action', 'custom'],
            required: true
        },
        threshold: {
            type: Number,
            default: 1
        },
        rankSlug: String, // For rank-based achievements
        customCheck: String // For special achievements
    },

    // Display
    isHidden: {
        type: Boolean,
        default: false // Hidden achievements don't show until unlocked
    },

    isActive: {
        type: Boolean,
        default: true
    },

    order: {
        type: Number,
        default: 0
    }
}, {
    timestamps: true
});

// Pre-save hook for slug
AchievementSchema.pre('save', function () {
    if (this.isModified('name') && !this.slug) {
        this.slug = this.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    }
});

export default mongoose.models.Achievement || mongoose.model('Achievement', AchievementSchema);
