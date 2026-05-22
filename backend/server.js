const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Routes
const ipRoutes = require('./routes/ip.routes');
const domainRoutes = require('./routes/domain.routes');
const chatRoutes = require('./routes/chat.routes');

app.use('/api/ip', ipRoutes);
app.use('/api/domain', domainRoutes);
app.use('/api/chat', chatRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok', message: 'API is running' });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
