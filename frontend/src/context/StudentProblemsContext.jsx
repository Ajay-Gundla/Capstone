
import { createContext, useContext, useEffect, useState } from 'react'
import axios from 'axios'

const StudentProblemsContext = createContext(null)

// Reuse the same request during React StrictMode's development remount.
let cachedToken = null
let cachedProblems = null
let cachedProblemsPromise = null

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
      problem.inputFormat ||
      problem.input_format ||
      '',
    outputFormat:
      problem.outputFormat ||
      problem.output_format ||
      '',
    exampleInput:
      problem.exampleInput ||
      firstExample.input ||
      '',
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

  const request = axios.get(
    'http://localhost:5001/api/problems',
    {
      headers: {
        Authorization: `Bearer ${token}`
      }
    }
  )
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

export function StudentProblemsProvider({ children, enabled = true }) {
  const [problems, setProblems] = useState(
    () => cachedProblems || []
  )
  const [loading, setLoading] = useState(enabled && !cachedProblems)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!enabled) {
      setLoading(false)
      return
    }

    const token = localStorage.getItem('token')

    if (!token) {
      setProblems([])
      setError('Please log in to load problems.')
      setLoading(false)
      return
    }

    let active = true

    setLoading(!cachedProblems)
    setError('')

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

    return () => {
      active = false
    }
  }, [enabled])

  return (
    <StudentProblemsContext.Provider
      value={{ problems, loading, error }}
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
