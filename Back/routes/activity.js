import express from 'express';
import Post from '../models/Post.js';
import Reply from '../models/Reply.js';
import User from '../models/User.js';

const router = express.Router();

// Get recent global activity
router.get('/recent', async (req, res) => {
    try {
        const limit = 10; // Items per type to fetch (to ensure we have enough after merge)

        // 1. Fetch recent posts
        const recentPosts = await Post.find({ retweetOf: null }) // Exclude retweets from "new topic" activity? Maybe include? Let's exclude for now to avoid clutter
            .sort({ createdAt: -1 })
            .limit(limit)
            .populate('author', 'username avatar full_name')
            .select('title createdAt author category');

        // 2. Fetch recent replies
        const recentReplies = await Reply.find()
            .sort({ createdAt: -1 })
            .limit(limit)
            .populate('author', 'username avatar full_name')
            .populate('post', 'title')
            .select('content createdAt author post');

        // 3. Fetch new users
        const newUsers = await User.find()
            .sort({ createdAt: -1 })
            .limit(limit)
            .select('username avatar full_name createdAt');

        // Normalize and merge
        const activities = [
            ...recentPosts.map(post => ({
                id: post._id,
                type: 'post',
                user: post.author,
                action: 'created a new topic',
                target: post.title,
                targetId: post._id,
                time: post.createdAt
            })),
            ...recentReplies.map(reply => ({
                id: reply._id,
                type: 'reply',
                user: reply.author,
                action: 'replied to a post',
                target: reply.post?.title || 'a post',
                targetId: reply.post?._id,
                time: reply.createdAt
            })),
            ...newUsers.map(user => ({
                id: user._id,
                type: 'user',
                user: user,
                action: 'joined the community',
                target: null,
                time: user.createdAt || user.created_at // Handle inconsistent naming if any
            }))
        ];

        // Sort by time descending
        activities.sort((a, b) => new Date(b.time) - new Date(a.time));

        // Return top 10
        res.json(activities.slice(0, 10));

    } catch (error) {
        console.error('Activity feed error:', error);
        res.status(500).json({ error: 'Failed to fetch activity feed' });
    }
});

export default router;
