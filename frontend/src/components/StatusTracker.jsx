import { CheckCircle, Circle, Loader2 } from 'lucide-react'

const STEPS = [
  { id: 'web_search', label: '🌐 Web Search', desc: 'Searching the internet' },
  { id: 'rag_retrieval', label: '📄 Document Retrieval', desc: 'Searching your PDFs' },
  { id: 'web_summarizer', label: '📝 Web Summary', desc: 'Summarizing web results' },
  { id: 'rag_summarizer', label: '📚 Doc Summary', desc: 'Summarizing document findings' },
  { id: 'final_summarizer', label: '✨ Final Report', desc: 'Creating final report' },
]

export default function StatusTracker({ status, isStreaming, isDone }) {
  const getStepState = (step) => {
    if (!status) return 'waiting'
    if (isDone) return 'done'
    if (status.toLowerCase().includes(step.id.replace('_', ' ')) ||
        status.toLowerCase().includes(step.label.toLowerCase().slice(2, 8))) {
      return isStreaming ? 'active' : 'done'
    }
    return 'waiting'
  }

  return (
    <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-4">
      <div className="flex items-center gap-2 mb-3">
        {isStreaming && <Loader2 size={14} className="animate-spin text-blue-400" />}
        <span className="text-xs font-medium text-slate-400 uppercase tracking-wide">Agent Pipeline</span>
      </div>

      <div className="flex flex-col gap-2">
        {STEPS.map((step, i) => {
          const state = isDone ? 'done' : (isStreaming && status.includes(step.label.slice(2, 6)) ? 'active' : 'waiting')
          return (
            <div key={step.id} className="flex items-center gap-3">
              <div className="flex-shrink-0">
                {isDone ? (
                  <CheckCircle size={16} className="text-green-400" />
                ) : isStreaming && i === 0 ? (
                  <Loader2 size={16} className="animate-spin text-blue-400" />
                ) : (
                  <Circle size={16} className="text-slate-600" />
                )}
              </div>
              <div>
                <div className="text-xs text-slate-300">{step.label}</div>
              </div>
            </div>
          )
        })}
      </div>

      {status && (
        <div className="mt-3 pt-3 border-t border-slate-700">
          <p className="text-xs text-blue-300">{status}</p>
        </div>
      )}
    </div>
  )
}
