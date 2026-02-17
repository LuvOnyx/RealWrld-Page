import axios from 'axios';

async function check() {
    try {
        console.log('Checking https://digitalrizz.com/api/posts?category=announcements ...');
        const res = await axios.get('https://digitalrizz.com/api/posts?category=announcements');
        console.log(`Status: ${res.status}`);
        console.log(`Posts: ${res.data.posts?.length || 0}`);
        if (res.data.posts) {
            res.data.posts.forEach(p => console.log(`- ${p.title} (${p._id})`));
        }
    } catch (e) {
        console.error('Error:', e.message);
        if (e.response) {
            console.error('Response:', e.response.status, e.response.data);
        }
    }
}
check();
