// // File: ImprestEditForm.jsx
// import React, { useState, useEffect, useRef } from 'react';
// import {
//   TextField, Button, Box, IconButton,
//   FormControl, InputLabel, MenuItem, Select, Typography,
//   Alert, Snackbar, Chip,
//   Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper,
//   Grid, Divider, Autocomplete, Stack,
// } from '@mui/material';
// import ArrowBackIcon from '@mui/icons-material/ArrowBack';
// import AttachFileIcon from '@mui/icons-material/AttachFile';
// import DeleteIcon from '@mui/icons-material/Delete';
// import AddCircleIcon from '@mui/icons-material/AddCircle';
// import { useAuth } from '../contexts/AuthContext';
// import expenseApi from '../api/expenseApi';
// import categoryApi from '../api/categoryApi';
// import departmentApi from '../api/departmentApi';
// import { LocalizationProvider, DatePicker } from '@mui/x-date-pickers';
// import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
// import { enIN } from 'date-fns/locale';
// import { useLocation } from 'react-router-dom';

// // Utility to create a new, empty row item
// const createNewImprestItem = () => ({
//   id: Date.now(),
//   particulars: '',
//   description: '',
//   amount: '',
//   billNo: '',
//   billDate: null,
//   categoryId: '',
//   attachments: [],
//   errors: {},
// });

// const MAX_FILE_SIZE = 4 * 1024 * 1024;
// const ALLOWED_FILE_TYPES = ['application/pdf'];

// export default function ImprestEditForm({
//   onBack,
//   onSubmitSuccess,
//   balance = 0,
//   initialData = null,
//   isEditing = false,
// }) {
//   const { token, user } = useAuth();
//   const departmentId = user?.departmentId;
//   const location = useLocation();
//     // console.log("ImprestEditForm initialData:", initialData);   
//   // Accept initialData from props OR from location.state (backwards compatible)
//   const providedData = initialData || location.state?.imprestToEdit || null;
//   const defaultData = providedData || { month: '', expenses: [], attachments: [], approverId: '' };

//   // Imprest ID display / API identifier (try batchReferenceId first)
//   const imprestId =  providedData?.month || defaultData?.month || 'N/A';

//   // --- State ---
//   const [imprestItems, setImprestItems] = useState([createNewImprestItem()]);
//   const [categories, setCategories] = useState([]);
//   const [approvers, setApprovers] = useState([]);
//   const [selectedApproverId, setSelectedApproverId] = useState(defaultData?.approverId || '');
//   const [departmentLimit, setDepartmentLimit] = useState(0);

//   // generalFiles: mixture of existing attachment metadata and newly chosen File objects
//   // existing attachments format: { isExisting: true, attachmentId, filePath, fileName }
//   // new files format: File instance (no isExisting)
//   const [generalFiles, setGeneralFiles] = useState([]);
//   const [noteFile, setNoteFile] = useState(null);

//   // Track which existing attachment IDs the user removed (so we can tell the backend)
//   const [removedAttachmentIds, setRemovedAttachmentIds] = useState([]);

//   const [snackbarOpen, setSnackbarOpen] = useState(false);
//   const [snackbarMessage, setSnackbarMessage] = useState('');
//   const [snackbarSeverity, setSnackbarSeverity] = useState('success');
//   const fileInputRefs = useRef({ general: null, note: null });

//   // total amount derived
//   const totalAmount = imprestItems.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);

//   // --- Load dropdowns (categories / approvers / dept limit) ---
//   useEffect(() => {
//     const fetchCategories = async () => {
//       if (!token) return;
//       try {
//         const data = await categoryApi.getAllCategories(token);
//         setCategories(Array.isArray(data) ? data : []);
//       } catch (err) {
//         console.error('Error fetching categories:', err);
//         setCategories([]);
//       }
//     };

//     const fetchApprovers = async () => {
//       if (!token || !departmentId) return;
//       try {
//         const data = await expenseApi.getUsersByDepartmentId(token, departmentId);
//         setApprovers(Array.isArray(data) ? data : []);
//       } catch (err) {
//         console.error('Error fetching approvers:', err);
//         setApprovers([]);
//       }
//     };

//     const fetchDepartmentLimit = async () => {
//       if (!token || !departmentId) return;
//       try {
//         const dept = await departmentApi.getDepartmentById(departmentId, token);
//         setDepartmentLimit(dept?.limit || 0);
//       } catch (err) {
//         console.error('Error fetching department limit:', err);
//         setDepartmentLimit(0);
//       }
//     };

//     fetchCategories();
//     fetchApprovers();
//     fetchDepartmentLimit();
//   }, [token, departmentId]);

//   // --- Initialize form state when editing data is provided ---
//   useEffect(() => {
//     if (!isEditing || !providedData) return;

//     // Map expenses -> imprestItems
//     const mappedItems = (providedData.expenses || []).map((it) => ({
//       id: it.expenseId ?? Date.now() + Math.random(),
//       particulars: it.particulars ?? it.description ?? '',
//       description: it.description ?? '',
//       amount: (it.amount != null) ? String(it.amount) : '',
//       billNo: it.billNo ?? '',
//       billDate: it.expenseDate ? new Date(it.expenseDate) : (it.billDate ? new Date(it.billDate) : null),
//       categoryId: it.categoryId ?? '',
//       attachments: [], // expense-level attachments not used by current UI; kept for future
//       errors: {},
//     }));

