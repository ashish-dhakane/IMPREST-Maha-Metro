// src/pages/Unauthorized.jsx
import React from 'react';
import { Container, Typography } from '@mui/material';

export default function Unauthorized() {
  return (
    <Container sx={{ mt: 4 }}>
      <Typography variant="h4" color="error" align="center">
        403 - Unauthorized
      </Typography>
      <Typography align="center">
        You do not have permission to view this page.
      </Typography>
    </Container>
  );
}
