import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { authenticateToken } from '../middleware/auth.js';
import { v2 as cloudinary } from 'cloudinary';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configure Cloudinary
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

const router = express.Router();

// Create uploads directories if they don't exist
const uploadsDir = path.join(__dirname, '../uploads');
const postsDir = path.join(uploadsDir, 'posts');
const avatarsDir = path.join(uploadsDir, 'avatars');
const coversDir = path.join(uploadsDir, 'covers');

[uploadsDir, postsDir, avatarsDir, coversDir].forEach(dir => {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
});

// Allowed file types
const ALLOWED_TYPES = {
    // Archives
    'application/zip': { ext: '.zip', category: 'archive' },
    'application/x-zip-compressed': { ext: '.zip', category: 'archive' },
    'application/x-rar-compressed': { ext: '.rar', category: 'archive' },
    'application/vnd.rar': { ext: '.rar', category: 'archive' },
    'application/x-7z-compressed': { ext: '.7z', category: 'archive' },

    // Scripts/Code
    'text/x-lua': { ext: '.lua', category: 'code' },
    'application/javascript': { ext: '.js', category: 'code' },
    'text/javascript': { ext: '.js', category: 'code' },
    'application/json': { ext: '.json', category: 'code' },
    'text/plain': { ext: '.txt', category: 'document' },
    'text/xml': { ext: '.xml', category: 'code' },
    'text/x-python': { ext: '.py', category: 'code' },

    // Images
    'image/png': { ext: '.png', category: 'image' },
    'image/jpeg': { ext: '.jpg', category: 'image' },
    'image/gif': { ext: '.gif', category: 'image' },
    'image/webp': { ext: '.webp', category: 'image' },

    // Documents
    'application/pdf': { ext: '.pdf', category: 'document' },
    'text/markdown': { ext: '.md', category: 'document' },

    // Config files (treat as text)
    'application/octet-stream': { ext: '', category: 'other' }, // Will use original extension
};

// File extensions to allow even if mime type is octet-stream
const ALLOWED_EXTENSIONS = [
    '.zip', '.rar', '.7z', '.tar', '.gz',
    '.lua', '.js', '.json', '.cfg', '.ini', '.xml', '.yml', '.yaml',
    '.txt', '.md', '.pdf',
    '.png', '.jpg', '.jpeg', '.gif', '.webp',
    '.py', '.html', '.css', '.sql'
];

// Max file size: 50MB
const MAX_FILE_SIZE = 50 * 1024 * 1024;

// Configure multer storage
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, postsDir);
    },
    filename: (req, file, cb) => {
        // Generate unique filename
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(file.originalname).toLowerCase();
        const safeName = file.originalname
            .replace(/[^a-zA-Z0-9.-]/g, '_')
            .substring(0, 50);
        cb(null, `${uniqueSuffix}-${safeName}`);
    }
});

// File filter
const fileFilter = (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const mimeType = file.mimetype;

    // Check if extension is allowed
    if (ALLOWED_EXTENSIONS.includes(ext)) {
        return cb(null, true);
    }

    // Check if mime type is allowed
    if (ALLOWED_TYPES[mimeType]) {
        return cb(null, true);
    }

    cb(new Error(`File type not allowed: ${ext} (${mimeType})`), false);
};

const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: MAX_FILE_SIZE,
        files: 5 // Max 5 files per upload
    }
});

