import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import Rank from '../models/Rank.js';
import User from '../models/User.js';

const router = express.Router();

// Default ranks to seed
const defaultRanks = [
    {
        name: 'Newcomer',
        slug: 'newcomer',
        description: 'Just joined the community',
        color: '#6B7280',
        glowColor: '#6B7280',
        icon: 'User',
        style: 'solid',
        isDefault: true,
        order: 0
    },
    {
        name: 'Member',
        slug: 'member',
        description: 'Active community member',
        color: '#10B981',
        glowColor: '#10B981',
        icon: 'UserCheck',
        style: 'solid',
        order: 1
    },
    {
        name: 'Regular',
        slug: 'regular',
        description: 'Trusted regular',
        color: '#3B82F6',
        glowColor: '#3B82F6',
        icon: 'Star',
        style: 'glow',
        order: 2
    },
    {
        name: 'VIP',
        slug: 'vip',
        description: 'Very Important Player',
        color: '#F59E0B',
        glowColor: '#F59E0B',
        icon: 'Crown',
        style: 'gradient',
        gradientFrom: '#F59E0B',
        gradientTo: '#EF4444',
        isSpecial: true,
        order: 3
    },
    {
        name: 'Supporter',
        slug: 'supporter',
        description: 'Community supporter',
        color: '#EC4899',
        glowColor: '#EC4899',
        icon: 'Heart',
        style: 'animated',
        isSpecial: true,
        order: 4
    },
    {
        name: 'OG',
        slug: 'og',
        description: 'Original Gangster - Day one member',
        color: '#8B5CF6',
        glowColor: '#8B5CF6',
        icon: 'Zap',
        style: 'gradient',
        gradientFrom: '#8B5CF6',
        gradientTo: '#06B6D4',
        isSpecial: true,
        order: 5
    },
    {
        name: 'Developer',
        slug: 'developer',
        description: 'Server developer',
        color: '#06B6D4',
        glowColor: '#06B6D4',
        icon: 'Code',
        style: 'glow',
        isSpecial: true,
        order: 6
    },
    {
        name: 'Moderator',
        slug: 'moderator',
        description: 'Forum moderator',
        color: '#F97316',
        glowColor: '#F97316',
        icon: 'Shield',
        style: 'glow',
        permissions: { canPin: true, canLock: true, canModerate: true },
        order: 7
    },
    {
        name: 'Admin',
        slug: 'admin',
        description: 'Server administrator',
        color: '#EF4444',
        glowColor: '#EF4444',
        icon: 'ShieldCheck',
        style: 'animated',
        gradientFrom: '#EF4444',
        gradientTo: '#F97316',
        permissions: { canPin: true, canLock: true, canModerate: true, customBadgeColor: true, prioritySupport: true },
        order: 8
    },
    {
        name: 'Owner',
        slug: 'owner',
        description: 'Server owner',
        color: '#FFD700',
        glowColor: '#FFD700',
        icon: 'Crown',
        style: 'animated',
        gradientFrom: '#FFD700',
        gradientTo: '#FFA500',
        isSpecial: true,
        permissions: { canPin: true, canLock: true, canModerate: true, customBadgeColor: true, prioritySupport: true },
        order: 9
    }
];

// Get all ranks
router.get('/', async (req, res) => {
    try {
        const ranks = await Rank.find({ isActive: true }).sort({ order: 1 });
        res.json(ranks);
    } catch (error) {
        console.error('Get ranks error:', error);
        res.status(500).json({ error: 'Failed to fetch ranks' });
    }
});

// Get single rank
router.get('/:id', async (req, res) => {
    try {
        const rank = await Rank.findById(req.params.id);
        if (!rank) {
            return res.status(404).json({ error: 'Rank not found' });
        }
        res.json(rank);
    } catch (error) {
        console.error('Get rank error:', error);
        res.status(500).json({ error: 'Failed to fetch rank' });
    }
});

// Create rank (admin only)
router.post('/', authenticateToken, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Admin access required' });
        }

        const { name, description, color, glowColor, icon, style, gradientFrom, gradientTo, isSpecial, order, permissions } = req.body;

        if (!name || name.trim().length < 2) {
            return res.status(400).json({ error: 'Rank name is required (min 2 characters)' });
        }

        const slug = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');

        const existing = await Rank.findOne({ slug });
        if (existing) {
            return res.status(400).json({ error: 'A rank with this name already exists' });
        }

        const rank = new Rank({
            name: name.trim(),
            slug,
            description: description?.trim() || '',
            color: color || '#8B5CF6',
            glowColor: glowColor || color || '#8B5CF6',
            icon: icon || 'Star',
            style: style || 'solid',
            gradientFrom,
            gradientTo,
            isSpecial: isSpecial || false,
            order: order || 0,
            permissions: permissions || {},
            createdBy: req.user._id
        });

        await rank.save();
        res.status(201).json(rank);
    } catch (error) {
        console.error('Create rank error:', error);
        res.status(500).json({ error: 'Failed to create rank' });
    }
});

