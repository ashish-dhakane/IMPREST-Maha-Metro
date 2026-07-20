// import React from 'react';
// import DashboardLayout from '../components/DashboardLayout';
// import ExpenseForm from './UserExpenseForm'; // Your current logic
// import UserHomePage from '../components/UserHomePage'; // New component for user home page

// export default function UserDashboard() {
//   return (
    
//     <DashboardLayout>
//       <ExpenseForm />
//     </DashboardLayout>
//   );
// }

import React, { useState } from 'react';
import DashboardLayout from '../components/DashboardLayout';
import ExpenseForm from './UserExpenseForm';
// Assuming you have renamed HomePage.jsx to UserHomePage.jsx
import UserHomePage from '../components/UserHomePage';

export default function UserDashboard() {
  // 1. State to manage the view (Home or Dashboard)
  const [selectedMonth, setSelectedMonth] = useState(null);
  const [selectedYear, setSelectedYear] = useState(null);

  // 2. Function passed to UserHomePage to trigger the view switch
  const handleNavigateToDashboard = (month, year) => {
    setSelectedMonth(month);
    setSelectedYear(year);
  };

  // 3. Conditional rendering logic
  const isDashboardView = selectedMonth !== null && selectedYear !== null;

  return (
    // Only render the full DashboardLayout when a month and year are selected
    // Otherwise, render the UserHomePage
    <>
      {isDashboardView ? (
        // Renders the full dashboard, passing the selected period and the ExpenseForm as children
        <DashboardLayout 
          selectedMonth={selectedMonth} 
          selectedYear={selectedYear}
          // Optionally allow the user to go back to the home page (e.g., if you add a 'Back' button to DashboardLayout)
          // onBackToHome={() => { setSelectedMonth(null); setSelectedYear(null); }}
        >
          {/* This renders the expense form within the main content area of the DashboardLayout */}
          <ExpenseForm />
        </DashboardLayout>
      ) : (
        // Renders the new home page view
        <UserHomePage 
          onNavigateToDashboard={handleNavigateToDashboard} 
        />
      )}
    </>
  );
}