// Get file category and icon based on extension
const getFileInfo = (filename) => {
    const ext = path.extname(filename).toLowerCase();

    const categories = {
        archive: { icon: 'Archive', color: '#F59E0B', extensions: ['.zip', '.rar', '.7z', '.tar', '.gz'] },
        code: { icon: 'Code', color: '#3B82F6', extensions: ['.lua', '.js', '.json', '.py', '.xml', '.yml', '.yaml', '.cfg', '.ini'] },
        image: { icon: 'Image', color: '#10B981', extensions: ['.png', '.jpg', '.jpeg', '.gif', '.webp'] },
        document: { icon: 'FileText', color: '#8B5CF6', extensions: ['.txt', '.md', '.pdf', '.html', '.css'] },
        sql: { icon: 'Database', color: '#EC4899', extensions: ['.sql'] }
    };

    for (const [category, info] of Object.entries(categories)) {
        if (info.extensions.includes(ext)) {
            return { category, icon: info.icon, color: info.color, extension: ext };
        }
    }

    return { category: 'other', icon: 'File', color: '#6B7280', extension: ext };
};

// Format file size
const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

// Upload files for a post
router.post('/upload', authenticateToken, upload.array('files', 5), async (req, res) => {
    try {
        if (!req.files || req.files.length === 0) {
            return res.status(400).json({ error: 'No files uploaded' });
        }

        const uploadedFiles = req.files.map(file => {
            const fileInfo = getFileInfo(file.originalname);

            return {
                id: file.filename.split('-')[0], // Use timestamp as ID
                filename: file.filename,
                originalName: file.originalname,
                size: file.size,
                sizeFormatted: formatFileSize(file.size),
                mimetype: file.mimetype,
                ...fileInfo,
                uploadedBy: req.user._id,
                uploadedAt: new Date()
            };
        });

        res.json({
            message: `${uploadedFiles.length} file(s) uploaded successfully`,
            files: uploadedFiles
        });
    } catch (error) {
        console.error('Upload error:', error);
        res.status(500).json({ error: error.message || 'Failed to upload files' });
    }
});

// Download/serve a file
router.get('/download/:filename', async (req, res) => {
    try {
        const { filename } = req.params;
        const filePath = path.join(postsDir, filename);

        // Security check - prevent directory traversal
        if (!filePath.startsWith(postsDir)) {
            return res.status(403).json({ error: 'Access denied' });
        }

        if (!fs.existsSync(filePath)) {
            return res.status(404).json({ error: 'File not found' });
        }

        // Get original filename from the stored filename
        const parts = filename.split('-');
        const originalName = parts.slice(2).join('-') || filename;

        res.download(filePath, originalName);
    } catch (error) {
        console.error('Download error:', error);
        res.status(500).json({ error: 'Failed to download file' });
    }
});

// Delete a file (for the uploader or admin)
router.delete('/:filename', authenticateToken, async (req, res) => {
    try {
        const { filename } = req.params;
        const filePath = path.join(postsDir, filename);

        // Security check
        if (!filePath.startsWith(postsDir)) {
            return res.status(403).json({ error: 'Access denied' });
        }

        if (!fs.existsSync(filePath)) {
            return res.status(404).json({ error: 'File not found' });
        }

        // TODO: Add permission check - verify user owns the file or is admin

        fs.unlinkSync(filePath);
        res.json({ message: 'File deleted' });
    } catch (error) {
        console.error('Delete error:', error);
        res.status(500).json({ error: 'Failed to delete file' });
    }
});

// Error handling middleware for multer
router.use((error, req, res, next) => {
    if (error instanceof multer.MulterError) {
        if (error.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({ error: 'File too large. Maximum size is 50MB.' });
        }
        if (error.code === 'LIMIT_FILE_COUNT') {
            return res.status(400).json({ error: 'Too many files. Maximum is 5 files.' });
        }
        return res.status(400).json({ error: error.message });
    }

    if (error) {
        return res.status(400).json({ error: error.message });
    }

    next();
});

// ============================================
// PROFILE IMAGE UPLOADS (Avatar & Cover)
// ============================================

import User from '../models/User.js';

// Avatar storage config (max 2MB)
const avatarStorage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, avatarsDir),
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, `${req.user._id}-${Date.now()}${ext}`);
    }
});

const avatarUpload = multer({
    storage: avatarStorage,
    limits: { fileSize: 2 * 1024 * 1024 }, // 2MB
    fileFilter: (req, file, cb) => {
        const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Only image files are allowed (jpg, png, gif, webp)'), false);
        }
    }
});

