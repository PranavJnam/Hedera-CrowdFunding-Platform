const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const dotenv = require('dotenv');
const connectDB = require('./src/config/database');
const { initHederaClient } = require('./src/config/hedera');
const errorHandler = require('./src/middleware/errorHandler');

// Load environment variables
dotenv.config();

// Connect to database
connectDB();

// Initialize Hedera client
try {
    initHederaClient();
} catch (error) {
    console.error('Failed to initialize Hedera client:', error.message);
    console.error('Please check your Hedera credentials in .env file');
}

// Initialize Express app
const app = express();

// Middleware
app.use(cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Logging middleware
if (process.env.NODE_ENV === 'development') {
    app.use(morgan('dev'));
}

// Health check route
app.get('/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Server is running',
        timestamp: new Date().toISOString()
    });
});

// API Routes
app.use('/api/campaigns', require('./src/routes/campaigns'));
app.use('/api/contributions', require('./src/routes/contributions'));
app.use('/api/admin', require('./src/routes/admin'));

// Welcome route
app.get('/', (req, res) => {
    res.json({
        message: 'Hedera Crowdfunding Platform API',
        version: '1.0.0',
        endpoints: {
            campaigns: '/api/campaigns',
            contributions: '/api/contributions',
            admin: '/api/admin',
            health: '/health'
        }
    });
});

// Error handler (must be last)
app.use(errorHandler);

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'Route not found'
    });
});

// Start server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log('=====================================');
    console.log('Hedera Crowdfunding Platform API');
    console.log('=====================================');
    console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode`);
    console.log(`Server running on port ${PORT}`);
    console.log(`Health check: http://localhost:${PORT}/health`);
    console.log('=====================================\n');
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
    console.error('Unhandled Promise Rejection:', err);
    // Close server & exit process
    process.exit(1);
});
