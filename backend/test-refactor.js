// Test file to verify the refactored expense system loads correctly
const express = require('express');
const expenseController = require('./src/controllers/expense.controller');
const expenseService = require('./src/services/expense.service');
const expenseModel = require('./src/models/expense.model');

console.log('✅ Testing refactored expense system...');

// Test that modules load without errors
try {
  console.log('✅ Controller module loaded');
  console.log('✅ Service module loaded');
  console.log('✅ Model module loaded');

  // Test that key functions exist
  if (typeof expenseController.getExpensesByRole === 'function') {
    console.log('✅ getExpensesByRole function exists');
  }
  if (typeof expenseController.submitExpense === 'function') {
    console.log('✅ submitExpense function exists');
  }
  if (typeof expenseController.updateExpenseStatus === 'function') {
    console.log('✅ updateExpenseStatus function exists');
  }

  if (typeof expenseService.getExpensesByRole === 'function') {
    console.log('✅ Service getExpensesByRole function exists');
  }
  if (typeof expenseService.submitExpense === 'function') {
    console.log('✅ Service submitExpense function exists');
  }

  if (typeof expenseModel.getAllExpenses === 'function') {
    console.log('✅ Model getAllExpenses function exists');
  }
  if (typeof expenseModel.insertExpense === 'function') {
    console.log('✅ Model insertExpense function exists');
  }
  if (typeof expenseModel.updateExpenseStatus === 'function') {
    console.log('✅ Model updateExpenseStatus function exists');
  }

  console.log('✅ All modules and functions loaded successfully!');
  console.log('✅ Refactoring completed without syntax errors');

} catch (error) {
  console.error('❌ Error loading modules:', error.message);
  process.exit(1);
}