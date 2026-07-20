require('dotenv').config();

const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');

// Import modules
const pool = require('./src/config/database');

const authRoutes = require('./src/routes/auth');
const notificationRoutes = require('./src/routes/notifications');
const expenseRoutes = require('./src/routes/expenseRoutes');
const categoryRoutes = require('./src/routes/categoryRoutes');
const departmentRoutes = require('./src/routes/departmentRoutes');
const departmentManagerRoutes = require('./src/routes/departmentManagerRoutes');
const roleRoutes = require('./src/routes/roleRoutes');
const approverRoutes = require('./src/routes/approver.routes');
const submitExpenseRoutes = require('./src/routes/submitExpenseRoutes');
const workflowRoutes = require('./src/routes/workflowRoutes');
const chatRoutes = require('./src/routes/chat');
const userRoutes = require('./src/routes/userRoutes');

const { errorHandler } = require('./src/middlewares/errorHandler');

const logger = require('./src/utils/logger');

const app = express();

const server = http.createServer(app);

const PORT = process.env.PORT || 4000;

// =======================
// SOCKET IO
// =======================
const io = socketIo(server, {
  cors: {
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    methods: ["GET", "POST"]
  }
});

// Notification socket
const NotificationSocket = require('./src/sockets/notificationSocket');

const notificationSocket = new NotificationSocket(io);

global.notificationSocket = notificationSocket;

// =======================
// MIDDLEWARE
// =======================
app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:5173",
  credentials: true
}));

app.use(express.json({ limit: '10mb' }));

// =======================
// HEALTH CHECK
// =======================
app.get('/', (req, res) => {

  res.json({
    success: true,
    message: '🚀 API Running',
    timestamp: new Date().toISOString()
  });

});

// =======================
// DATABASE TEST
// =======================
app.get('/test-db', async (req, res) => {

  try {

    const result = await pool.query('SELECT NOW()');

    res.json({
      success: true,
      data: result.rows
    });

  } catch (err) {

    logger.error(err);

    res.status(500).json({
      success: false,
      error: err.message
    });

  }

});

// =======================
// API ROUTES
// =======================
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);

app.use('/api/notifications', notificationRoutes);

app.use('/api/expenses', expenseRoutes);

app.use('/api/departments', departmentRoutes);

app.use('/api/department-managers', departmentManagerRoutes);

app.use('/api/categories', categoryRoutes);

app.use('/api/roles', roleRoutes);

app.use('/api/approvers', approverRoutes);

// SubmitExpense & Workflow routes (formerly on .NET backend)
app.use('/api/SubmitExpense', submitExpenseRoutes);
app.use('/api/Workflow', workflowRoutes);
app.use('/api/chat', chatRoutes);
// Lookup alias for approved-departments-for-period
app.use('/api/Lookup', require('./src/routes/departmentRoutes'));

app.use('/uploads', express.static('uploads'));

// =======================
// ERROR HANDLER
// =======================
app.use(errorHandler);

// =======================
// START SERVER
// =======================
server.listen(PORT, () => {

  logger.info(`🚀 Server running on port ${PORT}`);

  console.log(`🚀 Server running on port ${PORT}`);

});

// =======================
// SHUTDOWN
// =======================
process.on('SIGTERM', () => {

  logger.info('SIGTERM received');

  server.close(() => {

    logger.info('Server closed');

  });

});

module.exports = {
  app,
  server,
  io
};