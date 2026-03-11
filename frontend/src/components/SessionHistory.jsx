import { useState, useEffect } from 'react'
import axios from 'axios'
import { History, ChevronRight, Clock, RefreshCw } from 'lucide-react'

const API_BASE = import.meta.env.VITE_API_URL || ''

export default function SessionHistory({ onResumeSession }) {
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(false)
  const [expanded, setExpanded] = useState(false)

  useEffect(() => {
    if (expanded) fetchSessions()
  }, [expanded])

  const fetchSessions = async () => {
    setLoading(true)
    try {
      const res = await axios.get(`${API_BASE}/sessions`)
      setSessions(res.data.sessions || [])
    } catch {}
    setLoading(false)
  }

  const formatDate = (dateStr) => {
    try {
      return new Date(dateStr).toLocaleString()
    } catch {
      return dateStr
    }
  }

  return (
    <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-4">
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center justify-between w-full"
      >
        <div className="flex items-center gap-2">
          <History size={14} className="text-amber-400" />
          <span className="text-xs font-medium text-slate-400 uppercase tracking-wide">
            Session History (SQLite)
          </span>
        </div>
        <ChevronRight
          size={14}
          className={`text-slate-500 transition-transform ${expanded ? 'rotate-90' : ''}`}
        />
      </button>

      {expanded && (
        <div className="mt-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-slate-500">Past research sessions</span>
            <button onClick={fetchSessions} className="text-slate-500 hover:text-slate-300">
              <RefreshCw size={12} />
            </button>
          </div>

          {loading ? (
            <div className="text-xs text-slate-500 text-center py-2">Loading...</div>
          ) : sessions.length === 0 ? (
            <div className="text-xs text-slate-600 text-center py-4">
              No sessions yet. Start a research!
            </div>
          ) : (
            <div className="flex flex-col gap-2 max-h-48 overflow-y-auto">
              {sessions.map((s) => (
                <div
                  key={s.thread_id}
                  className="bg-slate-800 rounded-lg p-2 cursor-pointer hover:bg-slate-700 transition-colors"
                  onClick={() => onResumeSession(s)}
                >
                  <p className="text-xs text-slate-300 font-medium truncate">{s.query}</p>
                  <div className="flex items-center gap-1 mt-1">
                    <Clock size={9} className="text-slate-600" />
                    <span className="text-xs text-slate-600">{formatDate(s.created_at)}</span>
                  </div>
                  {s.summary && (
                    <p className="text-xs text-slate-500 mt-1 truncate">{s.summary.slice(0, 80)}...</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
