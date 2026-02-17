import mongoose from 'mongoose';
import Post from './models/Post.js';
import User from './models/User.js';
import dotenv from 'dotenv';

dotenv.config();

const announcements = [
  {
    title: "Major Content Update: Season 1 Launch!",
    content: "We're excited to announce the launch of Season 1 with new jobs, vehicles, and a revamped economy system. Experience the thrill of the new heist missions, explore the expanded map, and customize your rides with the new tuning parts. Join us now and start your legacy!",
    category: "announcements",
    image: "https://files.catbox.moe/qm61vm.PNG",
    isPinned: true
  },
  {
    title: "Server Maintenance Scheduled",
    content: "Server will be undergoing maintenance tonight at 3 AM EST for approximately 1 hour to apply critical security patches and performance improvements.",
    category: "announcements",
    isPinned: false
  },
  {
    title: "New Police Vehicles Added",
    content: "The LSPD fleet has been updated with 3 new high-performance interceptors to combat the rising street racing scene. Officers can now requisition the new Vapid Interceptor and the Bravado Buffalo STX.",
    category: "announcements",
    isPinned: false
  }
];

async function seed() {
  try {
    const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/realwrld';
    console.log('Connecting to:', uri.replace(/:([^:@]+)@/, ':****@')); 
    await mongoose.connect(uri);
    console.log('Connected to MongoDB');

    const adminUser = await User.findOne({ role: 'admin' }) || await User.findOne({});
    
    if (!adminUser) {
        console.log('No user found to attribute posts to.');
        process.exit(1);
    }

    console.log(`Creating posts as ${adminUser.username}...`);

    for (const data of announcements) {
      // Check if exists
      const exists = await Post.findOne({ title: data.title });
      if (!exists) {
         await Post.create({
             ...data,
             author: adminUser._id,
             createdAt: new Date()
         });
         console.log(`Created: ${data.title}`);
      } else {
        console.log(`Skipped (Exists): ${data.title}`);
      }
    }

    console.log('Done!');
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

seed();
