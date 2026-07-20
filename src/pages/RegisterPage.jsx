import React, { useState, useEffect } from 'react';
import {
  Container, Paper, Box, Typography, Button, TextField,
  ToggleButton, ToggleButtonGroup, Alert, CircularProgress, IconButton, Chip
} from '@mui/material';
import BusinessIcon from '@mui/icons-material/Business';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { useNavigate } from 'react-router-dom';
import departmentApi from '../api/departmentApi';
import authApi from '../api/authApi';
import axiosInstance from '../api/axiosConfig';

const ROOT_PASSWORD = '1234';

const CARD_COLORS = [
  { bg: '#ede9fe', border: '#a78bfa', icon: '#7c3aed' },
  { bg: '#fce7f3', border: '#f472b6', icon: '#be185d' },
  { bg: '#dcfce7', border: '#4ade80', icon: '#15803d' },
  { bg: '#fef9c3', border: '#facc15', icon: '#a16207' },
  { bg: '#ffedd5', border: '#fb923c', icon: '#c2410c' },
  { bg: '#f0fdf4', border: '#86efac', icon: '#166534' },
  { bg: '#fdf4ff', border: '#e879f9', icon: '#86198f' },
];

export default function RegisterPage({ onClose, onSubmitSuccess }) {
  const navigate = useNavigate();

  const [step, setStep] = useState('domain');
  const [departments, setDepartments] = useState([]);
  const [loadingDepts, setLoadingDepts] = useState(true);
  const [selectedDept, setSelectedDept] = useState(null);

  // Manager availability per department: { [dept_id]: true/false }
  const [managerStatus, setManagerStatus] = useState({});
  
  // Finance availability state tracking
  const [financeStatus, setFinanceStatus] = useState({ finance1: false, finance2: false, finance3: false });

  const [userType, setUserType] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rootPassword, setRootPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  // Fetch departments + check manager & finance level statuses
  useEffect(() => {
    const fetchDepts = async () => {
      try {
        setLoadingDepts(true);
        const data = await departmentApi.getAllDepartments();
        const depts = Array.isArray(data) ? data : [];
        setDepartments(depts);

        // Check manager status for all departments in parallel
        const mgrsRes = await axiosInstance.get('/department-managers');
        const mgrsData = mgrsRes.data?.data || mgrsRes.data || [];

        const statusResults = mgrsData.map((dept) => ({
          id: dept.department_id || dept.departmentId,  // handle both formats
          hasManager: !!dept.manager_id || !!dept.managerId,
        }));

        const statusMap = {};
        statusResults.forEach(({ id, hasManager }) => {
          statusMap[id] = hasManager;
        });
        setManagerStatus(statusMap);

        // Check finance levels already taken
        const usersRes = await axiosInstance.get('/users');
        const usersData = usersRes.data?.data || usersRes.data || [];
        const financeMap = { finance1: false, finance2: false, finance3: false };
        
        usersData.forEach(u => {
          if (u.role_id === 3 || u.roleId === 3) financeMap.finance1 = true;
          if (u.role_id === 4 || u.roleId === 4) financeMap.finance2 = true;
          if (u.role_id === 5 || u.roleId === 5) financeMap.finance3 = true;
        });
        setFinanceStatus(financeMap);

      } catch (err) {
        console.error('Error fetching registration metadata:', err);
        setError('Failed to load required configuration tables.');
      } finally {
        setLoadingDepts(false);
      }
    };
    fetchDepts();
  }, []);

  const handleDeptSelect = (dept) => {
    setSelectedDept(dept);
    setUserType(dept.departmentName === 'Finance' ? 'finance' : '');
    setError('');
    setStep('type');
  };

  const handleTypeChange = (_, newType) => {
    if (newType) {
      setUserType(newType);
      setError('');
    }
  };

  const handleTypeNext = () => {
    if (!userType || userType === 'finance') {
      setError('Please select a specific Finance Level (L1, L2, or L3).');
      return;
    }
    setError('');
    setStep('form');
  };

  const handleBack = () => {
    setError('');
    if (step === 'type') {
      setSelectedDept(null);
      setUserType('');
      setStep('domain');
    } else if (step === 'form') {
      setName('');
      setEmail('');
      setPassword('');
      setRootPassword('');
      if (['finance1', 'finance2', 'finance3'].includes(userType)) {
        setUserType('finance');
      } else {
        setUserType('');
      }
      setStep('type');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!name.trim() || !email.trim() || !password.trim()) {
      setError('All fields are required.');
      return;
    }
    if (userType === 'manager' && rootPassword !== ROOT_PASSWORD) {
      setError('Invalid Root Password.');
      return;
    }

    setLoading(true);
    try {
      const roleMap = {
        'user': 1,
        'manager': 2,
        'finance1': 3,
        'finance2': 4,
        'finance3': 5,
      };

      const payload = {
        userName: name.trim(),
        email: email.trim(),
        password,
        roleId: roleMap[userType] || 1,
        departmentId: ['finance1', 'finance2', 'finance3'].includes(userType) ? null : (selectedDept?.departmentId || selectedDept?.department_id),
      };

      await authApi.register(payload);

      setSuccess(`Registered successfully as ${userType.toUpperCase()}! Redirecting...`);
      if (onSubmitSuccess) onSubmitSuccess();
      setTimeout(() => {
        if (onClose) onClose();
        else navigate('/login');
      }, 1800);
    } catch (err) {
      const msg = err?.response?.data?.message || err.message || '';
      if (msg.toLowerCase().includes('already exists') || msg.toLowerCase().includes('duplicate')) {
        setError('This email is already registered.');
      } else if (msg.toLowerCase().includes('manager already exists')) {
        setError('This department already has a manager.');
      } else {
        setError(msg || 'Registration failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const deptHasManager = selectedDept 
    ? !!managerStatus[selectedDept.department_id || selectedDept.departmentId] 
    : false;

  return (
    <Box
      sx={{
        minHeight: onClose ? 'auto' : '100vh',
        background: onClose ? 'transparent' : 'linear-gradient(to bottom right, #e0f2fe, #f3e8ff)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        px: 2,
        py: onClose ? 0 : 4,
      }}
    >
      <Container maxWidth="md">
        <Paper
          elevation={onClose ? 0 : 6}
          sx={{
            p: { xs: 3, sm: 4 },
            borderRadius: 3,
            background: 'linear-gradient(to bottom right, #ede9fe, #e0f2fe)',
            boxShadow: onClose ? 'none' : '0 8px 20px rgba(0,0,0,0.1)',
          }}
        >
          {/* Header */}
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
            {step !== 'domain' && (
              <IconButton onClick={handleBack} sx={{ mr: 1, color: '#6366f1' }}>
                <ArrowBackIcon />
              </IconButton>
            )}
            <Box sx={{ flex: 1 }}>
              <Typography variant="h5" fontWeight="bold" sx={{ color: '#4f46e5' }}>
                {step === 'domain' && 'Select Department'}
                {step === 'type' && `${selectedDept?.departmentName || selectedDept?.department_name} — Select Role`}
                {step === 'form' && `Register as ${userType.toUpperCase()} · ${selectedDept?.departmentName || selectedDept?.department_name}`}
              </Typography>
              <Typography variant="caption" sx={{ color: '#6366f1', opacity: 0.7 }}>
                {step === 'domain' && 'Step 1 of 3 — Choose your department'}
                {step === 'type' && 'Step 2 of 3 — Choose your role'}
                {step === 'form' && 'Step 3 of 3 — Fill in your details'}
              </Typography>
            </Box>
          </Box>

          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

          {/* STEP 1: Department Cards */}
          {step === 'domain' && (
            <>
              {loadingDepts ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
                  <CircularProgress sx={{ color: '#6366f1' }} />
                </Box>
              ) : (
                <Box sx={{ mb: 3 }}>
                  {/* Finance Card Selection Option */}
                  <Box
                    onClick={() => handleDeptSelect({ departmentName: 'Finance', departmentId: null })}
                    sx={{
                      background: '#e0f2fe', border: '2px solid #38bdf8',
                      borderRadius: 2, p: 2.5, cursor: 'pointer',
                      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1,
                      mb: 2,
                      transition: 'transform 0.15s, box-shadow 0.15s',
                      '&:hover': { transform: 'translateY(-3px)', boxShadow: '0 6px 18px #38bdf855' },
                    }}
                  >
                    <BusinessIcon sx={{ fontSize: 36, color: '#0284c7' }} />
                    <Typography fontWeight={700} sx={{ color: '#0284c7' }}>Finance Department</Typography>
                    <Chip label="Finance Levels" size="small" sx={{ fontSize: '0.65rem', height: 20, background: '#bae6fd', color: '#0284c7' }} />
                  </Box>

                  <Box
                    sx={{
                      display: 'grid',
                      gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                      gap: 2,
                    }}
                  >
                    {departments.map((dept, idx) => {
                      const color = CARD_COLORS[idx % CARD_COLORS.length];
                      const hasManager = !!managerStatus[dept.departmentId || dept.department_id];
                      return (
                        <Box
                          key={dept.departmentId || dept.department_id}
                          onClick={() => handleDeptSelect(dept)}
                          sx={{
                            background: color.bg,
                            border: `2px solid ${color.border}`,
                            borderRadius: 2,
                            p: 2.5,
                            cursor: 'pointer',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: 1,
                            position: 'relative',
                            transition: 'transform 0.15s, box-shadow 0.15s',
                            '&:hover': {
                              transform: 'translateY(-3px)',
                              boxShadow: `0 6px 18px ${color.border}55`,
                            },
                          }}
                        >
                          <BusinessIcon sx={{ fontSize: 36, color: color.icon }} />
                          <Typography fontWeight={700} align="center" sx={{ color: color.icon, fontSize: '0.95rem' }}>
                            {dept.departmentName || dept.department_name}
                          </Typography>
                          {hasManager ? (
                            <Chip
                              icon={<CheckCircleIcon sx={{ fontSize: '14px !important' }} />}
                              label="Manager filled"
                              size="small"
                              sx={{
                                fontSize: '0.65rem',
                                height: 20,
                                background: '#dcfce7',
                                color: '#15803d',
                                border: '1px solid #4ade80',
                              }}
                            />
                          ) : (
                            <Chip
                              label="Manager open"
                              size="small"
                              sx={{
                                fontSize: '0.65rem',
                                height: 20,
                                background: '#fef9c3',
                                color: '#a16207',
                                border: '1px solid #facc15',
                              }}
                            />
                          )}
                        </Box>
                      );
                    })}
                  </Box>
                </Box>
              )}
              {!onClose && (
                <Button
                  fullWidth variant="text"
                  onClick={() => navigate('/login')}
                  sx={{ color: '#6366f1', '&:hover': { background: 'rgba(99,102,241,0.06)' } }}
                >
                  ← Back to Login
                </Button>
              )}
            </>
          )}

          {/* STEP 2: Role Toggle */}
          {step === 'type' && (
            <Box>
              {selectedDept?.departmentName === 'Finance' ? (
                <Alert severity="info" sx={{ mb: 3 }}>
                  Please choose your appropriate <strong>Finance Clearance Level</strong> to proceed.
                </Alert>
              ) : deptHasManager ? (
                <Alert severity="warning" sx={{ mb: 3 }}>
                  <strong>{selectedDept?.department_name || selectedDept?.departmentName}</strong> already has a manager.
                  Only <strong>User</strong> registration is available for this department.
                </Alert>
              ) : (
                <Alert severity="info" sx={{ mb: 3 }}>
                  <strong>{selectedDept?.department_name || selectedDept?.departmentName}</strong> has no manager yet.
                  You can register as User or Manager.
                </Alert>
              )}

              {/* Finance Clearance Levels Toggles with dynamic taken indicators & structural locks */}
              {['finance', 'finance1', 'finance2', 'finance3'].includes(userType) && (
                <Box sx={{ display: 'flex', justifyContent: 'center', mb: 4 }}>
                  <ToggleButtonGroup
                    value={userType}
                    exclusive
                    onChange={handleTypeChange}
                    sx={{ 
                      '& .MuiToggleButton-root': { 
                        px: 4, py: 1.5, fontWeight: 700, borderColor: '#38bdf8', color: '#0284c7',
                        '&.Mui-selected': { background: '#0284c7', color: '#fff' },
                        '&.Mui-disabled': { opacity: 0.4, cursor: 'not-allowed' }
                      } 
                    }}
                  >
                    <ToggleButton value="finance1" disabled={financeStatus.finance1}>
                      Finance L1 {financeStatus.finance1 ? '(Taken)' : ''}
                    </ToggleButton>
                    <ToggleButton value="finance2" disabled={financeStatus.finance2}>
                      Finance L2 {financeStatus.finance2 ? '(Taken)' : ''}
                    </ToggleButton>
                    <ToggleButton value="finance3" disabled={financeStatus.finance3}>
                      Finance L3 {financeStatus.finance3 ? '(Taken)' : ''}
                    </ToggleButton>
                  </ToggleButtonGroup>
                </Box>
              )}

              {/* Standard Department Level Roles */}
              {!['finance', 'finance1', 'finance2', 'finance3'].includes(userType) && (
                <Box sx={{ display: 'flex', justifyContent: 'center', mb: 4 }}>
                  <ToggleButtonGroup
                    value={userType}
                    exclusive
                    onChange={handleTypeChange}
                    sx={{
                      '& .MuiToggleButton-root': {
                        px: 5, py: 1.5, fontWeight: 700, fontSize: '1rem',
                        borderColor: '#a78bfa', color: '#6366f1',
                        '&.Mui-selected': {
                          background: 'linear-gradient(to right, #a78bfa, #6366f1)',
                          color: '#fff', borderColor: '#6366f1',
                          '&:hover': { background: 'linear-gradient(to right, #6366f1, #a78bfa)' },
                        },
                        '&.Mui-disabled': { opacity: 0.35, cursor: 'not-allowed' },
                      },
                    }}
                  >
                    <ToggleButton value="user">User</ToggleButton>
                    <ToggleButton value="manager" disabled={deptHasManager}>
                      Manager {deptHasManager ? '(Taken)' : ''}
                    </ToggleButton>
                  </ToggleButtonGroup>
                </Box>
              )}

              <Button
                fullWidth variant="contained" onClick={handleTypeNext}
                sx={{
                  background: 'linear-gradient(to right, #a78bfa, #6366f1)',
                  '&:hover': { background: 'linear-gradient(to right, #6366f1, #a78bfa)' },
                  py: 1.2, fontWeight: 600,
                }}
              >
                Next →
              </Button>
            </Box>
          )}

          {/* STEP 3: Registration Form */}
          {step === 'form' && (
            <form onSubmit={handleSubmit}>
              <TextField
                label="Full Name" fullWidth margin="normal"
                value={name} onChange={(e) => setName(e.target.value)}
                required autoFocus
              />
              <TextField
                label="Email" type="email" fullWidth margin="normal"
                value={email} onChange={(e) => setEmail(e.target.value)}
                required
              />
              <TextField
                label="Password" type="password" fullWidth margin="normal"
                value={password} onChange={(e) => setPassword(e.target.value)}
                required
              />
              {userType === 'manager' && (
                <TextField
                  label="Root Password" type="password" fullWidth margin="normal"
                  value={rootPassword} onChange={(e) => setRootPassword(e.target.value)}
                  helperText="Enter the admin root password to register as Manager"
                  required
                />
              )}
              <Button
                type="submit" fullWidth variant="contained" disabled={loading}
                sx={{
                  mt: 3, py: 1.2, fontWeight: 600,
                  background: 'linear-gradient(to right, #a78bfa, #6366f1)',
                  '&:hover': { background: 'linear-gradient(to right, #6366f1, #a78bfa)' },
                }}
              >
                {loading
                  ? <CircularProgress size={22} sx={{ color: '#fff' }} />
                  : `Register as ${userType.toUpperCase()}`
                }
              </Button>
            </form>
          )}
        </Paper>
      </Container>
    </Box>
  );
}