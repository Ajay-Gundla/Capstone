
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState
} from 'react'
import axios from 'axios'

const StudentProblemsContext = createContext(null)

let cachedToken = null
let cachedProblems = null
let cachedProblemsPromise = null

const API_URL = 'http://localhost:5001/api'

const formatProblem = (problem) => {
  const examples = Array.isArray(problem.examples)
    ? problem.examples
    : []

  const firstExample = examples[0] || {}

  return {
    ...problem,
    tags: Array.isArray(problem.tags) ? problem.tags : [],
    examples,
    inputFormat:
      problem.inputFormat || problem.input_format || '',
    outputFormat:
      problem.outputFormat || problem.output_format || '',
    exampleInput:
      problem.exampleInput || firstExample.input || '',
    exampleOutput:
      problem.exampleOutput ||
      firstExample.expected_output ||
      firstExample.expectedOutput ||
      ''
  }
}

const fetchStudentProblems = (token) => {
  if (cachedToken !== token) {
    cachedToken = token
    cachedProblems = null
    cachedProblemsPromise = null
  }

  if (cachedProblems) {
    return Promise.resolve(cachedProblems)
  }

  if (cachedProblemsPromise) {
    return cachedProblemsPromise
  }

  const request = axios.get(`${API_URL}/problems`, {
    headers: {
      Authorization: `Bearer ${token}`
    }
  })
    .then((response) => {
      const receivedProblems = Array.isArray(response.data)
        ? response.data
        : response.data?.problems || []

      const publishedProblems = receivedProblems
        .map(formatProblem)
        .filter(
          (problem) =>
            String(problem.status || '').toLowerCase() !== 'draft'
        )

      cachedProblems = publishedProblems
      return publishedProblems
    })
    .catch((error) => {
      cachedProblemsPromise = null
      throw error
    })

  cachedProblemsPromise = request
  return request
}

const fetchStudentProgress = async (token) => {
  const response = await axios.get(
    `${API_URL}/submissions/progress`,
    {
      headers: {
        Authorization: `Bearer ${token}`
      }
    }
  )

  return {
    submissions: response.data.submissions || [],
    solvedProblemIds: response.data.solvedProblemIds || []
  }
}

export function StudentProblemsProvider({
  children,
  enabled = true
}) {
  const [problems, setProblems] = useState(
    () => cachedProblems || []
  )
  const [progress, setProgress] = useState({
    submissions: [],
    solvedProblemIds: []
  })
  const [loading, setLoading] = useState(
    enabled && !cachedProblems
  )
  const [progressLoading, setProgressLoading] = useState(enabled)
  const [error, setError] = useState('')
  const [progressError, setProgressError] = useState('')

  const refreshProgress = useCallback(async () => {
    const token = localStorage.getItem('token')

    if (!token) {
      setProgressError('Please log in to load progress.')
      return
    }

    try {
      setProgressLoading(true)
      setProgressError('')

      const receivedProgress = await fetchStudentProgress(token)
      setProgress(receivedProgress)
    } catch (err) {
      console.error('Failed to fetch student progress:', err)
      setProgressError('Failed to load student progress.')
    } finally {
      setProgressLoading(false)
    }
  }, [])

    const refreshProblems = useCallback(async () => {
    const token = localStorage.getItem('token')

    if (!token) {
      setError('Please log in to load problems.')
      return
    }

    try {
      setLoading(true)
      setError('')

      // Invalidate the old cached problem list.
      cachedToken = token
      cachedProblems = null
      cachedProblemsPromise = null

      const receivedProblems = await fetchStudentProblems(token)
      setProblems(receivedProblems)

      return receivedProblems
    } catch (err) {
      console.error('Failed to refresh student problems:', err)
      setError('Failed to refresh problems.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!enabled) {
      setLoading(false)
      setProgressLoading(false)
      return
    }

    const token = localStorage.getItem('token')

    if (!token) {
      setProblems([])
      setProgress({
        submissions: [],
        solvedProblemIds: []
      })
      setError('Please log in to load problems.')
      setLoading(false)
      setProgressLoading(false)
      return
    }

    let active = true

    setLoading(!cachedProblems)
    setProgressLoading(true)
    setError('')
    setProgressError('')

    fetchStudentProblems(token)
      .then((receivedProblems) => {
        if (active) {
          setProblems(receivedProblems)
        }
      })
      .catch((err) => {
        console.error('Failed to fetch student problems:', err)

        if (active) {
          setError('Failed to load problems. Please try again.')
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false)
        }
      })

    fetchStudentProgress(token)
      .then((receivedProgress) => {
        if (active) {
          setProgress(receivedProgress)
        }
      })
      .catch((err) => {
        console.error('Failed to fetch student progress:', err)

        if (active) {
          setProgressError('Failed to load student progress.')
        }
      })
      .finally(() => {
        if (active) {
          setProgressLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [enabled])

    useEffect(() => {
    if (!enabled) return

    const handleFocus = () => {
      refreshProblems()
    }

    window.addEventListener('focus', handleFocus)

    return () => {
      window.removeEventListener('focus', handleFocus)
    }
  }, [enabled, refreshProblems])

  return (
    <StudentProblemsContext.Provider
            value={{
        problems,
        loading,
        error,
        progress,
        progressLoading,
        progressError,
        refreshProgress,
        refreshProblems
      }}
    >
      {children}
    </StudentProblemsContext.Provider>
  )
}

export function useStudentProblems() {
  const context = useContext(StudentProblemsContext)

  if (!context) {
    throw new Error(
      'useStudentProblems must be used inside StudentProblemsProvider'
    )
  }

  return context
}
