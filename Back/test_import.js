console.log('Start');
try {
    const mongoose = await import('mongoose');
    console.log('Mongoose imported');
    const Post = await import('./models/Post.js');
    console.log('Post imported');
} catch (e) {
    console.error(e);
}
