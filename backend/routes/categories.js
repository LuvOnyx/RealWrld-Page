import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import Category from '../models/Category.js';

const router = express.Router();

// Get all categories
router.get('/', async (req, res) => {
    try {
        const categories = await Category.find({ isActive: true })
            .sort({ order: 1, name: 1 });

        res.json(categories);
    } catch (error) {
        console.error('Get categories error:', error);
        res.status(500).json({ error: 'Failed to fetch categories' });
    }
});

// Get single category
router.get('/:slug', async (req, res) => {
    try {
        const category = await Category.findOne({
            slug: req.params.slug,
            isActive: true
        });

        if (!category) {
            return res.status(404).json({ error: 'Category not found' });
        }

        res.json(category);
    } catch (error) {
        console.error('Get category error:', error);
        res.status(500).json({ error: 'Failed to fetch category' });
    }
});

// Create category (admin only)
router.post('/', authenticateToken, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Admin access required' });
        }

        const { name, description, icon, color, order } = req.body;

        if (!name || name.trim().length < 2) {
            return res.status(400).json({ error: 'Category name is required (min 2 characters)' });
        }

        // Generate slug from name
        const slug = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');

        // Check if slug already exists
        const existing = await Category.findOne({ slug });
        if (existing) {
            return res.status(400).json({ error: 'A category with this name already exists' });
        }

        const category = new Category({
            name: name.trim(),
            slug,
            description: description?.trim() || '',
            icon: icon || 'MessageSquare',
            color: color || '#8B5CF6',
            order: order || 0
        });

        await category.save();

        res.status(201).json(category);
    } catch (error) {
        console.error('Create category error:', error);
        res.status(500).json({ error: 'Failed to create category' });
    }
});

// Update category (admin only)
router.patch('/:id', authenticateToken, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Admin access required' });
        }

        const category = await Category.findById(req.params.id);
        if (!category) {
            return res.status(404).json({ error: 'Category not found' });
        }

        const { name, description, icon, color, order, isActive } = req.body;

        if (name !== undefined) {
            category.name = name.trim();
            category.slug = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
        }
        if (description !== undefined) category.description = description.trim();
        if (icon !== undefined) category.icon = icon;
        if (color !== undefined) category.color = color;
        if (order !== undefined) category.order = order;
        if (isActive !== undefined) category.isActive = isActive;

        await category.save();

        res.json(category);
    } catch (error) {
        console.error('Update category error:', error);
        res.status(500).json({ error: 'Failed to update category' });
    }
});

// Delete category (admin only)
router.delete('/:id', authenticateToken, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Admin access required' });
        }

        const category = await Category.findById(req.params.id);
        if (!category) {
            return res.status(404).json({ error: 'Category not found' });
        }

        // Soft delete by setting isActive to false
        category.isActive = false;
        await category.save();

        res.json({ message: 'Category deleted successfully' });
    } catch (error) {
        console.error('Delete category error:', error);
        res.status(500).json({ error: 'Failed to delete category' });
    }
});

// Seed default categories (admin only)
router.post('/seed', authenticateToken, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Admin access required' });
        }

        const defaultCategories = [
            { name: 'General', slug: 'general', description: 'General discussion', icon: 'MessageSquare', color: '#8B5CF6', order: 1 },
            { name: 'Announcements', slug: 'announcements', description: 'Official announcements', icon: 'Megaphone', color: '#F59E0B', order: 0 },
            { name: 'Support', slug: 'support', description: 'Get help from the community', icon: 'HelpCircle', color: '#10B981', order: 2 },
            { name: 'Guides', slug: 'guides', description: 'Tutorials and guides', icon: 'BookOpen', color: '#3B82F6', order: 3 },
            { name: 'Feedback', slug: 'feedback', description: 'Suggestions and feedback', icon: 'MessageCircle', color: '#EC4899', order: 4 },
            { name: 'Off-Topic', slug: 'off-topic', description: 'Casual conversations', icon: 'Coffee', color: '#6B7280', order: 5 }
        ];

        const results = [];
        for (const cat of defaultCategories) {
            const existing = await Category.findOne({ slug: cat.slug });
            if (!existing) {
                const newCat = new Category(cat);
                await newCat.save();
                results.push(newCat);
            }
        }

        res.json({
            message: `Seeded ${results.length} categories`,
            categories: results
        });
    } catch (error) {
        console.error('Seed categories error:', error);
        res.status(500).json({ error: 'Failed to seed categories' });
    }
});

export default router;
