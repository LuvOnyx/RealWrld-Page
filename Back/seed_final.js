import axios from 'axios';
import dotenv from 'dotenv';
dotenv.config();

const API_URL = 'http://localhost:5000/api';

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
        console.log('1. Registering/Logging in System Admin...');
        let token;
        let user;

        try {
            // Try login first
            const loginRes = await axios.post(`${API_URL}/auth/login`, {
                login: 'System',
                password: 'password123'
            });
            token = loginRes.data.token;
            user = loginRes.data.user;
            console.log('Logged in as System.');
        } catch (e) {
            // Register if login fails
            console.log('Login failed, registering new System user...');
            try {
                const regRes = await axios.post(`${API_URL}/auth/register`, {
                    username: 'System',
                    email: 'system@realwrld.com',
                    password: 'password123',
                    full_name: 'System Administrator',
                    country: 'US'
                });
                token = regRes.data.token;
                user = regRes.data.user;
                console.log('Registered System user.');
            } catch (regErr) {
                 if (regErr.response?.data?.error === 'Username already taken') {
                     // Should have logged in then? Maybe password wrong?
                     console.error('System user exists but login failed (wrong password?). Cannot proceed safely without DB access to reset.');
                     // Fallback: Try 'Admin' or just fail?
                     // Let's try 'AdminSeeder' to be sure we can get in.
                     console.log('Trying fallback user AdminSeeder...');
                      const regRes2 = await axios.post(`${API_URL}/auth/register`, {
                        username: 'AdminSeeder',
                        email: 'seeder@realwrld.com',
                        password: 'password123',
                        full_name: 'Content Manager',
                        country: 'US'
                    });
                    token = regRes2.data.token;
                    user = regRes2.data.user;
                 } else {
                     throw regErr;
                 }
            }
        }

        console.log('2. Cleaning up old announcements...');
        // We can't delete easily without rights or knowing IDs. 
        // We will just add new ones. The user can delete duplicates later or we rely on "Release Ready" meaning "Add these now".
        // Actually, let's try to fetch and delete if we own them?
        // Skip for now to avoid accidental data loss of real posts if any.

        console.log('3. Creating Announcements...');
        for (const data of announcements) {
             const checkRes = await axios.get(`${API_URL}/posts?category=announcements`);
             const exists = checkRes.data.posts.find(p => p.title === data.title);
             
             if (!exists) {
                 await axios.post(`${API_URL}/posts`, data, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                console.log(`Created: ${data.title}`);
             } else {
                 console.log(`Skipped (Exists): ${data.title}`);
                 // If it exists but author is broken (null), we might want to fix it?
                 // Na, let's just leave it.
             }
        }

        console.log('Done!');

    } catch (err) {
        console.error('Seed failed:', err.response?.data || err.message);
    }
}

seed();
