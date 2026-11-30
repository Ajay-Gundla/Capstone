
import { useEffect, useState } from 'react'
import axios from 'axios'
import ProblemDescription from '../components/ProblemDescription'
import CodeEditor from '../components/CodeEditor'
import OutputPanel from '../components/OutputPanel'
import './StudentWorkspace.css'
import { useStudentProblems } from '../context/StudentProblemsContext'

const API_URL = 'http://localhost:5001/api/submissions'

function StudentWorkspace({ problemSlug }) {
   const { refreshProgress } = useStudentProblems()
  const storageKey = `algopilot_attempts_${problemSlug}`

  const [executionResult, setExecutionResult] = useState(null)
  const [customInput, setCustomInput] = useState('')
  const [problemData, setProblemData] = useState(null)
  const [isRunning, setIsRunning] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [attempts, setAttempts] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(storageKey) || '[]')
    } catch {
      return []
    }
  })

  useEffect(() => {
    try {
      setAttempts(JSON.parse(localStorage.getItem(storageKey) || '[]'))
    } catch {
      setAttempts([])
    }
  }, [storageKey])

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(attempts))
  }, [storageKey, attempts])

  const getAuthConfig = () => {
    const token = localStorage.getItem('token')

    if (!token) {
      throw new Error('Please log in again to execute code.')
    }

    return {
      headers: {
        Authorization: `Bearer ${token}`
      }
    }
  }

  const getErrorMessage = (error) =>
    error.response?.data?.message ||
    error.message ||
    'Something went wrong. Please try again.'

  // Execute code using custom input without saving a submission.
  const handleRun = async ({ code, language }) => {
    setIsRunning(true)
    setExecutionResult({
      status: 'running',
      title: 'Executing code...',
      message: 'Your code is being sent to Judge0.'
    })

    try {
      const response = await axios.post(
        `${API_URL}/run`,
        {
          sourceCode: code,
          language,
          stdin: customInput
        },
        getAuthConfig()
      )

      const data = response.data
      const status = data.status?.description || 'Execution Error'

      setExecutionResult({
        status,
        title: status,
        output: data.stdout || '',
        error: data.stderr || data.compile_output || '',
        message: data.message || '',
        executionTime: data.execution_time,
        memory: data.memory_used
      })
    } catch (error) {
      setExecutionResult({
        status: 'error',
        title: 'Execution Failed',
        message: getErrorMessage(error)
      })
    } finally {
      setIsRunning(false)
    }
  }

  // Submit code and evaluate it against stored test cases.
  const handleSubmit = async ({ code, language }) => {
    if (!problemData?.id) {
      setExecutionResult({
        status: 'error',
        title: 'Problem information unavailable',
        message: 'The problem ID could not be found. Reload the problem and try again.'
      })
      return
    }

    setIsSubmitting(true)
    setExecutionResult({
      status: 'running',
      title: 'Evaluating submission...',
      message: 'Your solution is being checked against the test cases.'
    })

    try {
      const response = await axios.post(
        `${API_URL}/submit`,
        {
          problemId: problemData.id,
          sourceCode: code,
          language
        },
        getAuthConfig()
      )

      const data = response.data

      const results = (data.results || []).map((item, index) => ({
        ...item,
        status: item.status,
        expectedOutput: item.hidden
          ? 'Hidden test case'
          : testCases[index]?.expectedOutput || '-'
      }))

      setExecutionResult({
        status: data.verdict,
        title: data.verdict,
        message: `${data.passedTestCases} of ${data.totalTestCases} test cases passed.`,
        results,
        executionTime: data.executionTime,
        memory: data.memoryUsed
      })

      const newAttempt = {
        id: data.submission?.id || Date.now(),
        problem: problemData.title || problemSlug,
        language,
        date: new Date().toLocaleString(),
        verdict: data.verdict,
        note: `${data.passedTestCases}/${data.totalTestCases} test cases passed`
      }

      setAttempts((previous) => [
        newAttempt,
        ...previous
      ])
      await refreshProgress()
    } catch (error) {
      setExecutionResult({
        status: 'error',
        title: 'Submission Failed',
        message: getErrorMessage(error)
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const testCases = (problemData?.examples || []).map((example) => ({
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
          isRunning={isRunning}
          isSubmitting={isSubmitting}
        />

        <OutputPanel
          result={executionResult}
          customInput={customInput}
          onCustomInputChange={setCustomInput}
          testCases={testCases}
        />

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
              {attempts.map((attempt) => (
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
