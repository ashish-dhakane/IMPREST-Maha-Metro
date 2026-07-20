const express = require('express');
const router = express.Router();
const { getRoles } = require('../controllers/roleController');
// const { authenticateToken } = require('../middlewares/authMiddleware');

router.get('/getRoles',getRoles);

module.exports = router;