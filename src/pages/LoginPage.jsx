import React, { useState } from 'react';
import {
  Container, TextField, Button, Typography, Paper, Box, IconButton, InputAdornment
} from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import { useNavigate } from 'react-router-dom';
import { authAPI } from '../api/api';
import { useAuth } from '../contexts/AuthContext';

const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { loginUser } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await authAPI.login(email, password);
      if (response.success) {
        const { token, user } = response.data;
        loginUser(token);

        const userRole = (user.role || '').toLowerCase();
        if (userRole === 'admin') {
          navigate('/admin-dashboard');
        } else if (userRole === 'manager') {
          navigate('/ManagerHome');
        } else if (userRole.startsWith('finance') || userRole.includes('finance') || userRole === 'final approval') {
          navigate('/finance');
        } else {
          navigate('/user-dashboard');
        }
      } else {
        setError(response.message || 'Login failed');
      }
    } catch (err) {
      console.error('Login error:', err);
      setError('Invalid email or password');
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        background: 'linear-gradient(to bottom right, #e0f2fe, #f3e8ff)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        px: 2,
      }}
    >
      <Container maxWidth="sm">
        <Paper
          elevation={6}
          sx={{
            p: 4,
            borderRadius: 3,
            background: 'linear-gradient(to bottom right, #ede9fe, #e0f2fe)',
            backdropFilter: 'blur(4px)',
            boxShadow: '0 8px 20px rgba(0,0,0,0.1)',
          }}
        >
          <Typography
            variant="h4"
            align="center"
            fontWeight="bold"
            gutterBottom
            sx={{ color: '#4f46e5' }}
          >
            Imprest Application
          </Typography>
          <Typography variant="h6" align="center" gutterBottom sx={{ color: '#64748B' }}>
            Sign in to your account
          </Typography>

          {error && (
            <Box sx={{ bgcolor: '#FEE2E2', border: '1px solid #FCA5A5', borderRadius: 2, p: 1.5, mb: 2 }}>
              <Typography color="error" align="center" fontSize="0.9rem">{error}</Typography>
            </Box>
          )}

          <form onSubmit={handleSubmit}>
            <TextField
              label="Email"
              type="email"
              fullWidth
              margin="normal"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <TextField
              label="Password"
              type={showPassword ? 'text' : 'password'}
              fullWidth
              margin="normal"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      onClick={() => setShowPassword(prev => !prev)}
                      edge="end"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />

            <Button
              type="submit"
              fullWidth
              variant="contained"
              sx={{
                mt: 3,
                py: 1.3,
                fontWeight: 700,
                fontSize: '1rem',
                background: 'linear-gradient(to right, #a78bfa, #6366f1)',
                '&:hover': {
                  background: 'linear-gradient(to right, #6366f1, #a78bfa)',
                },
                borderRadius: 2,
              }}
            >
              Log In
            </Button>
          </form>

          {/* NOTE: "Add New User" button removed. Only Admin can add users via Admin Dashboard. */}

          <Typography variant="caption" align="center" display="block" sx={{ mt: 3, color: '#94A3B8' }}>
            Contact your administrator if you need access.
          </Typography>
        </Paper>
      </Container>
    </Box>
  );
};

export default LoginPage;