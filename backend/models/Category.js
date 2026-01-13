import mongoose from 'mongoose';

const { Schema } = mongoose;

const CategorySchema = new Schema({
    name: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        maxlength: 50
    },
    slug: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    description: {
        type: String,
        default: '',
        maxlength: 200
    },
    icon: {
        type: String,
        default: 'MessageSquare' // Lucide icon name
    },
    color: {
        type: String,
        default: '#8B5CF6' // Purple
    },
    order: {
        type: Number,
        default: 0
    },
    isActive: {
        type: Boolean,
        default: true
    },
    // Stats (denormalized for performance)
    posts_count: {
        type: Number,
        default: 0,
        min: 0
    }
}, {
    timestamps: true
});

// Index for ordering
CategorySchema.index({ order: 1 });
CategorySchema.index({ isActive: 1, order: 1 });

// Pre-save hook to generate slug
CategorySchema.pre('save', function () {
    if (this.isModified('name') && !this.slug) {
        this.slug = this.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    }
});

export default mongoose.models.Category || mongoose.model('Category', CategorySchema);
