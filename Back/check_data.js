import mongoose from 'mongoose';
import User from './models/User.js';
import Post from './models/Post.js';
import dotenv from 'dotenv';

dotenv.config();

async function check() {
  try {
    await mongoose.connect('mongodb://localhost:27017/realwrld');
    console.log('Connected to MongoDB');

    const admin = await User.findOne({ role: 'admin' }) || await User.findOne({});
    if (admin) {
        console.log(`Admin User: ${admin.username}, Avatar: ${admin.avatar}`);
        if (!admin.avatar) {
            console.log('Admin has no avatar. Setting default.');
            admin.avatar = "https://github.com/shadcn.png"; // legitimate placeholder
            await admin.save();
            console.log('Admin avatar updated.');
        }
    } else {
        console.log('No admin user found.');
    }

    const posts = await Post.find({ category: 'announcements' });
    console.log(`Found ${posts.length} announcement posts.`);
    posts.forEach(p => console.log(`- ${p.title} (Pinned: ${p.isPinned})`));

    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

check();
