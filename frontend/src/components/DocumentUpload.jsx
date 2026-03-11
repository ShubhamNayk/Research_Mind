import { useState, useRef, useEffect } from 'react'
import axios from 'axios'
import { Upload, FileText, CheckCircle, AlertCircle, Loader2, Trash2 } from 'lucide-react'

const API_BASE = import.meta.env.VITE_API_URL || ''

export default function DocumentUpload() {
  const [uploading, setUploading] = useState(false)
  const [uploadStatus, setUploadStatus] = useState(null)
  const [documents, setDocuments] = useState([])
  const fileInputRef = useRef(null)

  useEffect(() => {
    fetchDocuments()
  }, [])

  const fetchDocuments = async () => {
    try {
      const res = await axios.get(`${API_BASE}/documents`)
      setDocuments(res.data.documents || [])
    } catch {}
  }

  const handleUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return

    setUploading(true)
    setUploadStatus(null)

    const formData = new FormData()
    formData.append('file', file)

    try {
      const res = await axios.post(`${API_BASE}/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      setUploadStatus({ success: true, message: res.data.message, chunks: res.data.chunks })
      fetchDocuments()
    } catch (err) {
      setUploadStatus({ success: false, message: err.response?.data?.detail || 'Upload failed' })
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  return (
    <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-4">
      <div className="flex items-center gap-2 mb-3">
        <FileText size={14} className="text-purple-400" />
        <span className="text-xs font-medium text-slate-400 uppercase tracking-wide">RAG Documents</span>
      </div>

      {/* Upload Button */}
      <div
        onClick={() => fileInputRef.current?.click()}
        className="border-2 border-dashed border-slate-600 hover:border-purple-500 rounded-lg p-4 
                   text-center cursor-pointer transition-colors group"
      >
        {uploading ? (
          <div className="flex flex-col items-center gap-2">
            <Loader2 size={20} className="text-purple-400 animate-spin" />
            <span className="text-xs text-slate-400">Uploading & embedding...</span>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <Upload size={20} className="text-slate-500 group-hover:text-purple-400 transition-colors" />
            <span className="text-xs text-slate-400">Upload PDF for RAG</span>
            <span className="text-xs text-slate-600">Click to select file</span>
          </div>
        )}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf"
        className="hidden"
        onChange={handleUpload}
      />

      {/* Upload Status */}
      {uploadStatus && (
        <div className={`mt-2 flex items-start gap-2 p-2 rounded-lg text-xs
          ${uploadStatus.success ? 'bg-green-900/30 text-green-300' : 'bg-red-900/30 text-red-300'}`}>
          {uploadStatus.success
            ? <CheckCircle size={12} className="flex-shrink-0 mt-0.5" />
            : <AlertCircle size={12} className="flex-shrink-0 mt-0.5" />}
          <span>
            {uploadStatus.message}
            {uploadStatus.chunks && ` (${uploadStatus.chunks} chunks)`}
          </span>
        </div>
      )}

      {/* Documents List */}
      {documents.length > 0 && (
        <div className="mt-3">
          <p className="text-xs text-slate-500 mb-2">Ingested documents:</p>
          <div className="flex flex-col gap-1">
            {documents.map((doc, i) => (
              <div key={i} className="flex items-center gap-2 text-xs text-slate-400 bg-slate-800 rounded px-2 py-1">
                <FileText size={10} className="text-purple-400 flex-shrink-0" />
                <span className="truncate">{doc}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
