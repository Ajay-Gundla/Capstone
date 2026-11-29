
import { useEffect, useState } from 'react'
import Editor from '@monaco-editor/react'
import './CodeEditor.css'

const starterCodes = {
  python: `def solution():
    pass


if __name__ == "__main__":
    solution()`,

  javascript: `function solution() {

}

solution();`,

  cpp: `#include <bits/stdc++.h>
using namespace std;

int main() {

    return 0;
}`,

  java: `import java.util.*;

public class Main {
    public static void main(String[] args) {

    }
}`
}

const languages = [
  { value: 'python', label: 'Python' },
  { value: 'javascript', label: 'JavaScript' },
  { value: 'cpp', label: 'C++' },
  { value: 'java', label: 'Java' }
]

function CodeEditor({
  problemSlug,
  onRun,
  onSubmit,
  isRunning = false,
  isSubmitting = false,

  // AI feature callbacks
  onExplain,
  onDebug,
  onHint,
  onReview,
  onOptimize,

  // AI loading states
  isExplaining = false,
  isDebugging = false,
  isHinting = false,
  isReviewing = false,
  isOptimizing = false
}) {
  const storageKey = `algopilot_code_${problemSlug || 'default'}`

  const [language, setLanguage] = useState('python')
  const [drafts, setDrafts] = useState(starterCodes)

  const [lastSaved, setLastSaved] = useState('')
  const [isSaved, setIsSaved] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [fontSize, setFontSize] = useState(14)
  const [isLoaded, setIsLoaded] = useState(false)

  const code = drafts[language] ?? starterCodes[language]

  const isAnyAILoading =
    isExplaining ||
    isDebugging ||
    isHinting ||
    isReviewing ||
    isOptimizing

  // Load saved drafts
  useEffect(() => {
    setIsLoaded(false)

    try {
      const saved = JSON.parse(
        localStorage.getItem(storageKey) || 'null'
      )

      if (saved) {
        const savedDrafts = {
          ...starterCodes,
          ...(saved.drafts || {})
        }

        if (saved.code && saved.language) {
          savedDrafts[saved.language] = saved.code
        }

        setDrafts(savedDrafts)
        setLanguage(saved.language || 'python')
        setLastSaved(saved.savedAt || '')
        setIsSaved(Boolean(saved.savedAt))
      } else {
        setDrafts(starterCodes)
        setLanguage('python')
        setLastSaved('')
        setIsSaved(false)
      }
    } catch (error) {
      console.error('Unable to load saved code:', error)
      setDrafts(starterCodes)
      setLanguage('python')
      setLastSaved('')
      setIsSaved(false)
    }

    setIsLoaded(true)
  }, [storageKey])

  // Autosave drafts
  useEffect(() => {
    if (!isLoaded) return

    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({
          drafts,
          language,
          savedAt: lastSaved
        })
      )
    } catch (error) {
      console.error('Unable to autosave code:', error)
    }
  }, [storageKey, drafts, language, lastSaved, isLoaded])

  // Close fullscreen with Escape
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsFullscreen(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  const handleCodeChange = (value) => {
    setDrafts(previous => ({
      ...previous,
      [language]: value || ''
    }))

    setIsSaved(false)
  }

  const handleLanguageChange = (newLanguage) => {
    setLanguage(newLanguage)
    setIsSaved(false)
  }

  const handleSaveDraft = () => {
    const savedAt = new Date().toLocaleString()

    localStorage.setItem(
      storageKey,
      JSON.stringify({
        drafts,
        language,
        savedAt
      })
    )

    setLastSaved(savedAt)
    setIsSaved(true)
  }

  const handleReset = () => {
    setDrafts(previous => ({
      ...previous,
      [language]: starterCodes[language]
    }))

    setIsSaved(false)
  }

  const handleRestoreStarter = () => {
    setDrafts(previous => ({
      ...previous,
      [language]: starterCodes[language]
    }))

    setLastSaved('')
    setIsSaved(false)
  }

  const handleRun = () => {
    onRun?.({ code, language })
  }

  const handleSubmit = () => {
    onSubmit?.({ code, language })
  }

  const increaseFontSize = () => {
    setFontSize(size => Math.min(size + 1, 24))
  }

  const decreaseFontSize = () => {
    setFontSize(size => Math.max(size - 1, 10))
  }

  const handleAIAction = (callback) => {
    if (!code.trim() || isAnyAILoading) return
    callback?.({ code, language })
  }

  return (
    <div className={`code-editor ${isFullscreen ? 'fullscreen-mode' : ''}`}>

      {/* Main Toolbar */}
      <div className="editor-toolbar">

        <select
          value={language}
          onChange={event => handleLanguageChange(event.target.value)}
        >
          {languages.map(item => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>

        <div className="editor-actions">

          <div className="font-controls">
            <button
              type="button"
              onClick={decreaseFontSize}
              disabled={fontSize <= 10}
            >
              −
            </button>

            <button
              type="button"
              onClick={() => setFontSize(14)}
            >
              {fontSize}px
            </button>

            <button
              type="button"
              onClick={increaseFontSize}
              disabled={fontSize >= 24}
            >
              +
            </button>
          </div>

          <button
            type="button"
            className="fullscreen-button"
            onClick={() => setIsFullscreen(previous => !previous)}
          >
            {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          </button>

          <button
            type="button"
            className="reset-button"
            onClick={handleReset}
          >
            Reset Code
          </button>

          <button
            type="button"
            className="save-draft-button"
            onClick={handleSaveDraft}
          >
            Save Draft
          </button>

          <button
            type="button"
            className="run-button"
            onClick={handleRun}
            disabled={isRunning || isSubmitting}
          >
            {isRunning ? 'Running...' : 'Run Code'}
          </button>

          <button
            type="button"
            className="submit-button"
            onClick={handleSubmit}
            disabled={isRunning || isSubmitting}
          >
            {isSubmitting ? 'Submitting...' : 'Submit'}
          </button>

        </div>
      </div>

      {/* AI Feature Toolbar */}
      <div className="ai-editor-actions">

        {onExplain && (
          <button
            type="button"
            onClick={() => handleAIAction(onExplain)}
            disabled={isAnyAILoading || !code.trim()}
          >
            {isExplaining ? 'Explaining...' : 'Explain Code'}
          </button>
        )}

        {onDebug && (
          <button
            type="button"
            onClick={() => handleAIAction(onDebug)}
            disabled={isAnyAILoading || !code.trim()}
          >
            {isDebugging ? 'Debugging...' : 'Debug Code'}
          </button>
        )}

        {onHint && (
          <button
            type="button"
            onClick={() => handleAIAction(onHint)}
            disabled={isAnyAILoading || !code.trim()}
          >
            {isHinting ? 'Generating Hint...' : 'DSA Hint'}
          </button>
        )}

        {onReview && (
          <button
            type="button"
            onClick={() => handleAIAction(onReview)}
            disabled={isAnyAILoading || !code.trim()}
          >
            {isReviewing ? 'Reviewing...' : 'Code Review'}
          </button>
        )}

        {onOptimize && (
          <button
            type="button"
            onClick={() => handleAIAction(onOptimize)}
            disabled={isAnyAILoading || !code.trim()}
          >
            {isOptimizing ? 'Optimizing...' : 'Optimize Code'}
          </button>
        )}

      </div>

      {/* Monaco Editor */}
      <Editor
        height={isFullscreen ? 'calc(100vh - 160px)' : '500px'}
        language={language}
        theme="vs-dark"
        value={code}
        onChange={handleCodeChange}
        options={{
          minimap: { enabled: false },
          fontSize,
          automaticLayout: true,
          scrollBeyondLastLine: false,
          tabSize: 4,
          wordWrap: 'on',
          padding: { top: 12 },
          suggestOnTriggerCharacters: true,
          quickSuggestions: true
        }}
      />

      {/* Draft Information */}
      <div className="draft-save-info">

        <span>
          {isSaved ? '✓ Saved' : 'Unsaved changes'}
        </span>

        <span>
          Language: {language.toUpperCase()}
        </span>

        <span>
          {lastSaved
            ? `Last saved: ${lastSaved}`
            : 'Not manually saved yet'}
        </span>

        <button
          type="button"
          onClick={handleRestoreStarter}
        >
          Restore Starter Code
        </button>

      </div>

    </div>
  )
}

export default CodeEditor
