
const express = require("express");
const router = express.Router();

const {
  askAI,
  explainStudentCode,
  debugStudentCode,
  generateDSAHint,
  reviewStudentCode,
  optimizeStudentCode,
} = require("./ai.controller");

// General AI Assistant
router.post("/ask", askAI);

// Explain Code
router.post("/explain", explainStudentCode);

// Debug Code
router.post("/debug", debugStudentCode);

// DSA Hints
router.post("/hint", generateDSAHint);

// Code Review
router.post("/review", reviewStudentCode);

// Code Optimization
router.post("/optimize", optimizeStudentCode);

module.exports = router;
