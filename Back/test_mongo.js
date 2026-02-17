import mongoose from 'mongoose';

const mongoURI = 'mongodb://localhost:27017/realwrld';

console.log('Testing connection to:', mongoURI);

try {
    await mongoose.connect(mongoURI, { serverSelectionTimeoutMS: 2000 });
    console.log('Connected successfully!');
    await mongoose.disconnect();
} catch (err) {
    console.error('Connection failed:', err.message);
}
console.log('Done');
