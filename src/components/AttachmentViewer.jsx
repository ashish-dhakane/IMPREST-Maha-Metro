import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Box, Typography, CircularProgress, Link } from '@mui/material';
import expenseApi from '../api/expenseApi';
import { useAuth } from '../contexts/AuthContext';

const AttachmentViewer = () => {
  const { expenseId } = useParams();
  const { token } = useAuth();
  const [attachments, setAttachments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchAttachments = async () => {
      if (!token || !expenseId) {
        setError("Invalid request.");
        setIsLoading(false);
        return;
      }

      try {
        const expense = await expenseApi.getExpenseWithAttachments(expenseId, token);
        if (expense.attachments && expense.attachments.length > 0) {
          const fetchedAttachments = [];
          for (const attachment of expense.attachments) {
            // Fetch blob data
            const blob = await expenseApi.getAttachment(attachment.filePath, token);
            // Create a temporary URL
            const url = URL.createObjectURL(blob);
            fetchedAttachments.push({
              fileName: attachment.fileName,
              url: url
            });
          }
          setAttachments(fetchedAttachments);
        } else {
          setError("No attachments found for this expense.");
        }
      } catch (err) {
        console.error("Error fetching attachments:", err);
        setError("Failed to load attachments.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchAttachments();

    // Cleanup: revoke the object URLs when the component unmounts
    return () => {
      attachments.forEach(att => URL.revokeObjectURL(att.url));
    };
  }, [expenseId, token]);

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', flexDirection: 'column' }}>
        <CircularProgress />
        <Typography sx={{ mt: 2 }}>Loading attachments...</Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <Typography color="error" variant="h6">{error}</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 4, bgcolor: '#f0f2f5', minHeight: '100vh' }}>
      <Typography variant="h4" gutterBottom>Expense Attachments</Typography>
      {attachments.length > 0 ? (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {attachments.map((attachment, index) => (
            <Box key={index} sx={{ p: 2, bgcolor: 'white', borderRadius: 2, boxShadow: 1 }}>
              <Typography variant="body1">
                <Link href={attachment.url} target="_blank" rel="noopener noreferrer">
                  {attachment.fileName}
                </Link>
              </Typography>
            </Box>
          ))}
        </Box>
      ) : (
        <Typography>No attachments found.</Typography>
      )}
    </Box>
  );
};

export default AttachmentViewer;