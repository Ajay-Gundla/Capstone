
import { useState } from 'react'
import axios from 'axios'
import { API_URL } from '../config/api'
import CodeEditor from '../components/CodeEditor'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import './AIPlayground.css'

const AI_API = `${API_URL}/ai`

function AIPlayground({ onBack }) {
  const [problem, setProblem] = useState(
    'Write a function to find the largest element in an array.'
  )

  const [question, setQuestion] = useState('')
  const [assistantResponse, setAssistantResponse] = useState('')
  const [isAssistantLoading, setIsAssistantLoading] = useState(false)

  const [results, setResults] = useState({})
  const [activeAction, setActiveAction] = useState('')

  const features = {
    explain: {
      endpoint: '/explain',
      body: ({ code, language }) => ({ code, language })
    },
    debug: {
      endpoint: '/debug',
      body: ({ code, language }) => ({
        code,
        language,
        errorMessage: ''
      })
    },
    hint: {
      endpoint: '/hint',
      body: ({ code, language }) => ({
        code,
        language,
        problem,
        hintLevel: 1
      })
    },
    review: {
      endpoint: '/review',
      body: ({ code, language }) => ({ code, language })
    },
    optimize: {
      endpoint: '/optimize',
      body: ({ code, language }) => ({ code, language })
    }
  }

  const featureNames = {
    explain: 'Code Explanation',
    debug: 'Debugging Results',
    hint: 'DSA Hint',
    review: 'Code Review',
    optimize: 'Code Optimization'
  }

  const getAIText = (data) => {
    if (typeof data === 'string') return data

    const possibleKeys = [
      'answer',
      'explanation',
      'result',
      'hint',
      'review',
      'optimizedCode',
      'message'
    ]

    for (const key of possibleKeys) {
      if (typeof data?.[key] === 'string') {
        return data[key]
      }
    }

    return JSON.stringify(data, null, 2)
  }

  // Handle all five AI coding features
  const handleAIAction = async (action, editorData) => {
    const { code, language } = editorData

    if (!code?.trim()) {
      setResults(previous => ({
        ...previous,
        [action]: 'Please enter some code first.'
      }))
      return
    }

    setActiveAction(action)

    setResults(previous => ({
      ...previous,
      [action]: ''
    }))

    try {
      const feature = features[action]

      const response = await axios.post(
        `${AI_API}${feature.endpoint}`,
        feature.body({ code, language })
      )

      setResults(previous => ({
        ...previous,
        [action]: getAIText(response.data)
      }))
    } catch (error) {
      console.error(`${action} failed:`, error)

      setResults(previous => ({
        ...previous,
        [action]:
          error.response?.data?.message ||
          error.message ||
          'AI request failed. Check that your backend is running.'
      }))
    } finally {
      setActiveAction('')
    }
  }

  // General AI Assistant
  const handleAskAI = async () => {
    if (!question.trim()) return

    setIsAssistantLoading(true)
    setAssistantResponse('')

    try {
      const response = await axios.post(`${AI_API}/ask`, {
        question
      })

      setAssistantResponse(getAIText(response.data))
    } catch (error) {
      console.error('AI Assistant failed:', error)

      setAssistantResponse(
        error.response?.data?.message ||
        error.message ||
        'Unable to connect to the AI Assistant.'
      )
    } finally {
      setIsAssistantLoading(false)
    }
  }

  return (
    <div className="ai-playground">

      {/* Header */}
      <div className="ai-playground-header">
        <div>
          <h1>AlgoPilot AI Playground</h1>
          <p>
            Test your AI coding assistant independently
            of the Problems module.
          </p>
        </div>

        <button
          type="button"
          onClick={onBack}
          className="ai-back-button"
        >
          Back to Dashboard
        </button>
      </div>

      {/* Problem Statement */}
      <div className="ai-problem-section">
        <label htmlFor="playground-problem">
          <strong>Problem Statement for DSA Hint</strong>
        </label>

        <textarea
          id="playground-problem"
          value={problem}
          onChange={event => setProblem(event.target.value)}
          rows={3}
          placeholder="Enter a DSA problem statement..."
        />
      </div>

      {/* Code Editor and AI Actions */}
      <CodeEditor
        key="algopilot-ai-playground"
        problemSlug="ai-playground"
        onExplain={data => handleAIAction('explain', data)}
        onDebug={data => handleAIAction('debug', data)}
        onHint={data => handleAIAction('hint', data)}
        onReview={data => handleAIAction('review', data)}
        onOptimize={data => handleAIAction('optimize', data)}
        isExplaining={activeAction === 'explain'}
        isDebugging={activeAction === 'debug'}
        isHinting={activeAction === 'hint'}
        isReviewing={activeAction === 'review'}
        isOptimizing={activeAction === 'optimize'}
      />

      {/* AI Feature Responses */}
      <div className="ai-results-section">
        <h2>AI Feature Responses</h2>

        {Object.values(results).every(value => !value) && (
          <p className="ai-empty-message">
            Choose an AI feature above to see its response here.
          </p>
        )}

        {Object.entries(results).map(([action, result]) => (
          result && (
            <div className="ai-result-card" key={action}>
              <h3>{featureNames[action]}</h3>

              <div className="ai-markdown">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {result}
                </ReactMarkdown>
              </div>
            </div>
          )
        ))}
      </div>

      {/* General AI Assistant */}
      <div className="ai-assistant-section">
        <h2>AlgoPilot AI Assistant</h2>

        <p>
          Ask questions about programming, Data Structures,
          Algorithms and problem-solving.
        </p>

        <textarea
          value={question}
          onChange={event => setQuestion(event.target.value)}
          placeholder="Ask Gemini anything about programming, DSA or algorithms..."
          rows={4}
        />

        <button
          type="button"
          onClick={handleAskAI}
          disabled={isAssistantLoading || !question.trim()}
          className="ai-ask-button"
        >
          {isAssistantLoading ? 'Thinking...' : 'Ask AI'}
        </button>

        {assistantResponse && (
          <div className="ai-assistant-response">
            <h3>AI Response</h3>

            <div className="ai-markdown">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {assistantResponse}
              </ReactMarkdown>
            </div>
          </div>
        )}
      </div>

    </div>
  )
}

export default AIPlayground
