
import { useState } from 'react'
import { useStudentProblems } from '../context/StudentProblemsContext'
import './SubmissionHistory.css'

function SubmissionHistory() {
  const [filter, setFilter] = useState('All')

  const {
    progress,
    progressLoading,
    progressError
  } = useStudentProblems()

  const submissions = progress.submissions || []

  const attemptCounts = {}

  // Calculate the attempt number for each problem.
  const filteredSubmissions = submissions
    .map((submission) => {
      const attemptNumber =
        (attemptCounts[submission.problem_id] || 0) + 1

      attemptCounts[submission.problem_id] = attemptNumber

      return {
        ...submission,
        attempts: attemptNumber
      }
    })
    .filter((submission) =>
      filter === 'All' || submission.verdict === filter
    )

  const acceptedCount = submissions.filter(
    (submission) => submission.verdict === 'Accepted'
  ).length

  if (progressLoading) {
    return (
      <div className="submission-history">
        <p>Loading submission history...</p>
      </div>
    )
  }

  if (progressError) {
    return (
      <div className="submission-history">
        <p>{progressError}</p>
      </div>
    )
  }

  return (
    <div className="submission-history">
      <header className="submission-header">
        <div>
          <p className="submission-label">STUDENT PORTAL</p>
          <h1>Submission History</h1>
          <p>Track your coding attempts and results.</p>
        </div>
      </header>

      <div className="submission-stats">
        <div className="submission-stat-card">
          <span>Total Submissions</span>
          <h2>{submissions.length}</h2>
        </div>

        <div className="submission-stat-card">
          <span>Accepted</span>
          <h2>{acceptedCount}</h2>
        </div>

        <div className="submission-stat-card">
          <span>Other Results</span>
          <h2>{submissions.length - acceptedCount}</h2>
        </div>
      </div>

      <section className="submission-table-section">
        <div className="submission-table-header">
          <h2>Recent Submissions</h2>

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="All">All Results</option>
            <option value="Accepted">Accepted</option>
            <option value="Wrong Answer">Wrong Answer</option>
            <option value="Runtime Error">Runtime Error</option>
          </select>
        </div>

        <div className="submission-table-wrapper">
          <table className="submission-table">
            <thead>
              <tr>
                <th>Problem</th>
                <th>Language</th>
                <th>Submitted At</th>
                <th>Verdict</th>
                <th>Attempts</th>
              </tr>
            </thead>

            <tbody>
              {filteredSubmissions.map((submission) => (
                <tr key={submission.id}>
                  <td>{submission.problem}</td>
                  <td>{submission.language}</td>
                  <td>
                    {new Date(submission.date).toLocaleString('en-IN')}
                  </td>
                  <td>
                    <span
                      className={`verdict ${submission.verdict
                        .toLowerCase()
                        .replace(' ', '-')}`}
                    >
                      {submission.verdict}
                    </span>
                  </td>
                  <td>{submission.attempts}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredSubmissions.length === 0 && (
            <p className="no-submissions">No submissions found.</p>
          )}
        </div>
      </section>
    </div>
  )
}

export default SubmissionHistory
