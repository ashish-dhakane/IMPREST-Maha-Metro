# Node.js Backend for Imprest System

A production-ready Node.js backend with PostgreSQL, JWT authentication, and real-time notifications using Socket.IO.

## 🚀 Features

- **MVC Architecture**: Clean separation of concerns
- **JWT Authentication**: Secure token-based auth with role-based access control
- **PostgreSQL Integration**: Connection pooling and parameterized queries
- **Real-time Notifications**: Socket.IO for live updates
- **Error Handling**: Centralized error middleware
- **Logging**: Structured logging utility

## 📁 Project Structure

```
src/
├── config/
│   └── database.js          # PostgreSQL connection setup
├── controllers/
│   ├── authController.js    # Authentication endpoints
│   └── notificationController.js  # Notification endpoints
├── services/
│   ├── authService.js       # Authentication business logic
│   └── notificationService.js  # Notification business logic
├── repositories/
│   ├── userRepository.js    # User data access
│   └── notificationRepository.js  # Notification data access
├── middlewares/
│   ├── authMiddleware.js    # JWT authentication middleware
│   └── errorHandler.js      # Error handling middleware
├── routes/
│   ├── auth.js              # Auth routes
│   └── notifications.js     # Notification routes
├── sockets/
│   └── notificationSocket.js  # Socket.IO handlers
├── utils/
│   ├── jwt.js               # JWT utilities
│   └── logger.js            # Logging utility
└── models/
    └── index.js             # DTOs and interfaces
```

## 🛠 Setup Instructions

### 1. Install Dependencies

```bash
cd backend
npm install
```

### 2. Environment Variables

Copy `.env.example` to `.env` and update the values:

```bash
cp .env.example .env
```

Edit `.env` with your database credentials:

```env
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=imprestdb
DB_USER=postgres
DB_PASSWORD=your_password_here

# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key_change_in_production
JWT_EXPIRES_IN=12h

# Server Configuration
PORT=4000
NODE_ENV=development

# Frontend URL (for CORS)
FRONTEND_URL=http://localhost:3000
```

### 3. Database Setup

Ensure your PostgreSQL database is running and has the required tables. The system expects these tables:

- `users` (user_id, email, password_hash, user_name, user_name, role_id, department_id, created_at, updated_at)
- `roles` (role_id, role_name)
- `departments` (department_id, department_name)
- `notifications` (notification_id, user_id, title, message, type, is_read, created_at, read_at)

### 4. Start the Server

```bash
npm start
# or for development with auto-restart
npm run dev
```

The server will start on `http://localhost:4000`

## 🔐 API Endpoints

### Authentication

- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration
- `GET /api/auth/profile` - Get user profile (protected)

### Notifications

- `GET /api/notifications` - Get user notifications (protected)
- `PUT /api/notifications/:id/read` - Mark notification as read (protected)
- `GET /api/notifications/unread-count` - Get unread count (protected)
- `POST /api/notifications` - Create notification (protected, admin only)

## 🔧 Development

### Adding New Features

1. **Repository**: Create data access methods in `/repositories`
2. **Service**: Add business logic in `/services`
3. **Controller**: Handle HTTP requests in `/controllers`
4. **Routes**: Define API endpoints in `/routes`
5. **Middleware**: Add custom middleware in `/middlewares`

### Socket Events

The system emits these Socket.IO events:
- `login_success` - On successful login
- `new_record` - When a new record is created
- `status_update` - When record status changes
- `notifications` - User notifications list

## 🧪 Testing

Test the API endpoints:

```bash
# Health check
curl http://localhost:4000/

# DB connection test
curl http://localhost:4000/test-db

# Login (replace with actual credentials)
curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"password"}'
```

## 📝 Notes

- All database queries use parameterized statements to prevent SQL injection
- Passwords are hashed using bcrypt with 12 salt rounds
- JWT tokens expire in 12 hours by default
- Socket.IO handles real-time notifications
- Centralized error handling with consistent response format

## 🔄 Migration from .NET

This backend replaces the previous .NET implementation. Key changes:

- API endpoints changed from `/Auth/login` to `/api/auth/login`
- JWT token structure updated
- Database queries converted from MSSQL to PostgreSQL
- Real-time notifications added with Socket.IO

Update your frontend to use the new API endpoints and socket connections.