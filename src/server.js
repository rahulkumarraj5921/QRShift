const app = require('./app');
const { connectDB } = require('./config/db');

const PORT = process.env.PORT || 3000;

async function start() {
  try {
    if (process.env.MONGODB_URI) {
      await connectDB();
      console.log('✓ Connected to MongoDB Atlas');
    } else {
      console.warn('! MONGODB_URI not set. Copy .env.example to .env and add your Atlas URI.');
    }

    app.listen(PORT, () => {
      console.log(`✓ QRShift server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

start();
