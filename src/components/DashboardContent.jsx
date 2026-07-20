import React from 'react';
import { Typography, Box, Breadcrumbs, Link } from '@mui/material';
import HomeIcon from '@mui/icons-material/Home';
import DashboardCards from './DashboardCards';
import DashboardCharts from './DashboardCharts';

const DashboardContent = ({ handleCardClick, userName }) => {
  return (
    <Box>
      {/* Breadcrumbs & Welcome */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Breadcrumbs aria-label="breadcrumb">
          <Link
            underline="hover"
            sx={{ display: 'flex', alignItems: 'center' }}
            color="inherit"
            href="#"
          >
            <HomeIcon sx={{ mr: 0.5 }} fontSize="inherit" />
            Dashboard
          </Link>
          <Typography color="text.primary">O & M Dashboard</Typography>
        </Breadcrumbs>
      </Box>
      
      <Typography variant="h5" sx={{ mb: 2, fontWeight: 500 }}>
         Welcome {userName || 'User'}
      </Typography>

      {/* Dashboard Cards (passing handleCardClick) */}
      <DashboardCards onCardClick={handleCardClick} />

      {/* Dashboard Charts */}
      <DashboardCharts />
    </Box>
  );
};

export default DashboardContent;