//     setImprestItems(mappedItems.length ? mappedItems : [createNewImprestItem()]);

//     // Map top-level attachments (existing)
//     const existing = (providedData.attachments || []).map((att) => ({
//       isExisting: true,
//       attachmentId: att.attachmentId ?? att.id ?? null,
//       filePath: att.filePath ?? att.fileUrl ?? att.path ?? null,
//       fileName: att.fileName ?? att.name ?? (att.filePath ? att.filePath.split('/').pop() : 'file'),
//       contentType: att.contentType ?? null,
//     }));

//     setGeneralFiles(existing);
//     setNoteFile(providedData.noteFile ?? null); // if present

//     // Approver + any top level fields
//     setSelectedApproverId(providedData.approverId || '');

//     // reset removed list
//     setRemovedAttachmentIds([]);

//   }, [isEditing, providedData]);

//   // --- Line item handlers ---
//   const handleAddItem = () => setImprestItems((prev) => [...prev, createNewImprestItem()]);
//   const handleRemoveItem = (id) => {
//     if (imprestItems.length === 1) return;
//     setImprestItems((prev) => prev.filter((it) => it.id !== id));
//   };
//   const handleItemChange = (id, field, value) => {
//     setImprestItems((prev) => prev.map((it) => it.id === id ? { ...it, [field]: value, errors: { ...it.errors, [field]: '' } } : it));
//   };

//   // --- File management ---
//   // Add new Files (File objects) to generalFiles (keep existing objects as-is)
//   const handleGeneralFileChange = (event) => {
//     const newFiles = Array.from(event.target.files || []);
//     if (!newFiles.length) return;
//     setGeneralFiles((prev) => [...prev, ...newFiles]);
//     if (fileInputRefs.current.general) fileInputRefs.current.general.value = null;
//   };

//   const handleNoteFileChange = (event) => {
//     const file = event.target.files?.[0] ?? null;
//     setNoteFile(file);
//     if (fileInputRefs.current.note) fileInputRefs.current.note.value = null;
//   };

//   // Remove a general file. Accept either existing metadata (with attachmentId) or new File (by name)
//   const handleRemoveGeneralFile = (identifier) => {
//     // identifier could be attachmentId (number/string) or fileName
//     setGeneralFiles((prev) => {
//       const fileToRemove = prev.find(f => (f.isExisting ? f.attachmentId === identifier : f.name === identifier));
//       if (!fileToRemove) return prev;
//       // if existing, add to removedAttachmentIds
//       if (fileToRemove.isExisting && fileToRemove.attachmentId != null) {
//         setRemovedAttachmentIds((r) => [...r, fileToRemove.attachmentId]);
//       }
//       return prev.filter(f => (f === fileToRemove) ? false : true);
//     });
//   };

//   const handleRemoveNoteFile = () => {
//     setNoteFile(null);
//     if (fileInputRefs.current.note) fileInputRefs.current.note.value = null;
//   };

//   // --- Validation (kept mostly same as your create form) ---
//   const validateForm = () => {
//     let overallIsValid = true;
//     let firstError = '';
//     const limit = Number(departmentLimit || 0);
//     const balanceToCheck = Number(balance || 0);

//     const validatedItems = imprestItems.map((item) => {
//       let tempErrors = {};
//       let itemIsValid = true;
//       const currentAmount = parseFloat(item.amount || 0);

//       if (!item.particulars || !String(item.particulars).trim()) {
//         tempErrors.particulars = 'Description is required.';
//         itemIsValid = false;
//       }
//       if (!item.amount || isNaN(currentAmount) || currentAmount <= 0) {
//         tempErrors.amount = 'Valid amount is required.';
//         itemIsValid = false;
//       }
//       if (!item.billNo || !String(item.billNo).trim()) {
//         tempErrors.billNo = 'Bill No. is required.';
//         itemIsValid = false;
//       }
//       if (!item.billDate || new Date(item.billDate) > new Date()) {
//         tempErrors.billDate = 'Valid past/present date is required.';
//         itemIsValid = false;
//       }
//       if (!itemIsValid) overallIsValid = false;
//       return { ...item, errors: tempErrors };
//     });

//     setImprestItems(validatedItems);

//     if (overallIsValid) {
//       if (balanceToCheck > 0 && totalAmount > balanceToCheck) {
//         overallIsValid = false;
//         firstError = `Total amount (₹${totalAmount.toFixed(2)}) exceeds current Imprest balance (₹${balanceToCheck.toFixed(2)}).`;
//       }

//       // Attachments check: existing + new
//       const filesToCheck = [...generalFiles, ...(noteFile ? [noteFile] : [])];
//       if (filesToCheck.length === 0) {
//         overallIsValid = false;
//         if (!firstError) firstError = 'At least one attachment (Bill or Note) is required.';
//       } else {
//         for (const f of filesToCheck) {
//           // skip metadata objects for size/type test (only check File objects)
//           if (f instanceof File) {
//             if (f.size > MAX_FILE_SIZE) {
//               overallIsValid = false;
//               if (!firstError) firstError = `${f.name} is larger than 4MB.`;
//             }
//             if (!ALLOWED_FILE_TYPES.includes(f.type)) {
//               overallIsValid = false;
//               if (!firstError) firstError = `${f.name} has an unsupported type. Allowed: PDF, JPG, PNG.`;
//             }
//           }
//         }
//       }

