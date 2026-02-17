import mongoose from 'mongoose';

const { Schema } = mongoose;

const ApplicationSchema = new Schema(
  {
    // Applicant Reference
    applicant: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    
    // Basic Info (from form)
    discord_name: {
      type: String,
      required: true,
      trim: true,
    },
    age: {
      type: Number,
      required: true,
      min: 16,
    },
    timezone: {
      type: String,
      required: true,
      trim: true,
    },
    
    // Application Content
    rp_experience: {
      type: String,
      required: true,
      minlength: 100,
    },
    character_backstory: {
      type: String,
      required: true,
      minlength: 50,
    },
    why_join: {
      type: String,
      required: true,
      minlength: 50,
    },
    
    // Agreement
    rules_agreement: {
      type: Boolean,
      required: true,
      default: false,
    },
    
    // Status
    status: {
      type: String,
      enum: ['pending', 'approved', 'denied', 'interview'],
      default: 'pending',
    },
    
    // Review Info
    reviewed_by: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewer_notes: {
      type: String,
      default: '',
      trim: true,
    },
    
    // Timestamps
    submitted_at: {
      type: Date,
      default: Date.now,
    },
    reviewed_at: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true, // adds createdAt & updatedAt
  }
);

/**
 * Indexes
 * Only define compound indexes and unique constraints here
 */

// Ensure one application per user (unique constraint)
ApplicationSchema.index({ applicant: 1 }, { unique: true });

// Find pending applications sorted by submission date (compound index for queries)
ApplicationSchema.index({ status: 1, submitted_at: -1 });

export default mongoose.models.Application || mongoose.model('Application', ApplicationSchema);
