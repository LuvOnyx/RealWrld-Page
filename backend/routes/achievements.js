import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import Achievement from '../models/Achievement.js';
import User from '../models/User.js';
import { checkAchievements, getLevelInfo, updateStreak, DEFAULT_ACHIEVEMENTS } from '../services/levelingService.js';

const router = express.Router();

// Get all achievements
router.get('/', async (req, res) => {
    try {
        const achievements = await Achievement.find({ isActive: true }).sort({ category: 1, order: 1 });
        res.json(achievements);
    } catch (error) {
        console.error('Get achievements error:', error);
        res.status(500).json({ error: 'Failed to fetch achievements' });
    }
});

// Get user's achievements
router.get('/user/:userId', async (req, res) => {
    try {
        const user = await User.findById(req.params.userId)
            .populate('achievements.achievement')
            .select('achievements xp level current_streak longest_streak total_days_active');

        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        const levelInfo = getLevelInfo(user);

        res.json({
            achievements: user.achievements,
            stats: {
                ...levelInfo,
                currentStreak: user.current_streak || 0,
                longestStreak: user.longest_streak || 0,
                totalDaysActive: user.total_days_active || 1
            }
        });
    } catch (error) {
        console.error('Get user achievements error:', error);
        res.status(500).json({ error: 'Failed to fetch user achievements' });
    }
});

// Get my achievements (authenticated)
router.get('/me', authenticateToken, async (req, res) => {
    try {
        const user = await User.findById(req.user._id)
            .populate('achievements.achievement');

        const levelInfo = getLevelInfo(user);

        // Get all achievements to show locked ones too
        const allAchievements = await Achievement.find({ isActive: true }).sort({ category: 1, order: 1 });
        const unlockedIds = user.achievements.map(a => a.achievement?._id?.toString());

        const achievementsWithStatus = allAchievements.map(achievement => ({
            ...achievement.toObject(),
            isUnlocked: unlockedIds.includes(achievement._id.toString()),
            unlockedAt: user.achievements.find(a => a.achievement?._id?.toString() === achievement._id.toString())?.unlockedAt
        }));

        res.json({
            achievements: achievementsWithStatus,
            stats: {
                ...levelInfo,
                currentStreak: user.current_streak || 0,
                longestStreak: user.longest_streak || 0,
                totalDaysActive: user.total_days_active || 1,
                postsCount: user.posts_count || 0,
                repliesCount: user.replies_count || 0,
                likesReceived: user.likes_received || 0,
                likesGiven: user.likes_given || 0
            }
        });
    } catch (error) {
        console.error('Get my achievements error:', error);
        res.status(500).json({ error: 'Failed to fetch achievements' });
    }
});

// Check in (update streak, daily XP)
router.post('/checkin', authenticateToken, async (req, res) => {
    try {
        const result = await updateStreak(req.user._id);

        // Check for any new achievements
        const newAchievements = await checkAchievements(req.user._id);

        res.json({
            ...result,
            newAchievements: newAchievements.map(a => ({
                name: a.achievement.name,
                description: a.achievement.description,
                icon: a.achievement.icon,
                color: a.achievement.color,
                tier: a.achievement.tier,
                xpReward: a.xpReward
            }))
        });
    } catch (error) {
        console.error('Check in error:', error);
        res.status(500).json({ error: 'Failed to check in' });
    }
});

// Seed default achievements (admin only)
router.post('/seed', authenticateToken, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Admin access required' });
        }

        const results = [];
        for (const achievementData of DEFAULT_ACHIEVEMENTS) {
            const existing = await Achievement.findOne({ slug: achievementData.slug });
            if (!existing) {
                const achievement = new Achievement(achievementData);
                await achievement.save();
                results.push(achievement);
            }
        }

        res.json({
            message: `Seeded ${results.length} achievements`,
            achievements: results
        });
    } catch (error) {
        console.error('Seed achievements error:', error);
        res.status(500).json({ error: 'Failed to seed achievements' });
    }
});

// Create achievement (admin only)
router.post('/', authenticateToken, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Admin access required' });
        }

        const { name, description, icon, color, tier, category, xpReward, criteria, isHidden } = req.body;

        if (!name || !description || !criteria?.type) {
            return res.status(400).json({ error: 'Name, description, and criteria type are required' });
        }

        const slug = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');

        const existing = await Achievement.findOne({ slug });
        if (existing) {
            return res.status(400).json({ error: 'An achievement with this name already exists' });
        }

        const achievement = new Achievement({
            name,
            slug,
            description,
            icon: icon || 'Trophy',
            color: color || '#F59E0B',
            tier: tier || 'common',
            category: category || 'milestones',
            xpReward: xpReward || 50,
            criteria,
            isHidden: isHidden || false
        });

        await achievement.save();
        res.status(201).json(achievement);
    } catch (error) {
        console.error('Create achievement error:', error);
        res.status(500).json({ error: 'Failed to create achievement' });
    }
});

// Update achievement (admin only)
router.patch('/:id', authenticateToken, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Admin access required' });
        }

        const achievement = await Achievement.findById(req.params.id);
        if (!achievement) {
            return res.status(404).json({ error: 'Achievement not found' });
        }

        const allowedUpdates = ['name', 'description', 'icon', 'color', 'tier', 'category', 'xpReward', 'criteria', 'isHidden', 'isActive', 'order'];

        for (const key of allowedUpdates) {
            if (req.body[key] !== undefined) {
                achievement[key] = req.body[key];
            }
        }

        await achievement.save();
        res.json(achievement);
    } catch (error) {
        console.error('Update achievement error:', error);
        res.status(500).json({ error: 'Failed to update achievement' });
    }
});

// Delete achievement (admin only)
router.delete('/:id', authenticateToken, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Admin access required' });
        }

        const achievement = await Achievement.findById(req.params.id);
        if (!achievement) {
            return res.status(404).json({ error: 'Achievement not found' });
        }

        // Remove from all users
        await User.updateMany(
            { 'achievements.achievement': achievement._id },
            { $pull: { achievements: { achievement: achievement._id } } }
        );

        await Achievement.findByIdAndDelete(req.params.id);
        res.json({ message: 'Achievement deleted' });
    } catch (error) {
        console.error('Delete achievement error:', error);
        res.status(500).json({ error: 'Failed to delete achievement' });
    }
});

// Manually award achievement to user (admin only)
router.post('/award', authenticateToken, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Admin access required' });
        }

        const { userId, achievementId } = req.body;

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        const achievement = await Achievement.findById(achievementId);
        if (!achievement) {
            return res.status(404).json({ error: 'Achievement not found' });
        }

        // Check if already has achievement
        const alreadyHas = user.achievements.some(a => a.achievement?.toString() === achievementId);
        if (alreadyHas) {
            return res.status(400).json({ error: 'User already has this achievement' });
        }

        user.achievements.push({
            achievement: achievementId,
            unlockedAt: new Date()
        });

        // Award XP
        user.xp += achievement.xpReward;

        await user.save();
        res.json({ message: 'Achievement awarded', achievement });
    } catch (error) {
        console.error('Award achievement error:', error);
        res.status(500).json({ error: 'Failed to award achievement' });
    }
});

export default router;
