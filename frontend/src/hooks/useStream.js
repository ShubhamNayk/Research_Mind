import { useState, useCallback } from 'react'

const API_BASE = import.meta.env.VITE_API_URL || ''

export function useStream() {
  const [isStreaming, setIsStreaming] = useState(false)
  const [status, setStatus] = useState('')
  const [summaryChunks, setSummaryChunks] = useState('')
  const [sources, setSources] = useState([])
  const [threadId, setThreadId] = useState(null)
  const [error, setError] = useState(null)
  const [isDone, setIsDone] = useState(false)

  const startResearch = useCallback((query, existingThreadId = null) => {
    // Reset state
    setIsStreaming(true)
    setStatus('🔍 Starting research...')
    setSummaryChunks('')
    setSources([])
    setError(null)
    setIsDone(false)

    const body = JSON.stringify({
      query,
      thread_id: existingThreadId || null
    })

    fetch(`${API_BASE}/research/stream`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body
    }).then(response => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`)

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      const processChunk = ({ done, value }) => {
        if (done) {
          setIsStreaming(false)
          return
        }

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() // keep incomplete line

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const event = JSON.parse(line.slice(6))

              switch (event.type) {
                case 'thread_id':
                  setThreadId(event.data)
                  break
                case 'status':
                  setStatus(event.data)
                  break
                case 'summary_chunk':
                  setSummaryChunks(prev => prev + event.data)
                  break
                case 'sources':
                  setSources(event.data)
                  break
                case 'done':
                  setIsDone(true)
                  setIsStreaming(false)
                  break
                case 'error':
                  setError(event.data)
                  setIsStreaming(false)
                  break
              }
            } catch (e) {
              // ignore malformed SSE lines
            }
          }
        }

        reader.read().then(processChunk)
      }

      reader.read().then(processChunk)
    }).catch(err => {
      setError(err.message)
      setIsStreaming(false)
    })
  }, [])

  const reset = useCallback(() => {
    setSummaryChunks('')
    setSources([])
    setStatus('')
    setError(null)
    setIsDone(false)
    setThreadId(null)
  }, [])

  return {
    isStreaming,
    status,
    summaryChunks,
    sources,
    threadId,
    error,
    isDone,
    startResearch,
    reset
  }
}
