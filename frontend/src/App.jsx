
import { useState } from 'react'


import { StudentProblemsProvider } from './context/StudentProblemsContext'

import Navbar from './components/Navbar'
import StudentWorkspace from './pages/StudentWorkspace'
import Login from './pages/Login'
import Register from './pages/register'
import ProblemList from './components/ProblemList'
import LearningPath from './components/LearningPath'
import TeacherDashboard from './pages/TeacherDashboard'
import AdminDashboard from './pages/AdminDashboard'
import UserManagement from './pages/UserManagement'
import TeacherProblems from './pages/TeacherProblems'
import SubmissionHistory from './pages/SubmissionHistory'
import StudentProgress from './pages/StudentProgress'
import AIPlayground from './pages/AIPlayground'

function App() {
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('user')

    try {
      return savedUser ? JSON.parse(savedUser) : null
    } catch {
      return null
    }
  })

  const [showRegister, setShowRegister] = useState(false)
  const [activePage, setActivePage] = useState('Dashboard')
  const [selectedProblem, setSelectedProblem] = useState(null)

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')

    setUser(null)
    setShowRegister(false)
    setActivePage('Dashboard')
    setSelectedProblem(null)
  }

  if (!user) {
    return showRegister ? (
      <Register
        onLogin={setUser}
        onShowLogin={() => setShowRegister(false)}
      />
    ) : (
      <Login
        onLogin={setUser}
        onShowRegister={() => setShowRegister(true)}
      />
    )
  }

  return (
    <StudentProblemsProvider enabled={user.role === 'student'}>
    <>
      <Navbar
        activePage={activePage}
        setActivePage={setActivePage}
        handleLogout={handleLogout}
        user={user}
      />

      {/* AI Playground shortcut for students */}
      {user.role === 'student' && (
        <div
          style={{
            padding: '12px 20px',
            display: 'flex',
            justifyContent: 'flex-end'
          }}
        >
          <button
            type="button"
            onClick={() => setActivePage('AI Playground')}
            style={{
              padding: '10px 18px',
              background: '#2563eb',
              color: 'white',
              border: 'none',
              borderRadius: '7px',
              cursor: 'pointer',
              fontWeight: '600'
            }}
          >
            Open AI Playground
          </button>
        </div>
      )}

      {/* AI Playground */}
      {activePage === 'AI Playground' && user.role === 'student' && (
        <AIPlayground
          onBack={() => setActivePage('Dashboard')}
        />
      )}

      {/* Dashboard */}
      {activePage === 'Dashboard' && (
        user.role === 'admin' ? (
          <AdminDashboard
            user={user}
            setActivePage={setActivePage}
          />
        ) : user.role === 'teacher' ? (
          <TeacherDashboard user={user} />
        ) : (
          <StudentProgress
            onViewAllSubmissions={() => setActivePage('Submissions')}
          />
        )
      )}

      {/* Admin: Manage Users */}
      {activePage === 'Manage Users' && user.role === 'admin' && (
        <UserManagement />
      )}

      {/* Teacher/Admin: Manage Problems */}
      {activePage === 'Manage Problems' &&
        (user.role === 'teacher' || user.role === 'admin') && (
          <TeacherProblems />
        )}

      {/* Student: Problems */}
      {activePage === 'Problems' && user.role === 'student' && (
        <ProblemList
          onSelectProblem={(slug) => {
            setSelectedProblem(slug)
            setActivePage('Workspace')
          }}
        />
      )}

      {/* Student: Learning Path */}
      {activePage === 'Learning Path' && user.role === 'student' && (
        <LearningPath />
      )}

      {/* Student: Coding Workspace */}
      {activePage === 'Workspace' && user.role === 'student' && (
        selectedProblem ? (
          <StudentWorkspace problemSlug={selectedProblem} />
        ) : (
          <div style={{
            textAlign: 'center',
            padding: '80px 20px'
          }}>
            <h2>No Problem Selected</h2>
            <p>Select a coding problem before opening the workspace.</p>

            <button
              type="button"
              onClick={() => setActivePage('Problems')}
              style={{
                padding: '12px 20px',
                background: '#171717',
                color: 'white',
                border: 'none',
                borderRadius: '7px',
                cursor: 'pointer',
                marginTop: '15px'
              }}
            >
              Browse Problems
            </button>
          </div>
        )
      )}

      {/* Student: Progress */}
      {activePage === 'Progress' && user.role === 'student' && (
        <StudentProgress
          onViewAllSubmissions={() => setActivePage('Submissions')}
        />
      )}

      {/* Student: Submission History */}
      {activePage === 'Submissions' && user.role === 'student' && (
        <SubmissionHistory />
      )}
    </>
    </StudentProblemsProvider>
  )
}

export default App
