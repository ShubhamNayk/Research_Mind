import { useState } from 'react'
import { Search, Loader2 } from 'lucide-react'

export default function SearchBar({ onSearch, isStreaming }) {
  const [query, setQuery] = useState('')

  const handleSubmit = () => {
    if (!query.trim() || isStreaming) return
    onSearch(query.trim())
    setQuery('')
  }

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  return (
    <div className="flex gap-3">
      <textarea
        value={query}
        onChange={e => setQuery(e.target.value)}
        onKeyDown={handleKey}
        placeholder="What do you want to research? e.g. 'Latest advances in quantum computing'"
        rows={2}
        disabled={isStreaming}
        className="flex-1 bg-slate-800 border border-slate-600 rounded-xl px-4 py-3 text-slate-100 
                   placeholder-slate-500 resize-none focus:outline-none focus:border-blue-500
                   disabled:opacity-50 disabled:cursor-not-allowed text-sm"
      />
      <button
        onClick={handleSubmit}
        disabled={!query.trim() || isStreaming}
        className="px-6 py-3 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 
                   disabled:cursor-not-allowed text-white rounded-xl font-medium 
                   transition-colors flex items-center gap-2 self-end"
      >
        {isStreaming ? (
          <><Loader2 size={18} className="animate-spin" /> Researching</>
        ) : (
          <><Search size={18} /> Research</>
        )}
      </button>
    </div>
  )
}
