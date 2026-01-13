import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import User from '../models/User.js';
import Post from '../models/Post.js';
import Reply from '../models/Reply.js';
import Category from '../models/Category.js';

const router = express.Router();

// Middleware to check admin role
const requireAdmin = (req, res, next) => {
    if (req.user.role !== 'admin' && req.user.role !== 'moderator') {
        return res.status(403).json({ error: 'Admin or Moderator access required' });
    }
    next();
};

// Get dashboard stats
router.get('/stats', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const [
            totalUsers,
            totalPosts,
            totalReplies,
            totalCategories,
            recentUsers,
            recentPosts
        ] = await Promise.all([
            User.countDocuments(),
            Post.countDocuments(),
            Reply.countDocuments(),
            Category.countDocuments({ isActive: true }),
            User.find().sort({ created_at: -1 }).limit(5).select('username email role created_at avatar'),
            Post.find().sort({ createdAt: -1 }).limit(5).populate('author', 'username avatar').select('title createdAt views isPinned isLocked')
        ]);

        // Get posts in last 7 days
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        const postsThisWeek = await Post.countDocuments({ createdAt: { $gte: weekAgo } });
        const usersThisWeek = await User.countDocuments({ created_at: { $gte: weekAgo } });

        res.json({
            totalUsers,
            totalPosts,
            totalReplies,
            totalCategories,
            postsThisWeek,
            usersThisWeek,
            recentUsers,
            recentPosts
        });
    } catch (error) {
        console.error('Get admin stats error:', error);
        res.status(500).json({ error: 'Failed to fetch stats' });
    }
});

// Get all users (with pagination)
router.get('/users', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { page = 1, limit = 20, search, role } = req.query;

        const query = {};
        if (search) {
            query.$or = [
                { username: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } },
                { full_name: { $regex: search, $options: 'i' } }
            ];
        }
        if (role && role !== 'all') {
            query.role = role;
        }

        const users = await User.find(query)
            .select('-password')
            .sort({ created_at: -1 })
            .limit(parseInt(limit))
            .skip((parseInt(page) - 1) * parseInt(limit));

        const total = await User.countDocuments(query);

        res.json({
            users,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / parseInt(limit))
            }
        });
    } catch (error) {
        console.error('Get users error:', error);
        res.status(500).json({ error: 'Failed to fetch users' });
    }
});

// Update user role
router.patch('/users/:id/role', authenticateToken, requireAdmin, async (req, res) => {
    try {
        // Only full admins can change roles
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Only admins can change user roles' });
        }

        const { role } = req.body;
        if (!['user', 'moderator', 'admin'].includes(role)) {
            return res.status(400).json({ error: 'Invalid role' });
        }

        const user = await User.findByIdAndUpdate(
            req.params.id,
            { role },
            { new: true }
        ).select('-password');

        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        res.json(user);
    } catch (error) {
        console.error('Update user role error:', error);
        res.status(500).json({ error: 'Failed to update user role' });
    }
});

// Ban/unban user
router.patch('/users/:id/ban', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { banned, banReason } = req.body;

        const user = await User.findByIdAndUpdate(
            req.params.id,
            {
                isBanned: banned,
                banReason: banned ? banReason : null,
                bannedAt: banned ? new Date() : null,
                bannedBy: banned ? req.user._id : null
            },
            { new: true }
        ).select('-password');

        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        res.json(user);
    } catch (error) {
        console.error('Ban user error:', error);
        res.status(500).json({ error: 'Failed to update user ban status' });
    }
});

