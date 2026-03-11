import { useState } from 'react'
import { Brain, Zap, Database, Globe, BookOpen, BarChart3 } from 'lucide-react'
import SearchBar from './components/SearchBar'
import StatusTracker from './components/StatusTracker'
import ResearchResult from './components/ResearchResult'
import DocumentUpload from './components/DocumentUpload'
import SessionHistory from './components/SessionHistory'
import { useStream } from './hooks/useStream'

export default function App() {
  const {
    isStreaming, status, summaryChunks, sources,
    threadId, error, isDone, startResearch, reset
  } = useStream()

  const [currentQuery, setCurrentQuery] = useState('')

  const handleSearch = (query) => {
    setCurrentQuery(query)
    reset()
    startResearch(query)
  }

  const handleResumeSession = (session) => {
    // Resume a past session — just shows the query, user can re-run
    setCurrentQuery(session.query)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">

      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <Brain size={18} className="text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white">ResearchMind AI</h1>
              <p className="text-xs text-slate-500">Powered by LangGraph + LangChain</p>
            </div>
          </div>

          {/* Tech badges */}
          <div className="hidden md:flex items-center gap-2">
            {[
              { icon: Zap, label: 'Streaming', color: 'text-yellow-400' },
              { icon: Database, label: 'SQLite', color: 'text-green-400' },
              { icon: Globe, label: 'Web Search', color: 'text-blue-400' },
              { icon: BookOpen, label: 'RAG', color: 'text-purple-400' },
              { icon: BarChart3, label: 'LangSmith', color: 'text-orange-400' },
            ].map(({ icon: Icon, label, color }) => (
              <div key={label} className="flex items-center gap-1 bg-slate-800 rounded-full px-2 py-1">
                <Icon size={11} className={color} />
                <span className="text-xs text-slate-400">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">

          {/* Sidebar */}
          <div className="lg:col-span-1 flex flex-col gap-4">
            <StatusTracker status={status} isStreaming={isStreaming} isDone={isDone} />
            <DocumentUpload />
            <SessionHistory onResumeSession={handleResumeSession} />
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3 flex flex-col gap-4">

            {/* Hero (only when idle) */}
            {!summaryChunks && !isStreaming && (
              <div className="text-center py-8">
                <div className="w-16 h-16 bg-blue-600/20 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-blue-600/30">
                  <Brain size={32} className="text-blue-400" />
                </div>
                <h2 className="text-2xl font-bold text-white mb-2">Multi-Agent Research Assistant</h2>
                <p className="text-slate-400 text-sm max-w-md mx-auto">
                  Searches the web, queries your documents, and delivers a comprehensive report — all in real-time.
                </p>
                <div className="flex flex-wrap justify-center gap-2 mt-4">
                  {[
                    'Latest AI research papers',
                    'Python vs JavaScript 2024',
                    'Climate change solutions',
                    'Best investment strategies'
                  ].map(q => (
                    <button
                      key={q}
                      onClick={() => handleSearch(q)}
                      className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200 
                                 px-3 py-1.5 rounded-full border border-slate-700 transition-colors"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Current Query */}
            {currentQuery && (
              <div className="bg-blue-900/20 border border-blue-800/30 rounded-xl px-4 py-3">
                <p className="text-xs text-blue-400 uppercase tracking-wide mb-1">Research Query</p>
                <p className="text-white font-medium">{currentQuery}</p>
                {threadId && (
                  <p className="text-xs text-slate-500 mt-1">Session ID: {threadId}</p>
                )}
              </div>
            )}

            {/* Error */}
            {error && (
              <div className="bg-red-900/20 border border-red-800 rounded-xl p-4">
                <p className="text-red-400 text-sm">❌ Error: {error}</p>
                <p className="text-red-500/70 text-xs mt-1">Make sure your API keys are set in backend/.env</p>
              </div>
            )}

            {/* Result */}
            <ResearchResult
              summary={summaryChunks}
              sources={sources}
              isStreaming={isStreaming}
              isDone={isDone}
            />

            {/* Search Bar */}
            <div className="mt-auto">
              <SearchBar onSearch={handleSearch} isStreaming={isStreaming} />
              {isStreaming && (
                <p className="text-xs text-slate-500 text-center mt-2">
                  Agents are working... results stream in real-time ✨
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