//       if (!selectedApproverId) {
//         overallIsValid = false;
//         if (!firstError) firstError = 'Approver must be selected.';
//       }
//     } else {
//       // if item-level invalid, pick first error
//       const firstInvalid = validatedItems.find(i => Object.keys(i.errors || {}).length > 0);
//       if (firstInvalid) {
//         firstError = Object.values(firstInvalid.errors).find(Boolean) || firstError;
//       }
//     }

//     return { isValid: overallIsValid, firstError };
//   };

//   // --- Submission Handler (update) ---
//   const handleSubmit = async (e, isDraft = false) => {
//     e.preventDefault();
//     const { isValid, firstError } = validateForm();
//     if (!isDraft && !isValid) {
//       setSnackbarMessage(firstError || 'Please correct the errors in the form.');
//       setSnackbarSeverity('error');
//       setSnackbarOpen(true);
//       return;
//     }

//     // Prepare line items payload (use expenseId as id where present)
//     const lineItems = imprestItems.map((item) => ({
//       expenseId: item.id,
//       particulars: item.particulars,
//       amount: parseFloat(item.amount || 0),
//       billNo: item.billNo,
//       expenseDate: item.billDate ? (new Date(item.billDate).toISOString().split('T')[0]) : null,
//       categoryId: item.categoryId || null,
//       status: isDraft ? 'Draft' : 'Pending',
//     }));

//     const formData = new FormData();
//     formData.append('ImprestId', imprestId);
//     formData.append('ApproverId', selectedApproverId);
//     formData.append('LineItems', JSON.stringify(lineItems));
//     formData.append('IsDraft', isDraft);

//     // Append new files only (File instances)
//     for (const f of generalFiles) {
//       if (f instanceof File) {
//         formData.append('Files', f, f.name);
//       }
//     }
//     if (noteFile && noteFile instanceof File) {
//       formData.append('Files', noteFile, noteFile.name);
//     }

//     // Tell backend which existing attachments remain/removed
//     const keptExistingIds = generalFiles.filter(f => f.isExisting && f.attachmentId != null).map(f => f.attachmentId);
//     formData.append('KeptAttachmentIds', JSON.stringify(keptExistingIds));
//     formData.append('RemovedAttachmentIds', JSON.stringify(removedAttachmentIds || []));

//     try {
//       console.log('Updating imprest:', { lineItems, imprestId, keptExistingIds, removedAttachmentIds });
//       await expenseApi.updateBulkExpenses(formData, token);

//       setSnackbarMessage(`Imprest successfully ${isDraft ? 'saved as draft' : 'updated'}!`);
//       setSnackbarSeverity('success');
//       setSnackbarOpen(true);

//       if (!isDraft && onSubmitSuccess) onSubmitSuccess();
//     } catch (err) {
//       console.error('Failed to update imprest:', err);
//       setSnackbarMessage('Failed to update imprest. Please try again.');
//       setSnackbarSeverity('error');
//       setSnackbarOpen(true);
//     }
//   };

//   const handleSnackbarClose = (_, reason) => {
//     if (reason === 'clickaway') return;
//     setSnackbarOpen(false);
//   };

//   // --- Render ---
//   return (
//     <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={enIN}>
//       <Box
//         component="form"
//         onSubmit={(e) => handleSubmit(e, false)}
//         sx={{ p: { xs: 2, sm: 4 }, m: 2, mt: 1, bgcolor: 'white', borderRadius: 3, boxShadow: 6 }}
//       >
//         <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pb: 2 }}>
//           <Box sx={{ display: 'flex', alignItems: 'center' }}>
//             <IconButton onClick={onBack} color="primary" sx={{ mr: 1 }}>
//               <ArrowBackIcon />
//             </IconButton>
//             <Typography variant="h5" fontWeight="bold" color="#4f46e5">
//               Edit Imprest ({imprestId})
//             </Typography>
//           </Box>
//         </Box>

//         <Divider sx={{ mb: 3 }} />

//         <Grid container spacing={3} alignItems="flex-start" sx={{ mb: 3 }}>
//           <Grid item xs={12} sm={6}>
//             <FormControl fullWidth required size="small">
//               <InputLabel id="approver-select-label">Select Approver</InputLabel>
//               <Select
//                 labelId="approver-select-label"
//                 value={selectedApproverId}
//                 label="Select Approver"
//                 sx={{ minWidth: 180 }}
//                 onChange={(e) => setSelectedApproverId(e.target.value)}
//               >
//                 <MenuItem value="">
//                   <em>None</em>
//                 </MenuItem>
//                 {approvers.map((a) => (
//                   // handle both possible shapes returned by your API
//                   <MenuItem key={a.userId ?? a.id} value={a.userId ?? a.id}>
//                     {a.userName ?? a.name}
//                   </MenuItem>
//                 ))}
//               </Select>
//             </FormControl>
//           </Grid>
//           <Grid item xs={12} sm={6}>
//             <Stack direction="row" spacing={3}>
//               {/* <TextField
//                 label="Current Imprest Balance"
//                 value={`₹ ${Number(balance).toFixed(2)}`}
//                 InputProps={{ readOnly: true }}
//                 fullWidth
//                 size="small"
//               /> */}
//               <TextField
//                 label="Department Limit"
//                 value={`₹ ${Number(departmentLimit).toFixed(2)}`}
//                 InputProps={{ readOnly: true }}
//                 fullWidth
//                 size="small"
//               />
//             </Stack>
//           </Grid>
//         </Grid>

