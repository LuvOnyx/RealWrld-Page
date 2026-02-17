import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import Application from '../models/Application.js';
import User from '../models/User.js';

const router = express.Router();

// Get my application
router.get('/my-application', authenticateToken, async (req, res) => {
  try {
    const application = await Application.findOne({ 
      applicant: req.user._id 
    }).populate('reviewed_by', 'username email');

    if (!application) {
      return res.status(404).json({ error: 'No application found' });
    }

    res.json(application);
  } catch (error) {
    console.error('Get application error:', error);
    res.status(500).json({ error: 'Failed to get application' });
  }
});

// Submit new application
router.post('/submit', authenticateToken, async (req, res) => {
  try {
    const { discord_name, age, timezone, rp_experience, character_backstory, why_join, rules_agreement } = req.body;

    // Validation
    if (!discord_name || !age || !timezone || !rp_experience || !character_backstory || !why_join) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    if (age < 16) {
      return res.status(400).json({ error: 'Must be at least 16 years old' });
    }

    if (rp_experience.length < 100) {
      return res.status(400).json({ error: 'RP experience must be at least 100 characters' });
    }

    if (character_backstory.length < 50 || why_join.length < 50) {
      return res.status(400).json({ error: 'Character backstory and motivation must be at least 50 characters each' });
    }

    if (!rules_agreement) {
      return res.status(400).json({ error: 'You must agree to the rules' });
    }

    // Check if user already has an application
    const existingApp = await Application.findOne({ applicant: req.user._id });
    if (existingApp) {
      return res.status(400).json({ error: 'You have already submitted an application' });
    }

    // Create application
    const application = new Application({
      applicant: req.user._id,
      discord_name,
      age: parseInt(age),
      timezone,
      rp_experience,
      character_backstory,
      why_join,
      rules_agreement
    });

    await application.save();

    res.status(201).json(application);
  } catch (error) {
    console.error('Submit application error:', error);
    res.status(500).json({ error: 'Failed to submit application' });
  }
});

// Get all applications (admin/moderator only)
router.get('/all', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user.role !== 'moderator') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const { status, page = 1, limit = 20 } = req.query;
    const query = status ? { status } : {};

    const applications = await Application.find(query)
      .populate('applicant', 'username email avatar')
      .populate('reviewed_by', 'username email')
      .sort({ submitted_at: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const count = await Application.countDocuments(query);

    res.json({
      applications,
      totalPages: Math.ceil(count / limit),
      currentPage: page,
      total: count
    });
  } catch (error) {
    console.error('Get applications error:', error);
    res.status(500).json({ error: 'Failed to get applications' });
  }
});

// Review application (admin/moderator only)
router.patch('/:id/review', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user.role !== 'moderator') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const { status, reviewer_notes } = req.body;

    if (!['approved', 'denied', 'interview'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const application = await Application.findById(req.params.id);
    if (!application) {
      return res.status(404).json({ error: 'Application not found' });
    }

    application.status = status;
    application.reviewer_notes = reviewer_notes || '';
    application.reviewed_by = req.user._id;
    application.reviewed_at = new Date();

    await application.save();

    // If approved, update user role to 'member'
    if (status === 'approved') {
      await User.findByIdAndUpdate(application.applicant, {
        role: 'member'
      });
    }

    res.json(application);
  } catch (error) {
    console.error('Review application error:', error);
    res.status(500).json({ error: 'Failed to review application' });
  }
});

// Delete application (admin only)
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    const application = await Application.findByIdAndDelete(req.params.id);
    if (!application) {
      return res.status(404).json({ error: 'Application not found' });
    }

    res.json({ message: 'Application deleted successfully' });
  } catch (error) {
    console.error('Delete application error:', error);
    res.status(500).json({ error: 'Failed to delete application' });
  }
});

export default router;
