const bcrypt = require('bcryptjs');
const { generateToken } = require('../utils/jwt');
const userRepository = require('../repositories/userRepository');
const logger = require('../utils/logger');
const pool = require('../config/database');

class AuthService {
  async login(email, password) {
    try {
      const user = await userRepository.findByEmail(email);
      console.log("user", user);

      if (!user) {
        throw new Error('Invalid credentials');
      }

      console.log("user.password", user.password);
      const isValidPassword = await bcrypt.compare(password, user.password);
      if (!isValidPassword) {
        throw new Error('Invalid credentials');
      }

      console.log("LOGGG", user);

      const tokenPayload = {
        userId: user.user_id,
        email: user.email,
        role: user.role_name || 'User',
        departmentId: user.department_id,
        userName: user.user_name,
      };

      const token = generateToken(tokenPayload);
      logger.info(`User logged in: ${email}`);

      return { token, user: tokenPayload };
    } catch (error) {
      logger.error('Login error:', error.message);
      throw error;
    }
  }

  async register(userData) {
    try {
      // 1. Check duplicate email
      const existingUser = await userRepository.findByEmail(userData.email);
      if (existingUser) {
        throw new Error('User already exists');
      }

      // 2. ✅ Block second manager for same department
      if ((userData.roleId === 2 || userData.role_id === 2) && userData.departmentId) {
        const managerCheck = await pool.query(
          `SELECT user_id FROM users 
           WHERE role_id = 2 
           AND department_id = $1 
           AND is_active = true 
           LIMIT 1`,
          [userData.departmentId]
        );
        if (managerCheck.rows.length > 0) {
          throw new Error('A manager already exists for this department');
        }
      }

      // 3. Hash password
      const saltRounds = 12;
      const passwordHash = await bcrypt.hash(userData.password, saltRounds);

      // 4. Create user
      const newUser = await userRepository.create({
        email: userData.email,
        userName: userData.userName,
        password_hash: passwordHash,
        role_id: userData.roleId || userData.role_id || 1,
        department_id: userData.departmentId || null,
      });

      logger.info(`New user registered: ${userData.email}`);

      return {
        userId: newUser.user_id,
        email: newUser.email,
        userName: newUser.user_name,
      };
    } catch (error) {
      logger.error('Registration error:', error.message);
      throw error;
    }
  }

  async getProfile(userId) {
    try {
      const user = await userRepository.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }
      return {
        userId: user.user_id,
        email: user.email,
        userName: user.user_name,
        role: user.role_name,
        departmentId: user.department_id,
      };
    } catch (error) {
      logger.error('Get profile error:', error.message);
      throw error;
    }
  }
}

module.exports = new AuthService();