import React, { useEffect, useState } from 'react';
import {
  Box,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Typography,
  FormControl,
  FormHelperText,
  TextField,
  Button,
  InputAdornment,
} from '@mui/material';
import CurrencyRupeeIcon from '@mui/icons-material/CurrencyRupee';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';
import WarningIcon from '@mui/icons-material/Warning';

// Shared dialog for setting monthly balance.
// Props:
// - open: boolean
// - onClose: () => void
// - balance: number (Balance This Month)
// - initialCashInHand: number
// - initialCashInBank: number
// - onConfirm: async (hand: number, bank: number) => void
const MonthlyBalanceDialog = ({
  open,
  onClose,
  balance,
  initialCashInHand = 0,
  initialCashInBank = 0,
  onConfirm,
}) => {
  const [newCashBalances, setNewCashBalances] = useState({ hand: 0, bank: 0 });
  const [validationError, setValidationError] = useState('');
  const numericBalance = Math.max(0, Number(balance) || 0);

  useEffect(() => {
    if (open) {
      setNewCashBalances({
        hand: Number(initialCashInHand) || 0,
        bank: Number(initialCashInBank) || 0,
      });
      setValidationError('');
    }
  }, [open, initialCashInHand, initialCashInBank]);

  const formatCurrency = (amount) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
    }).format(typeof amount === 'number' ? amount : parseFloat(amount) || 0);

  const totalEntered =
    (parseFloat(newCashBalances.hand) || 0) +
    (parseFloat(newCashBalances.bank) || 0);

  const handleConfirmClick = async () => {
    const hand = parseFloat(newCashBalances.hand) || 0;
    const bank = parseFloat(newCashBalances.bank) || 0;
    await onConfirm(hand, bank);
  };

const disableConfirm = (parseFloat(newCashBalances.hand) || 0) > 1000;

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle
        sx={{ textAlign: 'center', bgcolor: '#E0F2F7', color: '#1E293B' }}
      >
        Set Monthly Balance Breakdown
      </DialogTitle>
      <DialogContent dividers>
        {/* <Box
          sx={{
            mb: 2,
            p: 1.5,
            borderRadius: 1,
            bgcolor: '#FFFBEB',
            border: '1px solid #FCD34D',
            textAlign: 'center',
          }}
        >
          <Typography variant="subtitle1" fontWeight="bold">
            Balance This Month: {formatCurrency(numericBalance)}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Total new amounts must match this balance exactly.
          </Typography>
        </Box> */}

        <FormControl fullWidth margin="normal" error={!!validationError}>
<TextField
  label="New Cash In Hand"
  type="number"
  value={newCashBalances.hand}
  onChange={(e) => {
    const val = parseFloat(e.target.value) || 0;
    if (val > 1000) {
      setValidationError('Cash in Hand cannot exceed ₹1,000.');
    } else {
      setValidationError('');
    }
    setNewCashBalances({ ...newCashBalances, hand: e.target.value });
  }}
  fullWidth
  InputProps={{
    startAdornment: (
      <InputAdornment position="start">
        <CurrencyRupeeIcon />
      </InputAdornment>
    ),
    inputProps: { min: 0, max: 1000, step: '0.01' },
  }}
  helperText="Maximum allowed: ₹1,000"
  variant="outlined"
  size="small"
/>
        </FormControl>

        <FormControl fullWidth margin="normal" error={!!validationError}>
          <TextField
            label="New Cash In Bank"
            type="number"
            value={newCashBalances.bank}
            onChange={(e) =>
              setNewCashBalances({
                ...newCashBalances,
                bank: e.target.value,
              })
            }
            fullWidth
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <AccountBalanceIcon />
                </InputAdornment>
              ),
            }}
            variant="outlined"
            size="small"
          />
          {validationError && (
            <FormHelperText
              sx={{ display: 'flex', alignItems: 'center', mt: 1 }}
            >
              <WarningIcon color="error" fontSize="small" sx={{ mr: 0.5 }} />
              {validationError}
            </FormHelperText>
          )}
        </FormControl>

        <Box
          sx={{ mt: 2, p: 1, border: '1px dashed #CBD5E1', borderRadius: 1 }}
        >
          <Typography variant="body2" color="text.secondary">
            Total Entered: {formatCurrency(totalEntered)}
          </Typography>
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} color="secondary" variant="outlined">
          Cancel
        </Button>
        <Button
          onClick={handleConfirmClick}
          color="primary"
          variant="contained"
          startIcon={<CurrencyRupeeIcon />}
          disabled={disableConfirm}
        >
          Confirm &amp; Save
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default MonthlyBalanceDialog;

