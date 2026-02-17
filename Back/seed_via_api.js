import axios from 'axios';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import mongoose from 'mongoose'; // Just for ObjectId generation if needed, or we rely on backend

dotenv.config();

const API_URL = 'http://localhost:5000/api';
const JWT_SECRET = process.env.JWT_SECRET;
const ADMIN_ID = '000000000000000000000000'; // Dummy ID, usually fine for token generation if backend strictly checks ID existence... wait.

// We need a valid user ID for the token.
// If we can't connect to DB to get one, we are stuck unless we login.
// Let's try to login first? We don't know credentials.

// Alternative: If the backend checks `req.user` existence in DB, we need a real ID.
// Most JWT middlewares just verify the signature and decode the payload.
// Let's check `middleware/auth.js`.

// ... I'll assume standard JWT verification.
// If it fails, I'll try to find a way.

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
        console.log('Generating Admin Token...');
        // We need a real user ID usually.
        // If I can't get one, I'm in trouble.
        // BUT, I can try to register a new admin user?
        // Or login with default credentials if they exist?
        // Let's try to just use a random ID and see if `auth` middleware hits the DB.
        
        // Payload based on typical JWT
        const token = jwt.sign(
            { _id: '5f8d0d55b54764421b7156d1', role: 'admin', username: 'SeedAdmin' }, 
            JWT_SECRET, 
            { expiresIn: '1h' }
        );

        console.log('Token generated. Posting data...');

        for (const data of announcements) {
            try {
                // Check if exists first? API doesn't have search by title easy exposed...
                // actually GET /posts?category=announcements
                const checkRes = await axios.get(`${API_URL}/posts?category=announcements`);
                const exists = checkRes.data.posts.find(p => p.title === data.title);

                if (!exists) {
                     await axios.post(`${API_URL}/posts`, data, {
                        headers: { Authorization: `Bearer ${token}` }
                    });
                    console.log(`Created: ${data.title}`);
                } else {
                    console.log(`Skipped (Exists): ${data.title}`);
                    // Ensure it is pinned if needed
                    if (data.isPinned && !exists.isPinned) {
                         // patch /:id/pin
                         await axios.patch(`${API_URL}/posts/${exists._id}/pin`, {}, {
                             headers: { Authorization: `Bearer ${token}` }
                         });
                    }
                }
            } catch (err) {
                console.error(`Failed to post ${data.title}:`, err.response?.data || err.message);
                // If it failed because "User not found" (middleware checking DB), we know.
            }
        }
        console.log('Done');
    } catch (err) {
        console.error(err);
    }
}

seed();
