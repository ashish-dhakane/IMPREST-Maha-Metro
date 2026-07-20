import React from 'react';
import DashboardLayout from '../components/DashboardLayout';
import ExpenseForm from './UserExpenseForm'; // Your current logic

export default function UserDashboard() {
  return (
    <DashboardLayout>
      <ExpenseForm />
    </DashboardLayout>
  );
}