//         <Divider sx={{ mb: 3 }} />

//         <Typography variant="h6" fontWeight="bold" sx={{ mb: 2 }}>
//           Expense Line Items
//         </Typography>

//         <TableContainer component={Paper} sx={{ mb: 2, border: '1px solid #e0e0e0', boxShadow: 'none' }}>
//           <Table size="small">
//             <TableHead>
//               <TableRow sx={{ bgcolor: '#E0F2FE' }}>
//                 <TableCell sx={{ minWidth: 450, fontWeight: 'bold' }}>Description* (max 500 character)</TableCell>
//                 <TableCell sx={{ minWidth: 180, fontWeight: 'bold' }}>Category*</TableCell>
//                 <TableCell sx={{ minWidth: 150, fontWeight: 'bold' }}>Amount* (₹)</TableCell>
//                 <TableCell sx={{ minWidth: 150, fontWeight: 'bold' }}>Bill No.*</TableCell>
//                 <TableCell sx={{ minWidth: 150, fontWeight: 'bold' }}>Bill Date*</TableCell>
//                 <TableCell sx={{ width: 60, fontWeight: 'bold', textAlign: 'center' }}>Action</TableCell>
//               </TableRow>
//             </TableHead>
//             <TableBody>
//               {imprestItems.map((item) => (
//                 <TableRow key={item.id} hover>
//                   <TableCell>
//                     <TextField
//                       value={item.particulars}
//                       onChange={(e) => handleItemChange(item.id, 'particulars', e.target.value)}
//                       multiline
//                       minRows={1}
//                       size="small"
//                       fullWidth
//                       placeholder="Enter details of expense..."
//                       inputProps={{ maxLength: 500 }}
//                       error={!!item.errors.particulars}
//                       helperText={`${item.particulars.length}/500 ${item.errors.particulars ? '| ' + item.errors.particulars : ''}`}
//                     />
//                   </TableCell>
//                   <TableCell>
//                     <Autocomplete
//                       options={categories}
//                       getOptionLabel={(option) => option.categoryName || ''}
//                       isOptionEqualToValue={(option, value) => option.categoryId === value.categoryId}
//                       value={categories.find(cat => cat.categoryId === item.categoryId) || null}
//                       onChange={(_, newValue) => handleItemChange(item.id, 'categoryId', newValue ? newValue.categoryId : '')}
//                       size="small"
//                       fullWidth
//                       renderInput={(params) => (
//                         <TextField {...params} error={!!item.errors.categoryId} helperText={item.errors.categoryId} />
//                       )}
//                     />
//                   </TableCell>
//                   <TableCell>
//                     <TextField
//                       value={item.amount}
//                       onChange={(e) => handleItemChange(item.id, 'amount', e.target.value)}
//                       size="small"
//                       fullWidth
//                       placeholder="0.00"
//                       type="number"
//                       inputProps={{ step: "0.01" }}
//                       error={!!item.errors.amount}
//                       helperText={item.errors.amount}
//                     />
//                   </TableCell>
//                   <TableCell>
//                     <TextField
//                       value={item.billNo}
//                       onChange={(e) => handleItemChange(item.id, 'billNo', e.target.value)}
//                       size="small"
//                       fullWidth
//                       error={!!item.errors.billNo}
//                       helperText={item.errors.billNo}
//                     />
//                   </TableCell>
//                   <TableCell>
//                     <DatePicker
//                       label=""
//                       value={item.billDate}
//                       onChange={(newValue) => handleItemChange(item.id, 'billDate', newValue)}
//                       slotProps={{
//                         textField: {
//                           size: 'small',
//                           fullWidth: true,
//                           error: !!item.errors.billDate,
//                           helperText: item.errors.billDate,
//                         }
//                       }}
//                     />
//                   </TableCell>
//                   <TableCell align="center">
//                     <IconButton onClick={() => handleRemoveItem(item.id)} color="error" disabled={imprestItems.length === 1}>
//                       <DeleteIcon />
//                     </IconButton>
//                   </TableCell>
//                 </TableRow>
//               ))}
//               <TableRow>
//                 <TableCell colSpan={6} sx={{ borderBottom: 'none', textAlign: 'right', pt: 0 }}>
//                   <Button startIcon={<AddCircleIcon />} onClick={handleAddItem} sx={{ textTransform: 'none', fontWeight: 'bold' }}>
//                     Add Another Item
//                   </Button>
//                 </TableCell>
//               </TableRow>
//             </TableBody>
//           </Table>
//         </TableContainer>

//         <Grid container spacing={3} sx={{ mt: 3, mb: 3 }}>
//           <Grid item xs={12} sm={6}>
//             <Typography variant="h6" fontWeight="bold">
//               Total Amount:
//               <Typography component="span" variant="h6" color="primary" sx={{ ml: 1 }}>
//                 ₹ {totalAmount.toFixed(2)}
//               </Typography>
//             </Typography>
//           </Grid>
//         </Grid>

//         <Divider sx={{ mb: 3 }} />

