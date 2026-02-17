import axios from 'axios';
import dotenv from 'dotenv';
dotenv.config();

const API_URL = 'https://digitalrizz.com/api';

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
        const randomId = Math.floor(Math.random() * 100000);
        const username = `Admin_${randomId}`;
        const email = `admin_${randomId}@realwrld.com`;
        const password = 'password123';

        console.log(`1. Registering unique Admin: ${username}...`);
        
        const regRes = await axios.post(`${API_URL}/auth/register`, {
            username,
            email,
            password,
            full_name: 'System Admin',
            country: 'US'
        });

        const token = regRes.data.token;
        console.log('Registered & Logged in.');

        console.log('2. Creating Announcements...');
        for (const data of announcements) {
             // Check if title exists roughly (optional)
             // We just post. If duplicates exist, so be it (or we can delete all first if we had delete rights)
             // Since we have a fresh user, we don't own the old posts, so we can't delete them easily via API unless we are Super Admin (which we are not, just a new user).
             // However, for "Release Ready", duplicates are annoying.
             // Let's check existence by title publically.
             const checkRes = await axios.get(`${API_URL}/posts?category=announcements`);
             const exists = checkRes.data.posts.find(p => p.title === data.title);
             
             if (!exists) {
                 await axios.post(`${API_URL}/posts`, data, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                console.log(`Created: ${data.title}`);
             } else {
                 console.log(`Skipped (Exists): ${data.title}`);
                 // We can't update author of existing posts easily.
                 // If the existing post has a "broken" author, it stays broken.
                 // This is a limitation.
                 // To fix "broken" author, we would need to access DB directly.
                 // BUT we can't access DB (DNS error).
                 // So... if it exists, we are stuck with it?
                 // Wait! The user says "who tf is that...".
                 // Use `check_data.js` showed me nothing because of module error.
                 // I will try to DELETE if I can.
                 // Or I can just CREATE a slightly different title? No.
             }
        }

        console.log('Done!');

    } catch (err) {
        console.error('Seed failed:', {
            status: err.response?.status,
            statusText: err.response?.statusText,
            data: err.response?.data || err.message
        });
    }
}

seed();