// Get all posts (with pagination and filters)
router.get('/posts', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { page = 1, limit = 20, search, category, status } = req.query;

        const query = {};
        if (search) {
            query.$or = [
                { title: { $regex: search, $options: 'i' } },
                { content: { $regex: search, $options: 'i' } }
            ];
        }
        if (category && category !== 'all') {
            query.category = category;
        }
        if (status === 'pinned') query.isPinned = true;
        if (status === 'locked') query.isLocked = true;

        const posts = await Post.find(query)
            .populate('author', 'username avatar')
            .sort({ createdAt: -1 })
            .limit(parseInt(limit))
            .skip((parseInt(page) - 1) * parseInt(limit));

        const total = await Post.countDocuments(query);

        res.json({
            posts,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / parseInt(limit))
            }
        });
    } catch (error) {
        console.error('Get posts error:', error);
        res.status(500).json({ error: 'Failed to fetch posts' });
    }
});

// Bulk post actions
router.post('/posts/bulk', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { action, postIds } = req.body;

        if (!postIds || !Array.isArray(postIds) || postIds.length === 0) {
            return res.status(400).json({ error: 'Post IDs required' });
        }

        let result;
        switch (action) {
            case 'delete':
                result = await Post.deleteMany({ _id: { $in: postIds } });
                // Also delete associated replies
                await Reply.deleteMany({ post: { $in: postIds } });
                break;
            case 'pin':
                result = await Post.updateMany({ _id: { $in: postIds } }, { isPinned: true });
                break;
            case 'unpin':
                result = await Post.updateMany({ _id: { $in: postIds } }, { isPinned: false });
                break;
            case 'lock':
                result = await Post.updateMany({ _id: { $in: postIds } }, { isLocked: true });
                break;
            case 'unlock':
                result = await Post.updateMany({ _id: { $in: postIds } }, { isLocked: false });
                break;
            default:
                return res.status(400).json({ error: 'Invalid action' });
        }

        res.json({ message: `${action} completed`, affected: result.modifiedCount || result.deletedCount });
    } catch (error) {
        console.error('Bulk post action error:', error);
        res.status(500).json({ error: 'Failed to perform bulk action' });
    }
});

// Delete single post
router.delete('/posts/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const post = await Post.findByIdAndDelete(req.params.id);
        if (!post) {
            return res.status(404).json({ error: 'Post not found' });
        }

        // Delete associated replies
        await Reply.deleteMany({ post: req.params.id });

        res.json({ message: 'Post deleted successfully' });
    } catch (error) {
        console.error('Delete post error:', error);
        res.status(500).json({ error: 'Failed to delete post' });
    }
});

// Update post (admin edit)
router.patch('/posts/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { title, content, category, isPinned, isLocked } = req.body;

        const update = {};
        if (title !== undefined) update.title = title;
        if (content !== undefined) update.content = content;
        if (category !== undefined) update.category = category;
        if (isPinned !== undefined) update.isPinned = isPinned;
        if (isLocked !== undefined) update.isLocked = isLocked;

        const post = await Post.findByIdAndUpdate(req.params.id, update, { new: true })
            .populate('author', 'username avatar');

        if (!post) {
            return res.status(404).json({ error: 'Post not found' });
        }

        res.json(post);
    } catch (error) {
        console.error('Update post error:', error);
        res.status(500).json({ error: 'Failed to update post' });
    }
});

// Get all categories (including inactive for admin)
router.get('/categories', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const categories = await Category.find().sort({ order: 1 });
        res.json(categories);
    } catch (error) {
        console.error('Get categories error:', error);
        res.status(500).json({ error: 'Failed to fetch categories' });
    }
});

// Reorder categories
router.post('/categories/reorder', authenticateToken, requireAdmin, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Admin access required' });
        }

        const { categoryIds } = req.body;

        if (!Array.isArray(categoryIds)) {
            return res.status(400).json({ error: 'Category IDs array required' });
        }

        // Update order for each category
        await Promise.all(
            categoryIds.map((id, index) =>
                Category.findByIdAndUpdate(id, { order: index })
            )
        );

        res.json({ message: 'Categories reordered successfully' });
    } catch (error) {
        console.error('Reorder categories error:', error);
        res.status(500).json({ error: 'Failed to reorder categories' });
    }
});

export default router;