//         <Typography variant="h6" fontWeight="bold" sx={{ mb: 2 }}>
//           Attachments
//         </Typography>
//         <Grid container spacing={3}>
//           {/* General Files */}
//           <Grid item xs={12} sm={6}>
//             <Typography variant="subtitle1" gutterBottom fontWeight="bold">Bill(s) / General File(s)</Typography>
//             <input
//               type="file"
//               id="general-file-upload-input"
//               multiple
//               hidden
//               onChange={handleGeneralFileChange}
//               accept={ALLOWED_FILE_TYPES.join(',')}
//               ref={(el) => (fileInputRefs.current.general = el)}
//             />
//             <Button variant="outlined" component="label" htmlFor="general-file-upload-input" startIcon={<AttachFileIcon />} fullWidth size="large" sx={{ textTransform: 'none' }}>
//               Upload Bill(s) / General File(s)
//             </Button>
//             <Box sx={{ mt: 1, display: 'flex', flexWrap: 'wrap', gap: 1 }}>
//               {generalFiles.map((file, index) => (
//                 file.isExisting ? (
//                   <Chip
//                     key={`existing-${file.attachmentId}-${index}`}
//                     label={file.fileName}
//                     onDelete={() => handleRemoveGeneralFile(file.attachmentId)}
//                     deleteIcon={<DeleteIcon />}
//                     color="primary"
//                     variant="filled"
//                     size="small"
//                   />
//                 ) : (
//                   <Chip
//                     key={`new-${file.name}-${index}`}
//                     label={file.name}
//                     onDelete={() => handleRemoveGeneralFile(file.name)}
//                     deleteIcon={<DeleteIcon />}
//                     color="primary"
//                     variant="filled"
//                     size="small"
//                   />
//                 )
//               ))}
//             </Box>
//           </Grid>

//           {/* Note File */}
//           <Grid item xs={12} sm={6}>
//             <Typography variant="subtitle1" gutterBottom fontWeight="bold">Note File (Optional)</Typography>
//             <input
//               type="file"
//               id="note-file-upload-input"
//               hidden
//               onChange={handleNoteFileChange}
//               accept={ALLOWED_FILE_TYPES.join(',')}
//               ref={(el) => (fileInputRefs.current.note = el)}
//             />
//             <Button variant="outlined" component="label" htmlFor="note-file-upload-input" startIcon={<AttachFileIcon />} fullWidth size="large" sx={{ textTransform: 'none' }} disabled={!!noteFile}>
//               {noteFile ? 'Note Attached' : 'Upload Note File'}
//             </Button>
//             <Box sx={{ mt: 1, display: 'flex', flexWrap: 'wrap', gap: 1 }}>
//               {noteFile && (
//                 <Chip
//                   label={noteFile.name || noteFile.fileName}
//                   onDelete={handleRemoveNoteFile}
//                   deleteIcon={<DeleteIcon />}
//                   color="secondary"
//                   variant="filled"
//                   size="small"
//                 />
//               )}
//             </Box>
//           </Grid>
//         </Grid>

//         <Divider sx={{ my: 4 }} />

//         <Box sx={{ display: 'flex', justifyContent: 'flex-start' }}>
//           {/* <Button variant="outlined" onClick={(e) => handleSubmit(e, true)} size="large" sx={{ borderColor: '#6366f1', color: '#6366f1', fontWeight: 'bold', textTransform: 'none', px: 4, mr: 2 }}>
//             Save as Draft
//           </Button> */}
//           <Button variant="contained" color="primary" type="submit" size="large" sx={{ background: 'linear-gradient(to right, #6366f1, #a78bfa)', color: 'white', fontWeight: 'bold', textTransform: 'none', px: 4 }}>
//             Update Imprest
//           </Button>
//         </Box>

//         <Snackbar open={snackbarOpen} autoHideDuration={6000} onClose={handleSnackbarClose} anchorOrigin={{ vertical: 'top', horizontal: 'center' }}>
//           <Alert onClose={handleSnackbarClose} severity={snackbarSeverity} sx={{ width: '100%', fontSize: '1rem', fontWeight: 'bold', borderRadius: '8px' }}>
//             {snackbarMessage}
//           </Alert>
//         </Snackbar>
//       </Box>
//     </LocalizationProvider>
//   );
// }

