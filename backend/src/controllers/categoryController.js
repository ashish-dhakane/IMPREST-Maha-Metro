const express = require('express');
const router = express.Router();

const { getCategories } = require('../services/categoryService');

const getCategory = async (req, res) => {
  try {
    const categories = await getCategories(); 
    console.log("categories",categories);
      
    res.json(categories);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getCategory };   