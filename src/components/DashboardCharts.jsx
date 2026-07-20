import React from 'react';
import { Grid, Paper, Typography, Box, useTheme } from '@mui/material';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  LineChart, Line,
} from 'recharts';

// Utility function to map month number to name
const getMonthName = (monthNumber) => {
  const date = new Date(2000, monthNumber - 1, 1);
  return date.toLocaleString('default', { month: 'short' });
};

/**
 * Renders the dashboard charts for expense summary.
 * @param {Array<object>} chartData - 12-month expense summary data.
 */
const DashboardCharts = ({ chartData = [] }) => {
  const theme = useTheme();

  // Process data for charts: add month name
  const processedData = chartData.map(item => ({
    ...item,
    name: getMonthName(item.month),
    // FIX 1: Changed item.totalExpenses to item.totalAmount to match the API response
    'Total Expenses': parseFloat(item.totalAmount || 0).toFixed(2), 
    'Approved Amount': parseFloat(item.approvedAmount || 0).toFixed(2),
    'Pending Count': item.pendingCount || 0,
  }));

  const ChartContainer = ({ title, children }) => (
    <Paper
      sx={{
        p: 2,
        display: 'flex',
        flexDirection: 'column',
        height: 400,
        borderRadius: 2,
        boxShadow: '0 4px 12px 0 rgba(0,0,0,0.05)',
      }}
    >
      <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 2 }}>
        {title}
      </Typography>
      <Box
        sx={{
          flexGrow: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: '#FAFAFA',
          borderRadius: 1,
          p: 1,
          // FIX 2: Added minWidth and minHeight to resolve Recharts warning
          minWidth: 550,
          minHeight: 300,
        }}
      >
        {processedData.length > 0 && processedData.some(d => parseFloat(d['Total Expenses']) > 0 || d['Pending Count'] > 0) ? (
          children
        ) : (
          <Typography variant="h6" color="text.secondary">
            No Expense Data Available for Charts
          </Typography>
        )}
      </Box>
    </Paper>
  );

  return (
    <Grid container spacing={3}>
      {/* UPDATE: Set to md={6} for two side-by-side charts (50% width each) */}
      <Grid item xs={12} md={6}>
        <ChartContainer title={`Annual Expense Summary (${new Date().getFullYear()})`}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={processedData}
              margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
              // FIX: Disable animation for the BarChart
              isAnimationActive={false}
            >
              <CartesianGrid strokeDasharray="3 3" stroke={theme.palette.divider} />
              <XAxis dataKey="name" stroke={theme.palette.text.secondary} />
              <YAxis stroke={theme.palette.text.secondary} tickFormatter={(value) => `₹${value}`} />
              <Tooltip
                formatter={(value) => [`₹${parseFloat(value).toLocaleString('en-IN')}`, 'Amount']}
                labelFormatter={(name) => `Month: ${name}`}
              />
              <Legend />
              {/* FIX: Disable animation for the Bar components */}
              <Bar dataKey="Total Expenses" fill={theme.palette.primary.main} isAnimationActive={false} />
              <Bar dataKey="Approved Amount" fill={theme.palette.success.main} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </ChartContainer>
      </Grid>
      {/* UPDATE: Set to md={6} for two side-by-side charts (50% width each) */}
      <Grid item xs={12} md={6}>
        <ChartContainer title="Pending Expense Count Over Time">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={processedData}
              margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
              // FIX: Disable animation for the LineChart
              isAnimationActive={false}
            >
              <CartesianGrid strokeDasharray="3 3" stroke={theme.palette.divider} />
              <XAxis dataKey="name" stroke={theme.palette.text.secondary} />
              <YAxis allowDecimals={false} stroke={theme.palette.text.secondary} />
              <Tooltip
                formatter={(value) => [value, 'Count']}
                labelFormatter={(name) => `Month: ${name}`}
              />
              <Legend />
              {/* FIX: Disable animation for the Line component */}
              <Line
                type="monotone"
                dataKey="Pending Count"
                stroke={theme.palette.warning.main}
                strokeWidth={2}
                dot={{ r: 4 }}
                activeDot={{ r: 8 }}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </ChartContainer>
      </Grid>
    </Grid>
  );
};

export default DashboardCharts;