// File: ImprestEditForm.jsx
import React, { useState, useEffect, useRef } from 'react';
import {
  TextField, Button, Box, IconButton,
  FormControl, InputLabel, MenuItem, Select, Typography,
  Alert, Snackbar, Chip,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper,
  Grid, Divider, Autocomplete, Stack,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import DeleteIcon from '@mui/icons-material/Delete';
import AddCircleIcon from '@mui/icons-material/AddCircle';
import { useAuth } from '../contexts/AuthContext';
import expenseApi from '../api/expenseApi';
import categoryApi from '../api/categoryApi';
import departmentApi from '../api/departmentApi';
import { LocalizationProvider, DatePicker } from '@mui/x-date-pickers';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { enIN } from 'date-fns/locale';
import { useLocation } from 'react-router-dom';

const createNewImprestItem = () => ({
  id: Date.now(),
  particulars: '',
  description: '',
  amount: '',
  billNo: '',
  billDate: null,
  categoryId: '',
  is_submitted: false,
  attachments: [],
  errors: {},
});

export default function ImprestEditForm({
  onBack,
  onSubmitSuccess,
  balance = 0,
  initialData = null,
  isEditing = false,
}) {
  const { token, user } = useAuth();
  const departmentId = user?.departmentId;
  const location = useLocation();

  const providedData = initialData || location.state?.imprestToEdit || null;
  const defaultData = providedData || { month: '', expenses: [], attachments: [], approverId: '' };

  const imprestId = providedData?.month || defaultData?.month || 'N/A';

  const [imprestItems, setImprestItems] = useState([createNewImprestItem()]);
  const [categories, setCategories] = useState([]);
  const [approvers, setApprovers] = useState([]);
  const [selectedApproverId, setSelectedApproverId] = useState(defaultData?.approverId || '');
  const [departmentLimit, setDepartmentLimit] = useState(0);

  const [generalFiles, setGeneralFiles] = useState([]);
  const [noteFile, setNoteFile] = useState(null);
  const [removedAttachmentIds, setRemovedAttachmentIds] = useState([]);

  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  const [snackbarSeverity, setSnackbarSeverity] = useState('success');

  const fileInputRefs = useRef({ general: null, note: null });

  const totalAmount = imprestItems.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);

  // ---------------- FETCH ----------------
// Fetch approvers without role-based filtering to ensure manager appears
useEffect(() => {
  const fetchApprovers = async () => {
    if (!token || !departmentId) return;
    try {
      let users;
      if (user?.role && user.role.toLowerCase() === 'manager') {
        const rawData = await expenseApi.getForwardList(token);
        // Process rawData as before, but keep all entries
        users = rawData.map(u => ({
          userId: u.userId,
          userName: u.userName || u.user_name || `User ${u.userId}`,
          roleId: u.roleId,
        }));
      } else {
        users = await expenseApi.getUsersByDepartmentId(departmentId, user?.userId);
      }
      // Directly set approvers list; no role filtering so manager appears
      setApprovers(Array.isArray(users) ? users : []);
    } catch (e) {
      console.error(e);
      setApprovers([]);
    }
  };
  fetchApprovers();
}, [token, departmentId, user]);

  // ---------------- LOAD EDIT DATA ----------------
  useEffect(() => {
    if (!isEditing || !providedData) return;

    const mappedItems = (providedData.expenses || []).map((it) => ({
      id: it.expenseId || it.expense_id,
      particulars: it.particulars || '',
      amount: it.amount?.toString() || '',
      billNo: it.billNo || it.bill_no || '',
      billDate: it.expenseDate || it.expense_date ? new Date(it.expenseDate || it.expense_date) : null,
      categoryId: it.categoryId || it.category_id || '',
      is_submitted: it.is_submitted === true || it.isSubmitted === true || it.status === 'Approved' || it.status === 'Rejected',
      errors: {},
    }));

    setImprestItems(mappedItems);

    const existing = (providedData.attachments || []).map((att) => ({
      isExisting: true,
      attachmentId: att.attachmentId || att.attachment_id,
      fileName: att.fileName || att.file_name,
      filePath: att.filePath || att.file_path,
    }));

    setGeneralFiles(existing);
    setSelectedApproverId(providedData.approverId || providedData.approver_id || '');
  }, [isEditing, providedData]);

  // ---------------- HANDLERS ----------------
  const handleItemChange = (id, field, value) => {
    setImprestItems((prev) =>
      prev.map((it) =>
        it.id === id ? { ...it, [field]: value } : it
      )
    );
  };

  const handleAddItem = () => setImprestItems((p) => [...p, createNewImprestItem()]);

  const handleRemoveItem = (id) => {
    setImprestItems((p) => p.filter((i) => i.id !== id));
  };

  const handleGeneralFileChange = (e) => {
    const files = Array.from(e.target.files || []);
    setGeneralFiles((prev) => [...prev, ...files]);
  };

  const handleRemoveGeneralFile = (id) => {
    setGeneralFiles((prev) => {
      const file = prev.find(f => f.attachmentId === id || f.name === id);
      if (file?.isExisting) {
        setRemovedAttachmentIds((r) => [...r, file.attachmentId]);
      }
      return prev.filter(f => f !== file);
    });
  };

  // ---------------- SUBMIT ----------------
  const handleSubmit = async (e) => {
    e.preventDefault();

    const lineItems = imprestItems.map((item) => ({
      expenseId: item.id,
      particulars: item.particulars,
      amount: parseFloat(item.amount),
      bill_no: item.billNo || '',
      expense_date: item.billDate ? (item.billDate instanceof Date ? item.billDate.toISOString().split('T')[0] : new Date(item.billDate).toISOString().split('T')[0]) : null,
      category_id: item.categoryId || null,
    }));

    const formData = new FormData();
    formData.append('ImprestId', imprestId);
    formData.append('ApproverId', selectedApproverId);
    formData.append('LineItems', JSON.stringify(lineItems));

    generalFiles.forEach((f) => {
      if (f instanceof File) {
        formData.append('Files', f);
      }
    });

    formData.append('RemovedAttachmentIds', JSON.stringify(removedAttachmentIds));

    try {
      await expenseApi.updateBulkExpenses(formData, token);

      setSnackbarMessage("Updated successfully");
      setSnackbarSeverity("success");
      setSnackbarOpen(true);

      onSubmitSuccess && onSubmitSuccess();

    } catch (err) {
      console.error(err);
      setSnackbarMessage("Update failed");
      setSnackbarSeverity("error");
      setSnackbarOpen(true);
    }
  };

  // ---------------- UI ----------------
  // return (
  //   <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={enIN}>
  //     <Box component="form" onSubmit={handleSubmit} sx={{ p: 3 }}>

  //       <FormControl fullWidth sx={{ mb: 2 }}>
  //         <InputLabel>Select Approver</InputLabel>
  //         <Select
  //           value={selectedApproverId}
  //           label="Select Approver"
  //           onChange={(e) => setSelectedApproverId(e.target.value)}
  //         >
  //           {approvers.map((a) => (
  //             <MenuItem
  //               key={a.userId || a.user_id}
  //               value={a.userId || a.user_id}
  //             >
  //               {a.userName || a.user_name}
  //             </MenuItem>
  //           ))}
  //         </Select>
  //       </FormControl>

  //       <TableContainer component={Paper}>
  //         <Table>
  //           <TableHead>
  //             <TableRow>
  //               <TableCell>Description</TableCell>
  //               <TableCell>Category</TableCell>
  //               <TableCell>Amount</TableCell>
  //               <TableCell>Bill No</TableCell>
  //               <TableCell>Date</TableCell>
  //               <TableCell>Action</TableCell>
  //             </TableRow>
  //           </TableHead>

  //           <TableBody>
  //             {imprestItems.map((item) => {
  //               const isLocked = item.is_submitted;

  //               return (
  //                 <TableRow key={item.id}>
  //                   <TableCell>
  //                     <TextField
  //                       value={item.particulars}
  //                       disabled={isLocked}
  //                       onChange={(e) => handleItemChange(item.id, 'particulars', e.target.value)}
  //                     />
  //                   </TableCell>

  //                   <TableCell>
  //                     <Autocomplete
  //                       options={categories}
  //                       getOptionLabel={(o) => o.categoryName}
  //                       value={categories.find(c => String(c.categoryId) === String(item.categoryId)) || null}
  //                       disabled={isLocked}
  //                       onChange={(_, val) =>
  //                         handleItemChange(item.id, 'categoryId', val?.categoryId || '')
  //                       }
  //                       renderInput={(params) => <TextField {...params} />}
  //                     />
  //                   </TableCell>

  //                   <TableCell>
  //                     <TextField
  //                       type="number"
  //                       value={item.amount}
  //                       disabled={isLocked}
  //                       onChange={(e) => handleItemChange(item.id, 'amount', e.target.value)}
  //                     />
  //                   </TableCell>

  //                   <TableCell>
  //                     <TextField
  //                       value={item.billNo}
  //                       disabled={isLocked}
  //                       onChange={(e) => handleItemChange(item.id, 'billNo', e.target.value)}
  //                     />
  //                   </TableCell>

  //                   <TableCell>
  //                     <DatePicker
  //                       value={item.billDate}
  //                       disabled={isLocked}
  //                       onChange={(val) => handleItemChange(item.id, 'billDate', val)}
  //                     />
  //                   </TableCell>

  //                   <TableCell>
  //                     <IconButton
  //                       disabled={isLocked}
  //                       onClick={() => handleRemoveItem(item.id)}
  //                     >
  //                       <DeleteIcon />
  //                     </IconButton>
  //                   </TableCell>
  //                 </TableRow>
  //               );
  //             })}
  //           </TableBody>
  //         </Table>
  //       </TableContainer>

  //       <Box mt={2}>
  //         <Button onClick={handleAddItem}>Add Row</Button>
  //       </Box>

  //       <Box mt={3}>
  //         <Typography>Attachments</Typography>

  //         <input
  //           type="file"
  //           multiple
  //           onChange={handleGeneralFileChange}
  //           disabled={imprestItems.some(i => i.is_submitted)}
  //         />

  //         {generalFiles.map((f, i) => (
  //           <Chip
  //             key={i}
  //             label={f.fileName || f.name}
  //             onDelete={
  //               !imprestItems.some(i => i.is_submitted)
  //                 ? () => handleRemoveGeneralFile(f.attachmentId || f.name)
  //                 : undefined
  //             }
  //           />
  //         ))}
  //       </Box>

  //       <Box mt={3}>
  //         <Button type="submit" variant="contained">
  //           Update
  //         </Button>
  //       </Box>

  //       <Snackbar open={snackbarOpen} autoHideDuration={6000}>
  //         <Alert severity={snackbarSeverity}>{snackbarMessage}</Alert>
  //       </Snackbar>

  //     </Box>
  //   </LocalizationProvider>
  // );
return (
  <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={enIN}>
    <Box
      component="form"
      onSubmit={handleSubmit}
      sx={{
        p: { xs: 2, md: 4 },
        maxWidth: 1200,
        margin: 'auto',
      }}
    >

      {/* HEADER */}
      <Box sx={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        mb: 3
      }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <IconButton onClick={onBack}>
            <ArrowBackIcon />
          </IconButton>
          <Typography variant="h5" fontWeight="bold">
            Edit Imprest
          </Typography>
        </Box>

        <Typography variant="subtitle1" color="text.secondary">
          ID: {imprestId}
        </Typography>
      </Box>

      <Paper sx={{ p: 3, borderRadius: 3, mb: 3 }}>

        {/* APPROVER + LIMIT */}
        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <FormControl fullWidth size="small">
              <InputLabel>Select Approver</InputLabel>
              <Select
                value={selectedApproverId}
                label="Select Approver"
                onChange={(e) => setSelectedApproverId(e.target.value)}
              >
                {approvers.map((a) => (
                  <MenuItem
                    key={a.userId || a.user_id}
                    value={a.userId || a.user_id}
                  >
                    {a.userName || a.user_name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          {/* <Grid item xs={12} md={6}>
            <TextField
              label="Department Limit"
              value={`₹ ${Number(departmentLimit).toFixed(2)}`}
              InputProps={{ readOnly: true }}
              fullWidth
              size="small"
            />
          </Grid> */}
        </Grid>
      </Paper>

      {/* TABLE */}
      <Paper sx={{ borderRadius: 3, overflow: 'hidden' }}>
        <Table>
          <TableHead>
            <TableRow sx={{ bgcolor: '#f5f7fa' }}>
              <TableCell><b>Description</b></TableCell>
              <TableCell><b>Category</b></TableCell>
              <TableCell><b>Amount</b></TableCell>
              <TableCell><b>Bill No</b></TableCell>
              <TableCell><b>Date</b></TableCell>
              <TableCell align="center"><b>Action</b></TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {imprestItems.map((item) => {
              const isLocked = item.is_submitted;

              return (
                <TableRow key={item.id} hover>
                  <TableCell sx={{ width: 300 }}>
                    <TextField
                      value={item.particulars}
                      disabled={isLocked}
                      onChange={(e) =>
                        handleItemChange(item.id, 'particulars', e.target.value)
                      }
                      fullWidth
                      size="small"
                    />
                  </TableCell>

                  <TableCell sx={{ width: 200 }}>
                    <Autocomplete
                      options={categories}
                      getOptionLabel={(o) => o.category_name || ''}
                      value={
                        categories.find(
                          (c) => String(c.category_id) === String(item.categoryId)
                        ) || null
                      }
                      disabled={isLocked}
                      onChange={(_, val) =>
                        handleItemChange(item.id, 'categoryId', val?.category_id || '')
                      }
                      renderInput={(params) => (
                        <TextField {...params} size="small" />
                      )}
                    />
                  </TableCell>

                  <TableCell sx={{ width: 150 }}>
                    <TextField
                      type="number"
                      value={item.amount}
                      disabled={isLocked}
                      onChange={(e) =>
                        handleItemChange(item.id, 'amount', e.target.value)
                      }
                      fullWidth
                      size="small"
                    />
                  </TableCell>

                  <TableCell sx={{ width: 150 }}>
                    <TextField
                      value={item.billNo}
                      disabled={isLocked}
                      onChange={(e) =>
                        handleItemChange(item.id, 'billNo', e.target.value)
                      }
                      fullWidth
                      size="small"
                    />
                  </TableCell>

                  <TableCell sx={{ width: 180 }}>
                    <DatePicker
                      value={item.billDate}
                      disabled={isLocked}
                      onChange={(val) =>
                        handleItemChange(item.id, 'billDate', val)
                      }
                      minDate={new Date(new Date().getFullYear(), new Date().getMonth(), 1)}
  maxDate={new Date()}
                      slotProps={{
                        textField: {
                          size: 'small',
                          fullWidth: true,
                        },
                      }}
                    />
                  </TableCell>

                  <TableCell align="center">
                    <IconButton
                      disabled={isLocked}
                      onClick={() => handleRemoveItem(item.id)}
                      color="error"
                    >
                      <DeleteIcon />
                    </IconButton>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>

        <Box sx={{ p: 2, textAlign: 'right' }}>
          <Button
            startIcon={<AddCircleIcon />}
            onClick={handleAddItem}
          >
            Add Item
          </Button>
        </Box>
      </Paper>

      {/* TOTAL */}
      <Box sx={{ mt: 3, display: 'flex', justifyContent: 'flex-end' }}>
        <Typography variant="h6">
          Total: ₹ {totalAmount.toFixed(2)}
        </Typography>
      </Box>

      {/* ATTACHMENTS */}
      <Paper sx={{ p: 3, mt: 3, borderRadius: 3 }}>
        <Typography variant="h6" mb={2}>
          Attachments
        </Typography>

        <Button
          variant="outlined"
          component="label"
          startIcon={<AttachFileIcon />}
          disabled={imprestItems.some(i => i.is_submitted)}
        >
          Upload Files
          <input hidden type="file" multiple onChange={handleGeneralFileChange} />
        </Button>

        <Box sx={{ mt: 2, display: 'flex', flexWrap: 'wrap', gap: 1 }}>
          {generalFiles.map((f, i) => (
            <Chip
              key={i}
              label={f.fileName || f.name}
              onDelete={
                !imprestItems.some(i => i.is_submitted)
                  ? () => handleRemoveGeneralFile(f.attachmentId || f.name)
                  : undefined
              }
            />
          ))}
        </Box>
      </Paper>

      {/* ACTION BUTTON */}
      <Box sx={{ mt: 4, textAlign: 'right' }}>
        <Button
          type="submit"
          variant="contained"
          size="large"
          sx={{
            px: 4,
            borderRadius: 2,
            textTransform: 'none'
          }}
        >
          Update Imprest
        </Button>
      </Box>

      {/* SNACKBAR */}
      <Snackbar open={snackbarOpen} autoHideDuration={6000}>
        <Alert severity={snackbarSeverity}>
          {snackbarMessage}
        </Alert>
      </Snackbar>

    </Box>
  </LocalizationProvider>
);
}