require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();
const PORT = 4002;

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.json({ success: true, message: 'Test server running' });
});

app.listen(PORT, () => {
  console.log(`Test server running on port ${PORT}`);
});