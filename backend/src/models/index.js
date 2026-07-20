// Data Transfer Objects and interfaces

// User DTO
class UserDTO {
  constructor(user) {
    this.userId = user.user_id;
    this.email = user.email;
    this.firstName = user.user_name;
    this.lastName = user.user_name;
    this.role = user.role_name;
    this.departmentId = user.department_id;
    this.createdAt = user.created_at;
  }
}

// Notification DTO
class NotificationDTO {
  constructor(notification) {
    this.notificationId = notification.notification_id;
    this.userId = notification.user_id;
    this.title = notification.title;
    this.message = notification.message;
    this.type = notification.type;
    this.isRead = notification.is_read;
    this.createdAt = notification.created_at;
    this.readAt = notification.read_at;
  }
}

// Response wrapper
class ApiResponse {
  constructor(success, data = null, message = '') {
    this.success = success;
    this.data = data;
    this.message = message;
  }

  static success(data, message = '') {
    return new ApiResponse(true, data, message);
  }

  static error(message) {
    return new ApiResponse(false, null, message);
  }
}

module.exports = {
  UserDTO,
  NotificationDTO,
  ApiResponse,
};