// Update rank (admin only)
router.patch('/:id', authenticateToken, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Admin access required' });
        }

        const rank = await Rank.findById(req.params.id);
        if (!rank) {
            return res.status(404).json({ error: 'Rank not found' });
        }

        const allowedUpdates = ['name', 'description', 'color', 'glowColor', 'icon', 'style', 'gradientFrom', 'gradientTo', 'isSpecial', 'order', 'permissions', 'isActive'];

        for (const key of allowedUpdates) {
            if (req.body[key] !== undefined) {
                rank[key] = req.body[key];
            }
        }

        await rank.save();
        res.json(rank);
    } catch (error) {
        console.error('Update rank error:', error);
        res.status(500).json({ error: 'Failed to update rank' });
    }
});

// Delete rank (admin only)
router.delete('/:id', authenticateToken, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Admin access required' });
        }

        const rank = await Rank.findById(req.params.id);
        if (!rank) {
            return res.status(404).json({ error: 'Rank not found' });
        }

        // Remove this rank from all users
        await User.updateMany(
            { ranks: rank._id },
            { $pull: { ranks: rank._id } }
        );
        await User.updateMany(
            { primaryRank: rank._id },
            { $set: { primaryRank: null } }
        );

        await Rank.findByIdAndDelete(req.params.id);
        res.json({ message: 'Rank deleted successfully' });
    } catch (error) {
        console.error('Delete rank error:', error);
        res.status(500).json({ error: 'Failed to delete rank' });
    }
});

// Assign rank to user (admin only)
router.post('/assign', authenticateToken, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Admin access required' });
        }

        const { userId, rankId, setPrimary } = req.body;

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        const rank = await Rank.findById(rankId);
        if (!rank) {
            return res.status(404).json({ error: 'Rank not found' });
        }

        // Add rank if not already assigned
        if (!user.ranks.includes(rankId)) {
            user.ranks.push(rankId);
        }

        // Set as primary if requested or if it's their first rank
        if (setPrimary || user.ranks.length === 1) {
            user.primaryRank = rankId;
        }

        await user.save();
        await user.populate('ranks primaryRank');

        res.json(user);
    } catch (error) {
        console.error('Assign rank error:', error);
        res.status(500).json({ error: 'Failed to assign rank' });
    }
});

// Remove rank from user (admin only)
router.post('/remove', authenticateToken, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Admin access required' });
        }

        const { userId, rankId } = req.body;

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        user.ranks = user.ranks.filter(r => r.toString() !== rankId);

        // If we removed the primary rank, set to first available or null
        if (user.primaryRank?.toString() === rankId) {
            user.primaryRank = user.ranks.length > 0 ? user.ranks[0] : null;
        }

        await user.save();
        await user.populate('ranks primaryRank');

        res.json(user);
    } catch (error) {
        console.error('Remove rank error:', error);
        res.status(500).json({ error: 'Failed to remove rank' });
    }
});

// Set primary rank (admin only)
router.post('/set-primary', authenticateToken, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Admin access required' });
        }

        const { userId, rankId } = req.body;

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        // Verify user has this rank
        if (!user.ranks.includes(rankId)) {
            return res.status(400).json({ error: 'User does not have this rank' });
        }

        user.primaryRank = rankId;
        await user.save();
        await user.populate('ranks primaryRank');

        res.json(user);
    } catch (error) {
        console.error('Set primary rank error:', error);
        res.status(500).json({ error: 'Failed to set primary rank' });
    }
});

// Seed default ranks (admin only)
router.post('/seed', authenticateToken, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Admin access required' });
        }

        const results = [];
        for (const rankData of defaultRanks) {
            const existing = await Rank.findOne({ slug: rankData.slug });
            if (!existing) {
                const rank = new Rank({ ...rankData, createdBy: req.user._id });
                await rank.save();
                results.push(rank);
            }
        }

        res.json({
            message: `Seeded ${results.length} ranks`,
            ranks: results
        });
    } catch (error) {
        console.error('Seed ranks error:', error);
        res.status(500).json({ error: 'Failed to seed ranks' });
    }
});

// Promote first user to admin (one-time setup)
router.post('/setup-admin', async (req, res) => {
    try {
        // Find the first user or specific email
        const { email } = req.body;

        let user;
        if (email) {
            user = await User.findOne({ email });
        } else {
            user = await User.findOne().sort({ created_at: 1 });
        }

        if (!user) {
            return res.status(404).json({ error: 'No users found' });
        }

        // Check if there's already an admin
        const existingAdmin = await User.findOne({ role: 'admin' });
        if (existingAdmin && existingAdmin._id.toString() !== user._id.toString()) {
            return res.status(400).json({ error: 'An admin already exists', admin: existingAdmin.email });
        }

        user.role = 'admin';
        await user.save();

        // Also seed default ranks
        for (const rankData of defaultRanks) {
            const existing = await Rank.findOne({ slug: rankData.slug });
            if (!existing) {
                const rank = new Rank({ ...rankData, createdBy: user._id });
                await rank.save();
            }
        }

        // Assign Owner rank to this user
        const ownerRank = await Rank.findOne({ slug: 'owner' });
        if (ownerRank && !user.ranks.includes(ownerRank._id)) {
            user.ranks.push(ownerRank._id);
            user.primaryRank = ownerRank._id;
            await user.save();
        }

        res.json({
            message: `User ${user.email} is now admin with Owner rank`,
            user: { id: user._id, email: user.email, username: user.username, role: user.role }
        });
    } catch (error) {
        console.error('Setup admin error:', error);
        res.status(500).json({ error: 'Failed to setup admin' });
    }
});

export default router;
