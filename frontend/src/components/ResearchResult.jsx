import ReactMarkdown from 'react-markdown'
import { ExternalLink, Copy, CheckCheck } from 'lucide-react'
import { useState } from 'react'

export default function ResearchResult({ summary, sources, isStreaming, isDone }) {
  const [copied, setCopied] = useState(false)

  const copyToClipboard = () => {
    navigator.clipboard.writeText(summary)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (!summary && !isStreaming) return null

  return (
    <div className="bg-slate-800/50 border border-slate-700 rounded-xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-700 bg-slate-800">
        <span className="text-sm font-medium text-slate-200">Research Report</span>
        {summary && (
          <button
            onClick={copyToClipboard}
            className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-200 transition-colors"
          >
            {copied ? <CheckCheck size={14} className="text-green-400" /> : <Copy size={14} />}
            {copied ? 'Copied!' : 'Copy'}
          </button>
        )}
      </div>

      {/* Content */}
      <div className="p-4">
        {summary ? (
          <div className={`markdown-content text-sm text-slate-300 ${isStreaming ? 'cursor-blink' : ''}`}>
            <ReactMarkdown>{summary}</ReactMarkdown>
          </div>
        ) : isStreaming ? (
          <div className="flex items-center gap-2 text-slate-400 text-sm">
            <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse" />
            Generating report...
          </div>
        ) : null}
      </div>

      {/* Sources */}
      {sources && sources.length > 0 && (
        <div className="px-4 pb-4">
          <div className="border-t border-slate-700 pt-3">
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wide mb-2">Sources</p>
            <div className="flex flex-col gap-1">
              {sources.slice(0, 6).map((url, i) => (
                <a
                  key={i}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-xs text-blue-400 hover:text-blue-300 truncate transition-colors"
                >
                  <ExternalLink size={10} className="flex-shrink-0" />
                  <span className="truncate">{url}</span>
                </a>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