// Cover storage config (max 5MB)
const coverStorage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, coversDir),
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, `${req.user._id}-${Date.now()}${ext}`);
    }
});

const coverUpload = multer({
    storage: coverStorage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
    fileFilter: (req, file, cb) => {
        const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Only image files are allowed (jpg, png, gif, webp)'), false);
        }
    }
});

// Upload avatar to Cloudinary
router.post('/avatar', authenticateToken, avatarUpload.single('avatar'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No image uploaded' });
        }

        const user = await User.findById(req.user._id);

        // Delete old avatar from Cloudinary if exists
        if (user.avatar && user.avatar.includes('cloudinary.com')) {
            const publicId = user.avatar.split('/').pop().split('.')[0];
            try {
                await cloudinary.uploader.destroy(`avatars/${publicId}`);
            } catch (e) {
                console.log('Old avatar not found in cloudinary');
            }
        }

        // Upload to Cloudinary with optimizations
        const result = await cloudinary.uploader.upload(req.file.path, {
            folder: 'avatars',
            public_id: `user_${req.user._id}_${Date.now()}`,
            transformation: [
                { width: 256, height: 256, crop: 'fill', gravity: 'face' },
                { quality: 'auto', fetch_format: 'auto' }
            ]
        });

        // Delete local temp file
        fs.unlinkSync(req.file.path);

        // Update user with Cloudinary URL
        user.avatar = result.secure_url;
        await user.save();

        res.json({
            message: 'Avatar uploaded successfully',
            avatar: result.secure_url
        });
    } catch (error) {
        console.error('Avatar upload error:', error);
        // Clean up temp file on error
        if (req.file?.path && fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
        }
        res.status(500).json({ error: 'Failed to upload avatar', details: error.message });
    }
});

// Upload cover image to Cloudinary
router.post('/cover', authenticateToken, coverUpload.single('cover'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No image uploaded' });
        }

        const user = await User.findById(req.user._id);

        // Delete old cover from Cloudinary if exists
        if (user.cover_image && user.cover_image.includes('cloudinary.com')) {
            const publicId = user.cover_image.split('/').pop().split('.')[0];
            try {
                await cloudinary.uploader.destroy(`covers/${publicId}`);
            } catch (e) {
                console.log('Old cover not found in cloudinary');
            }
        }

        // Upload to Cloudinary with optimizations
        const result = await cloudinary.uploader.upload(req.file.path, {
            folder: 'covers',
            public_id: `user_${req.user._id}_${Date.now()}`,
            transformation: [
                { width: 1200, height: 400, crop: 'fill', gravity: 'auto' },
                { quality: 'auto', fetch_format: 'auto' }
            ]
        });

        // Delete local temp file
        fs.unlinkSync(req.file.path);

        // Update user with Cloudinary URL
        user.cover_image = result.secure_url;
        await user.save();

        res.json({
            message: 'Cover image uploaded successfully',
            cover_image: result.secure_url
        });
    } catch (error) {
        console.error('Cover upload error:', error);
        // Clean up temp file on error
        if (req.file?.path && fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
        }
        res.status(500).json({ error: 'Failed to upload cover image' });
    }
});

// Serve local avatar images (fallback for old uploads)
router.get('/avatars/:filename', (req, res) => {
    const filePath = path.join(avatarsDir, req.params.filename);
    if (fs.existsSync(filePath)) {
        res.sendFile(filePath);
    } else {
        res.status(404).json({ error: 'Image not found' });
    }
});

// Serve local cover images (fallback for old uploads)
router.get('/covers/:filename', (req, res) => {
    const filePath = path.join(coversDir, req.params.filename);
    if (fs.existsSync(filePath)) {
        res.sendFile(filePath);
    } else {
        res.status(404).json({ error: 'Image not found' });
    }
});

export default router;
