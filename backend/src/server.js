require("dotenv").config();

const express = require('express')
const cors = require('cors')
const pool = require('./db')
const authRoutes = require('./routes/auth')
const authenticateToken = require('./middleware/auth')
const problemRoutes = require('./routes/problems')
const aiRoutes = require('./src/ai/ai.routes')
const authorizeRole = require('./middleware/authorizeRole')

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/ai", aiRoutes);

app.get("/", (req, res) => {
  res.json({
    message: "AlgoPilot AI Backend is running!",
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`AlgoPilot server running on port ${PORT}`);
});
