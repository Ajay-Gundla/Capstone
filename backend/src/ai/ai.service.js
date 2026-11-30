
const { GoogleGenAI } = require("@google/genai");
const { aiAssistantPrompt } = require("./prompts");

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});
console.log(
  "Gemini model loaded:",
  JSON.stringify(process.env.GEMINI_MODEL)
);

// Common Gemini response handler with retry support

async function generateAIResponse(prompt) {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL?.trim();

  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is missing.");
  }

  if (!model) {
    throw new Error("GEMINI_MODEL is missing.");
  }

const url =
  `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

console.log("Sending request to model:", model);

const maxAttempts = 3;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      console.log(`Gemini request attempt ${attempt}/${maxAttempts}`);

      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: prompt }],
            },
          ],
        }),
        signal: AbortSignal.timeout(45000),
      });

      const data = await response.json();

      if (!response.ok) {
        const message =
          data.error?.message || "Gemini API request failed.";

        const error = new Error(message);
        error.status = response.status;
        throw error;
      }

      const answer =
        data.candidates?.[0]?.content?.parts
          ?.map(part => part.text || "")
          .join("");

      if (!answer) {
        throw new Error("Gemini returned an empty response.");
      }

      console.log("Gemini response received successfully.");

      return answer;

    } catch (error) {
      console.error("Gemini request failed:", error.message);

      const isQuotaExceeded =
  error.message?.toLowerCase().includes("quota") ||
  error.message?.toLowerCase().includes("daily limit");

  const retryable =
    !isQuotaExceeded &&
    (!error.status ||
      error.status === 429 ||
      error.status >= 500);

      if (!retryable || attempt === maxAttempts) {
        throw error;
      }

      const delay = attempt * 3000;

      console.log(`Retrying in ${delay / 1000} seconds...`);

      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }

  throw new Error("Gemini failed after multiple attempts.");
}


// 1. General AI Assistant
async function askGemini(question) {
  return generateAIResponse(
    `${aiAssistantPrompt}\n\nStudent question: ${question}`
  );
}

// 2. Explain Code
async function explainCode(code, language) {
  const prompt = `
You are an expert programming tutor.

Explain this ${language} code in beginner-friendly language.

Include:
1. Overall purpose.
2. Line-by-line explanation.
3. Important programming concepts.
4. Time complexity.
5. Space complexity.

Code:
${code}
`;

  return generateAIResponse(prompt);
}

// 3. Debug Code
async function debugCode(code, language, errorMessage = "") {
  const prompt = `
You are an expert programming debugger.

Analyze the following ${language} code.

Identify:
1. The errors or bugs.
2. Why they occur.
3. The corrected code.
4. Explanation of the corrections.
5. Suggestions to prevent similar errors.

Error message:
${errorMessage || "No error message provided."}

Code:
${code}

If the code has no obvious errors, explain that clearly.
`;

  return generateAIResponse(prompt);
}

// 4. DSA Hints
async function getDSAHint(
  problem,
  code = "",
  language = "Python",
  hintLevel = 1
) {
  const prompt = `
You are a Data Structures and Algorithms tutor.

Help a student solve the following problem without immediately
giving away the complete solution.

Problem:
${problem}

Student's current code:
${code || "No code provided."}

Programming language: ${language}
Hint level: ${hintLevel}

Instructions:
- Level 1: Give a small conceptual hint.
- Level 2: Suggest an approach or data structure.
- Level 3: Explain the algorithm step by step.
- Do not reveal the complete solution unless explicitly requested.
- Keep the explanation beginner-friendly.
`;

  return generateAIResponse(prompt);
}

// 5. Code Review
async function reviewCode(code, language) {
  const prompt = `
You are a professional software engineer performing a code review.

Review this ${language} code.

Evaluate:
1. Code correctness.
2. Readability and naming.
3. Code structure and maintainability.
4. Potential bugs and edge cases.
5. Security concerns, if applicable.
6. Best practices.

Give actionable suggestions and explain why they matter.

Code:
${code}
`;

  return generateAIResponse(prompt);
}

// 6. Code Optimization
async function optimizeCode(code, language) {
  const prompt = `
You are an expert software optimization engineer.

Analyze this ${language} code.

Provide:
1. Current time and space complexity, where determinable.
2. Performance bottlenecks.
3. An optimized version of the code.
4. Explanation of the improvements.
5. New time and space complexity, where determinable.

Preserve the original functionality.
Do not claim an improvement unless it is justified.

Code:
${code}
`;

  return generateAIResponse(prompt);
}

module.exports = {
  askGemini,
  explainCode,
  debugCode,
  getDSAHint,
  reviewCode,
  optimizeCode,
};
