const express = require('express');
const { asyncHandler } = require('../middlewares/errorHandler');
const router = express.Router();

const successResponse = (data, message = '') => ({ success: true, data, message });
const roleService = require('../services/roleService');

const getRoles = asyncHandler(async (req, res) => {
  const roles = await roleService.getAllRoles();

  res.json(successResponse(roles, 'Roles retrieved successfully'));
});

module.exports = {
    getRoles,
};