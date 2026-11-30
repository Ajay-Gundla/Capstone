
const {
  askGemini,
  explainCode,
  debugCode,
  getDSAHint,
  reviewCode,
  optimizeCode,
} = require("./ai.service");

// Common input validation
function validateCode(code) {
  if (!code || typeof code !== "string" || !code.trim()) {
    return "Please provide code.";
  }

  if (code.length > 10000) {
    return "Code must not exceed 10000 characters.";
  }

  return null;
}

// 1. General AI Assistant
async function askAI(req, res) {
  try {
    const { question } = req.body;

    if (!question || typeof question !== "string" || !question.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid question.",
      });
    }

    if (question.length > 2000) {
      return res.status(400).json({
        success: false,
        message: "Question must not exceed 2000 characters.",
      });
    }

    const answer = await askGemini(question.trim());

    return res.status(200).json({ success: true, answer });
  } catch (error) {
    console.error("AI Assistant Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to generate an AI response.",
    });
  }
}

// 2. Explain Code
async function explainStudentCode(req, res) {
  try {
    const { code, language = "JavaScript" } = req.body;
    const validationError = validateCode(code);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const explanation = await explainCode(code.trim(), language);

    return res.status(200).json({ success: true, explanation });
  } catch (error) {
    console.error("Explain Code Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to explain the code.",
    });
  }
}

// 3. Debug Code
async function debugStudentCode(req, res) {
  try {
    const { code, language = "JavaScript", errorMessage = "" } = req.body;
    const validationError = validateCode(code);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const result = await debugCode(code.trim(), language, errorMessage);

    return res.status(200).json({ success: true, result });
  } catch (error) {
    console.error("Debug Code Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to debug the code.",
    });
  }
}

// 4. DSA Hints
async function generateDSAHint(req, res) {
  try {
    const { problem, code = "", language = "Python", hintLevel = 1 } = req.body;

    if (!problem || typeof problem !== "string" || !problem.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please provide a DSA problem.",
      });
    }

    if (problem.length > 5000 || code.length > 10000) {
      return res.status(400).json({
        success: false,
        message: "Input exceeds the allowed length.",
      });
    }

    if (![1, 2, 3].includes(Number(hintLevel))) {
      return res.status(400).json({
        success: false,
        message: "Hint level must be 1, 2, or 3.",
      });
    }

    const hint = await getDSAHint(
      problem.trim(),
      code,
      language,
      Number(hintLevel)
    );

    return res.status(200).json({ success: true, hint });
  } catch (error) {
    console.error("DSA Hint Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to generate a hint.",
    });
  }
}

// 5. Code Review
async function reviewStudentCode(req, res) {
  try {
    const { code, language = "JavaScript" } = req.body;
    const validationError = validateCode(code);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const review = await reviewCode(code.trim(), language);

    return res.status(200).json({ success: true, review });
  } catch (error) {
    console.error("Code Review Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to review the code.",
    });
  }
}

// 6. Code Optimization
async function optimizeStudentCode(req, res) {
  try {
    const { code, language = "JavaScript" } = req.body;
    const validationError = validateCode(code);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const optimizedCode = await optimizeCode(code.trim(), language);

    return res.status(200).json({
      success: true,
      optimizedCode,
    });
  } catch (error) {
    console.error("Code Optimization Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to optimize the code.",
    });
  }
}

module.exports = {
  askAI,
  explainStudentCode,
  debugStudentCode,
  generateDSAHint,
  reviewStudentCode,
  optimizeStudentCode,
};
