
import axios from 'axios'
import { useEffect, useState } from 'react'
import ProblemDescription from '../components/ProblemDescription'
import CodeEditor from '../components/CodeEditor'
import OutputPanel from '../components/OutputPanel'
import './StudentWorkspace.css'

const AI_API = 'http://localhost:5001/api/ai'

function StudentWorkspace({ problemSlug }) {
  const storageKey = `algopilot_attempts_${problemSlug}`

  const [executionResult, setExecutionResult] = useState(null)
  const [customInput, setCustomInput] = useState('')
  const [problemData, setProblemData] = useState(null)
  const [isRunning, setIsRunning] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // General AI Assistant
  const [aiQuestion, setAiQuestion] = useState('')
  const [aiResponse, setAiResponse] = useState('')
  const [isAiLoading, setIsAiLoading] = useState(false)

  // AI feature results
  const [aiResults, setAiResults] = useState({})
  const [activeAIAction, setActiveAIAction] = useState('')

  const [attempts, setAttempts] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey)
      return saved ? JSON.parse(saved) : []
    } catch {
      return []
    }
  })

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey)
      setAttempts(saved ? JSON.parse(saved) : [])
    } catch {
      setAttempts([])
    }
  }, [storageKey])

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(attempts))
  }, [storageKey, attempts])

  // Run code placeholder
  const handleRun = ({ code, language }) => {
    setIsRunning(true)

    setExecutionResult({
      status: 'unavailable',
      title: 'Execution service not connected',
      message: `Your ${language} code and custom input have been captured, but execution is unavailable until the backend execution API is connected.`
    })

    setIsRunning(false)
  }

  // Submit placeholder
  const handleSubmit = ({ code, language }) => {
    setIsSubmitting(true)

    const newAttempt = {
      id: Date.now(),
      problem: problemData?.title || problemSlug,
      language,
      date: new Date().toLocaleString(),
      verdict: 'Not Submitted',
      note: 'Submission service is not connected.'
    }

    setAttempts(previous => [newAttempt, ...previous])

    setExecutionResult({
      status: 'unavailable',
      title: 'Submission service not connected',
      message: `Your ${language} solution has not been submitted. The backend submission API is not available yet.`
    })

    setIsSubmitting(false)
  }

  // General AI Assistant
  const handleAskAI = async () => {
    if (!aiQuestion.trim()) return

    setIsAiLoading(true)
    setAiResponse('')

    try {
      const response = await axios.post(`${AI_API}/ask`, {
        question: aiQuestion
      })

      setAiResponse(
        response.data.answer ||
        response.data.response ||
        response.data.message ||
        'No response received from AI.'
      )
    } catch (error) {
      console.error('AI Assistant error:', error)
      setAiResponse(
        error.response?.data?.message ||
        'Unable to connect to AI Assistant. Please try again.'
      )
    } finally {
      setIsAiLoading(false)
    }
  }

  // Shared handler for code-related AI features
  const handleAIAction = async (action, { code, language }) => {
    if (!code?.trim()) {
      setAiResults(previous => ({
        ...previous,
        [action]: 'Please write some code in the editor first.'
      }))
      return
    }

    setActiveAIAction(action)
    setAiResults(previous => ({
      ...previous,
      [action]: ''
    }))

    const problemDescription =
      problemData?.description ||
      problemData?.problem_statement ||
      problemData?.title ||
      problemSlug ||
      'No problem description provided.'

    const requests = {
      explain: {
        endpoint: '/explain',
        body: { code, language },
        responseKey: 'explanation'
      },
      debug: {
        endpoint: '/debug',
        body: { code, language, errorMessage: '' },
        responseKey: 'result'
      },
      hint: {
        endpoint: '/hint',
        body: {
          problem: problemDescription,
          code,
          language,
          hintLevel: 1
        },
        responseKey: 'hint'
      },
      review: {
        endpoint: '/review',
        body: { code, language },
        responseKey: 'review'
      },
      optimize: {
        endpoint: '/optimize',
        body: { code, language },
        responseKey: 'optimizedCode'
      }
    }

    const request = requests[action]

    if (!request) {
      setActiveAIAction('')
      return
    }

    try {
      const response = await axios.post(
        `${AI_API}${request.endpoint}`,
        request.body
      )

      const result =
        response.data[request.responseKey] ||
        response.data.answer ||
        response.data.message ||
        'No response received from AI.'

      setAiResults(previous => ({
        ...previous,
        [action]: result
      }))
    } catch (error) {
      console.error(`${action} AI error:`, error)

      setAiResults(previous => ({
        ...previous,
        [action]:
          error.response?.data?.message ||
          `Unable to complete ${action}. Please try again.`
      }))
    } finally {
      setActiveAIAction('')
    }
  }

  const handleExplainCode = (data) =>
    handleAIAction('explain', data)

  const handleDebugCode = (data) =>
    handleAIAction('debug', data)

  const handleDSAHint = (data) =>
    handleAIAction('hint', data)

  const handleCodeReview = (data) =>
    handleAIAction('review', data)

  const handleOptimizeCode = (data) =>
    handleAIAction('optimize', data)

  const aiFeatureNames = {
    explain: 'Code Explanation',
    debug: 'Debugging Results',
    hint: 'DSA Hint',
    review: 'Code Review',
    optimize: 'Code Optimization'
  }

  const testCases = (problemData?.examples || []).map(example => ({
    input: example.input,
    expectedOutput: example.expected_output
  }))

  return (
    <div className="workspace">
      <div className="workspace-left">
        <ProblemDescription
          problemSlug={problemSlug}
          onProblemLoaded={setProblemData}
        />
      </div>

      <div className="workspace-right">
        <CodeEditor
          key={problemSlug}
          problemSlug={problemSlug}
          onRun={handleRun}
          onSubmit={handleSubmit}
          onExplain={handleExplainCode}
          onDebug={handleDebugCode}
          onHint={handleDSAHint}
          onReview={handleCodeReview}
          onOptimize={handleOptimizeCode}
          isRunning={isRunning}
          isSubmitting={isSubmitting}
          isExplaining={activeAIAction === 'explain'}
          isDebugging={activeAIAction === 'debug'}
          isHinting={activeAIAction === 'hint'}
          isReviewing={activeAIAction === 'review'}
          isOptimizing={activeAIAction === 'optimize'}
        />

        <OutputPanel
          result={executionResult}
          customInput={customInput}
          onCustomInputChange={setCustomInput}
          testCases={testCases}
        />

        {/* AI Feature Results */}
        {Object.entries(aiResults).map(([action, result]) => (
          result && (
            <div className="ai-assistant" key={action}>
              <h3>{aiFeatureNames[action]}</h3>
              <div className="ai-response">
                <pre style={{ whiteSpace: 'pre-wrap' }}>
                  {result}
                </pre>
              </div>
            </div>
          )
        ))}

        {/* General AI Assistant */}
        <div className="ai-assistant">
          <h3>AI Assistant</h3>

          <textarea
            value={aiQuestion}
            onChange={event => setAiQuestion(event.target.value)}
            placeholder="Ask Gemini for help with this problem..."
            rows="3"
          />

          <button
            onClick={handleAskAI}
            disabled={isAiLoading || !aiQuestion.trim()}
          >
            {isAiLoading ? 'Thinking...' : 'Ask AI'}
          </button>

          {aiResponse && (
            <div className="ai-response">
              <strong>AI Response:</strong>
              <pre style={{ whiteSpace: 'pre-wrap' }}>
                {aiResponse}
              </pre>
            </div>
          )}
        </div>

        {/* Recent Attempts */}
        <div className="recent-attempts">
          <div className="recent-attempts-header">
            <h3>Recent Attempts</h3>
            <span>{attempts.length} attempts</span>
          </div>

          {attempts.length === 0 ? (
            <p className="no-attempts">
              No attempts yet. Click Submit to record an attempt here.
            </p>
          ) : (
            <div className="attempt-list">
              {attempts.map(attempt => (
                <div className="attempt-item" key={attempt.id}>
                  <div className="attempt-details">
                    <strong>{attempt.problem}</strong>
                    <span>
                      {attempt.language} · {attempt.date}
                    </span>
                    <small>{attempt.note}</small>
                  </div>

                  <span className="attempt-verdict">
                    {attempt.verdict}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default StudentWorkspace
