import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import Post from '../models/Post.js';
import User from '../models/User.js';
import Notification from '../models/Notifications.js';
import Category from '../models/Category.js';

const router = express.Router();

// Get all posts (with pagination)
router.get('/', async (req, res) => {
    try {
        const { category, page = 1, limit = 20, sort = '-createdAt' } = req.query;
        const query = {};

        if (category && category !== 'all') {
            query.category = category;
        }

        // Only show original posts by default, not retweets
        query.retweetOf = null;

        const posts = await Post.find(query)
            .populate('author', 'username avatar role full_name')
            .populate('likes', 'username')
            .populate('hearts', 'username')
            .populate('retweets.user', 'username avatar')
            .populate('retweetOf')
            .sort(sort === 'popular' ? { likes: -1, createdAt: -1 } : { isPinned: -1, createdAt: -1 })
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

// Get single post by ID
router.get('/:id', async (req, res) => {
    try {
        const post = await Post.findByIdAndUpdate(
            req.params.id,
            { $inc: { views: 1 } },
            { new: true }
        )
            .populate('author', 'username avatar role full_name bio')
            .populate('likes', 'username avatar')
            .populate('hearts', 'username avatar')
            .populate('retweets.user', 'username avatar')
            .populate({
                path: 'retweetOf',
                populate: { path: 'author', select: 'username avatar role' }
            });

        if (!post) {
            return res.status(404).json({ error: 'Post not found' });
        }

        res.json(post);
    } catch (error) {
        console.error('Get post error:', error);
        res.status(500).json({ error: 'Failed to fetch post' });
    }
});

// Create new post
router.post('/', authenticateToken, async (req, res) => {
    try {
        const { title, content, category, image } = req.body;

        // Validation
        if (!title || title.length < 3) {
            return res.status(400).json({ error: 'Title must be at least 3 characters' });
        }
        if (!content || content.length < 10) {
            return res.status(400).json({ error: 'Content must be at least 10 characters' });
        }

        const post = new Post({
            title,
            content,
            category: category || 'general',
            image,
            author: req.user._id
        });

        await post.save();
        await post.populate('author', 'username avatar role full_name');

        // Update user's post count and XP (Gamification)
        const user = await User.findById(req.user._id);
        user.posts_count += 1;
        user.posts.push(post._id);
        
        // Add XP for creating a post (e.g., 50 XP)
        const XP_REWARD = 50;
        user.xp += XP_REWARD;
        
        // Simple Level Up Logic (Level * 100 XP needed for next level)
        // e.g. Level 1 -> 100 XP needed. Level 2 -> 200 XP needed.
        const xpNeeded = user.level * 100;
        if (user.xp >= xpNeeded) {
            user.level += 1;
            user.xp -= xpNeeded; // Optional: Reset XP or keep accumulating?
            // Usually keeping accumulated XP is better for total stats, but let's stick to "XP towards next level" visual
            // actually, let's keep it simple: Cumulative XP?
            // The User model has `xp` and `level`. 
            // If `xp` is "current progress", then subtracting is correct.
            // If `xp` is "total lifetime", then we calculate level from total.
            // Looking at `User.js` schema: `xp` (default 0), `level` (default 1).
            // `xpProgress` in frontend suggests it expects relative progress.
            // So: Subtracting XP on level up is the way relative progress works.
        }
        
        await user.save();

        // Update category post count
        if (category) {
            await Category.findOneAndUpdate(
                { slug: category },
                { $inc: { posts_count: 1 } }
            );
        }

        res.status(201).json(post);
    } catch (error) {
        console.error('Create post error:', error);
        res.status(500).json({ error: 'Failed to create post' });
    }
});

// Update post
router.patch('/:id', authenticateToken, async (req, res) => {
    try {
        const post = await Post.findById(req.params.id);

        if (!post) {
            return res.status(404).json({ error: 'Post not found' });
        }

        // Only author or admin can edit
        if (post.author.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Not authorized to edit this post' });
        }

        const { title, content, category, image } = req.body;

        if (title) post.title = title;
        if (content) post.content = content;
        if (category) post.category = category;
        if (image !== undefined) post.image = image;

        await post.save();
        await post.populate('author', 'username avatar role full_name');

        res.json(post);
    } catch (error) {
        console.error('Update post error:', error);
        res.status(500).json({ error: 'Failed to update post' });
    }
});

// Delete post
router.delete('/:id', authenticateToken, async (req, res) => {
    try {
        const post = await Post.findById(req.params.id);

        if (!post) {
            return res.status(404).json({ error: 'Post not found' });
        }

        // Only author or admin can delete
        if (post.author.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Not authorized to delete this post' });
        }

        // Update user's post count
        await User.findByIdAndUpdate(post.author, {
            $inc: { posts_count: -1 },
            $pull: { posts: post._id }
        });

        await Post.findByIdAndDelete(req.params.id);

        res.json({ message: 'Post deleted successfully' });
    } catch (error) {
        console.error('Delete post error:', error);
        res.status(500).json({ error: 'Failed to delete post' });
    }
});

// Toggle like on post
router.post('/:id/like', authenticateToken, async (req, res) => {
    try {
        const post = await Post.findById(req.params.id);

        if (!post) {
            return res.status(404).json({ error: 'Post not found' });
        }

        const userId = req.user._id;
        const hasLiked = post.likes.includes(userId);

        if (hasLiked) {
            // Unlike
            post.likes = post.likes.filter(id => id.toString() !== userId.toString());
        } else {
            // Like
            post.likes.push(userId);

            // Create notification (don't notify yourself)
            if (post.author.toString() !== userId.toString()) {
                await Notification.create({
                    recipient: post.author,
                    type: 'post_like',
                    message: `${req.user.username} liked your post "${post.title.substring(0, 30)}..."`,
                    relatedPost: post._id,
                    relatedUser: userId
                });
            }
        }

        await post.save();
        await post.populate('likes', 'username avatar');

        res.json({
            likes: post.likes,
            likes_count: post.likes.length,
            hasLiked: !hasLiked
        });
    } catch (error) {
        console.error('Like post error:', error);
        res.status(500).json({ error: 'Failed to like post' });
    }
});

// Toggle heart on post
router.post('/:id/heart', authenticateToken, async (req, res) => {
    try {
        const post = await Post.findById(req.params.id);

        if (!post) {
            return res.status(404).json({ error: 'Post not found' });
        }

        const userId = req.user._id;
        const hasHearted = post.hearts.includes(userId);

        if (hasHearted) {
            // Un-heart
            post.hearts = post.hearts.filter(id => id.toString() !== userId.toString());
        } else {
            // Heart
            post.hearts.push(userId);

            // Create notification
            if (post.author.toString() !== userId.toString()) {
                await Notification.create({
                    recipient: post.author,
                    type: 'post_heart',
                    message: `${req.user.username} loved your post "${post.title.substring(0, 30)}..."`,
                    relatedPost: post._id,
                    relatedUser: userId
                });
            }
        }

        await post.save();
        await post.populate('hearts', 'username avatar');

        res.json({
            hearts: post.hearts,
            hearts_count: post.hearts.length,
            hasHearted: !hasHearted
        });
    } catch (error) {
        console.error('Heart post error:', error);
        res.status(500).json({ error: 'Failed to heart post' });
    }
});

// Retweet post to profile
router.post('/:id/retweet', authenticateToken, async (req, res) => {
    try {
        const originalPost = await Post.findById(req.params.id);

        if (!originalPost) {
            return res.status(404).json({ error: 'Post not found' });
        }

        const userId = req.user._id;

        // Check if already retweeted
        const hasRetweeted = originalPost.retweets.some(
            rt => rt.user.toString() === userId.toString()
        );

        if (hasRetweeted) {
            // Un-retweet: remove from retweets array
            originalPost.retweets = originalPost.retweets.filter(
                rt => rt.user.toString() !== userId.toString()
            );
            await originalPost.save();

            // Also delete the retweet post if exists
            await Post.findOneAndDelete({
                author: userId,
                retweetOf: originalPost._id
            });

            res.json({
                retweets: originalPost.retweets,
                retweets_count: originalPost.retweets.length,
                hasRetweeted: false
            });
        } else {
            // Retweet: add to original post's retweets
            originalPost.retweets.push({ user: userId });
            await originalPost.save();

            // Create a retweet post on user's profile
            const retweetPost = new Post({
                title: `RT: ${originalPost.title}`,
                content: originalPost.content,
                category: originalPost.category,
                image: originalPost.image,
                author: userId,
                retweetOf: originalPost._id
            });
            await retweetPost.save();

            // Create notification
            if (originalPost.author.toString() !== userId.toString()) {
                await Notification.create({
                    recipient: originalPost.author,
                    type: 'post_retweet',
                    message: `${req.user.username} shared your post "${originalPost.title.substring(0, 30)}..."`,
                    relatedPost: originalPost._id,
                    relatedUser: userId
                });
            }

            await originalPost.populate('retweets.user', 'username avatar');

            res.json({
                retweets: originalPost.retweets,
                retweets_count: originalPost.retweets.length,
                hasRetweeted: true,
                retweetPost
            });
        }
    } catch (error) {
        console.error('Retweet post error:', error);
        res.status(500).json({ error: 'Failed to retweet post' });
    }
});

// Pin/Unpin post (admin/moderator only)
router.patch('/:id/pin', authenticateToken, async (req, res) => {
    try {
        if (req.user.role !== 'admin' && req.user.role !== 'moderator') {
            return res.status(403).json({ error: 'Admin/moderator access required' });
        }

        const post = await Post.findById(req.params.id);
        if (!post) {
            return res.status(404).json({ error: 'Post not found' });
        }

        post.isPinned = !post.isPinned;
        await post.save();

        res.json({ isPinned: post.isPinned });
    } catch (error) {
        console.error('Pin post error:', error);
        res.status(500).json({ error: 'Failed to pin post' });
    }
});

// Lock/Unlock post (admin/moderator only)
router.patch('/:id/lock', authenticateToken, async (req, res) => {
    try {
        if (req.user.role !== 'admin' && req.user.role !== 'moderator') {
            return res.status(403).json({ error: 'Admin/moderator access required' });
        }

        const post = await Post.findById(req.params.id);
        if (!post) {
            return res.status(404).json({ error: 'Post not found' });
        }

        post.isLocked = !post.isLocked;
        await post.save();

        res.json({ isLocked: post.isLocked });
    } catch (error) {
        console.error('Lock post error:', error);
        res.status(500).json({ error: 'Failed to lock post' });
    }
});

// Get user's posts (for profile)
router.get('/user/:userId', async (req, res) => {
    try {
        const { page = 1, limit = 10 } = req.query;

        const posts = await Post.find({ author: req.params.userId })
            .populate('author', 'username avatar role')
            .populate('retweetOf')
            .sort({ createdAt: -1 })
            .limit(parseInt(limit))
            .skip((parseInt(page) - 1) * parseInt(limit));

        const total = await Post.countDocuments({ author: req.params.userId });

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
        console.error('Get user posts error:', error);
        res.status(500).json({ error: 'Failed to fetch user posts' });
    }
});

export default router;
