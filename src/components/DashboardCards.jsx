import React, { useEffect, useState } from 'react';
import { Grid, Card, CardContent, Typography, Box, ButtonBase } from '@mui/material';
import InboxIcon from '@mui/icons-material/Inbox';
import EventIcon from '@mui/icons-material/Event';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import PaidIcon from '@mui/icons-material/Paid';
import MoneyOffIcon from '@mui/icons-material/MoneyOff';
import { useAuth } from '../contexts/AuthContext';
import expenseApi from '../api/expenseApi';

const StatCard = ({ title, value, icon, bgColor, iconColor, onClick }) => (
  <ButtonBase
    onClick={onClick}
    sx={{ width: '100%', textAlign: 'left', borderRadius: 2 }}
  >
    <Card sx={{
      display: 'flex',
      alignItems: 'center',
      bgcolor: bgColor,
      color: 'white',
      borderRadius: 2,
      boxShadow: '0 4px 12px 0 rgba(0,0,0,0.08)',
      width: '100%',
    }}>
      <CardContent sx={{ flexGrow: 1, p: '24px !important' }}>
        <Typography variant="h6" component="div" sx={{ fontWeight: 'bold' }}>
          {value}
        </Typography>
        <Typography variant="body1">{title}</Typography>
      </CardContent>
      <Box sx={{ p: 2, display: 'flex', alignItems: 'center' }}>
        {React.cloneElement(icon, { sx: { fontSize: 40, color: iconColor } })}
      </Box>
    </Card>
  </ButtonBase>
);

const DashboardCards = ({ onCardClick }) => {
  const { token: authToken, user } = useAuth();
const token = authToken || localStorage.getItem('token');
  const [approvedCount, setApprovedCount] = useState(0);
  const [rejectedCount, setRejectedCount] = useState(0);
  const [financeApprovedCount, setFinanceApprovedCount] = useState(0);
  const [financeRejectedCount, setFinanceRejectedCount] = useState(0);

const fetchCounts = async () => {
    if (!token) return;
    try {
      const res = await expenseApi.getMyExpensesWithAttachments(token);
      const expenses = res?.data ?? res ?? [];
      const list = Array.isArray(expenses) ? expenses : [];

      const getStatus = (e) => e.workflowStatus ?? e.workflow_status ?? -1;

      const approved = list.filter(e =>
        [3, 4, 8, 9].includes(getStatus(e)) ||
        (e.status || '').toLowerCase() === 'approved'
      ).length;

      const rejected = list.filter(e =>
        [5, 7, 10].includes(getStatus(e)) ||
        ['rejected', 'correction needed'].includes((e.status || '').toLowerCase())
      ).length;

      const financeApproved = list.filter(e =>
        getStatus(e) === 4 ||
        (e.status || '').toLowerCase().includes('approved')
      ).length;

      const financeRejected = list.filter(e =>
        getStatus(e) === 5 ||
        (e.status || '').toLowerCase().includes('finance rejected')
      ).length;

      setApprovedCount(approved);
      setRejectedCount(rejected);
      setFinanceApprovedCount(financeApproved);
      setFinanceRejectedCount(financeRejected);
    } catch (err) {
      console.error('Failed to fetch expense counts:', err);
    }
  };

  useEffect(() => {
    fetchCounts();

    // Real-time polling every 30 seconds
    const interval = setInterval(fetchCounts, 30000);
    return () => clearInterval(interval);
  }, [token]);

  const cardData = [
    {
      title: 'Inbox',
      value: '0',
      icon: <InboxIcon />,
      bgColor: '#7C3AED',
      iconColor: '#A5B4FC',
    },
    {
      title: 'Imprest to be Approved',
      value: '0',
      icon: <EventIcon />,
      bgColor: '#F97316',
      iconColor: '#FDBA74',
    },
    {
      title: 'Requests Accepted',
      value: approvedCount,
      icon: <CheckCircleOutlineIcon />,
      bgColor: '#16A34A',
      iconColor: '#86EFAC',
    },
    {
      title: 'Requests Rejected',
      value: rejectedCount,
      icon: <CancelOutlinedIcon />,
      bgColor: '#DC2626',
      iconColor: '#FCA5A5',
    },
    {
      title: 'Finance Approved',
      value: financeApprovedCount,
      icon: <PaidIcon />,
      bgColor: '#0369A1',
      iconColor: '#7DD3FC',
    },
    {
      title: 'Finance Rejected',
      value: financeRejectedCount,
      icon: <MoneyOffIcon />,
      bgColor: '#9D174D',
      iconColor: '#FBCFE8',
    },
  ];

  return (
    <Grid container spacing={3} mb={4}>
      {cardData.map((card, index) => (
        <Grid item xs={12} sm={6} md={4} key={index}>
          <StatCard
            title={card.title}
            value={card.value}
            icon={card.icon}
            bgColor={card.bgColor}
            iconColor={card.iconColor}
            onClick={() => onCardClick(card.title)}
          />
        </Grid>
      ))}
    </Grid>
  );
};

export default DashboardCards;