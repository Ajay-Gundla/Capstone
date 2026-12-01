
const JUDGE0_URL = 'https://api.onlinecompilers.com'

const LANGUAGE_IDS = {
  python: 71,
  javascript: 63,
  cpp: 54,
  java: 62
}

async function executeCode({ sourceCode, language, stdin = '' }) {
  const languageId = LANGUAGE_IDS[language]

  if (!languageId) {
    throw new Error(`Unsupported language: ${language}`)
  }

  if (typeof sourceCode !== 'string' || !sourceCode.trim()) {
    throw new Error('Source code is required')
  }

  const response = await fetch(
    `${JUDGE0_URL}/submissions?base64_encoded=false&wait=true`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        source_code: sourceCode,
        language_id: languageId,
        stdin
      }),
      signal: AbortSignal.timeout(15000)
    }
  )

  if (!response.ok) {
    const errorBody = await response.text()
    throw new Error(`Judge0 request failed: ${response.status} - ${errorBody}`)
  }

  return response.json()
}

module.exports = {
  executeCode,
  LANGUAGE_IDS
}
