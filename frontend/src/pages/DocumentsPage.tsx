import React, { useEffect, useState } from 'react';
import { Eye, FileText, Layers, Trash2, Upload, X } from 'lucide-react';
import { api, ApiError } from '../api/client';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useToast } from '../context/ToastContext';
import type { DocumentDetail, DocumentItem } from '../types';

export function DocumentsPage() {
  const { showToast } = useToast();
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [subjectTag, setSubjectTag] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [previewDoc, setPreviewDoc] = useState<DocumentDetail | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DocumentItem | null>(null);

  const loadDocs = async () => {
    try {
      const list = await api.get<DocumentItem[]>('/documents');
      setDocuments(list);
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Failed to load documents');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDocs();
  }, []);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) return;
    setUploading(true);
    setError(null);

    const formData = new FormData();
    formData.append('file', selectedFile);
    if (subjectTag.trim()) {
      formData.append('subject_tag', subjectTag.trim());
    }

    try {
      const created = await api.post<DocumentItem>('/documents/upload', formData);
      showToast(
        `Indexed "${created.filename}" (${created.page_count} pages, ${created.chunk_count} chunks).`,
        'success'
      );
      setSelectedFile(null);
      setSubjectTag('');
      await loadDocs();
    } catch (err) {
      const msg = err instanceof ApiError ? err.detail : 'Upload failed';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleOpenPreview = async (docId: string) => {
    setLoadingPreview(true);
    try {
      const detail = await api.get<DocumentDetail>(`/documents/${docId}`);
      setPreviewDoc(detail);
    } catch (err) {
      showToast(err instanceof ApiError ? err.detail : 'Failed to load document preview', 'error');
    } finally {
      setLoadingPreview(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    try {
      await api.delete(`/documents/${target.id}`);
      showToast(`Deleted "${target.filename}" and removed its vector embeddings.`, 'info');
      await loadDocs();
    } catch (err) {
      const msg = err instanceof ApiError ? err.detail : 'Delete failed';
      setError(msg);
      showToast(msg, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Document Intelligence Library</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Upload lecture notes, textbooks, or study guides (PDF up to 15 MB). Inspect extracted chunks or scope RAG Q&amp;A privately.
        </p>
      </div>

      <form onSubmit={handleUpload} className="glass-card p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <div>
            <label htmlFor="subject-tag-input" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
              Subject / Course Tag
            </label>
            <input
              id="subject-tag-input"
              type="text"
              value={subjectTag}
              onChange={(e) => setSubjectTag(e.target.value)}
              placeholder="e.g. Operating Systems, ML"
              className="input-field"
            />
          </div>
          <div>
            <label htmlFor="pdf-file-input" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
              Select PDF File
            </label>
            <input
              id="pdf-file-input"
              type="file"
              accept="application/pdf,.pdf"
              onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
              className="block w-full text-xs text-slate-500 file:mr-3 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-brand-purple/15 file:text-brand-purple hover:file:bg-brand-purple/25"
            />
          </div>
          <button type="submit" disabled={!selectedFile || uploading} className="btn-primary h-[42px]">
            <Upload className="h-4 w-4" />
            {uploading ? 'Extracting & Embedding...' : 'Upload & Index PDF'}
          </button>
        </div>

        {error && (
          <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-500">
            {error}
          </div>
        )}
      </form>

      <div className="glass-card overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h2 className="font-semibold text-base">Indexed Documents ({documents.length})</h2>
        </div>

        {loading ? (
          <div className="p-6 space-y-3 animate-pulse">
            {[...Array(2)].map((_, i) => (
              <div key={i} className="h-16 rounded-xl bg-slate-200/50 dark:bg-navy-800/50" />
            ))}
          </div>
        ) : documents.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            No PDFs uploaded yet. Upload your first set of academic notes above!
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {documents.map((doc) => (
              <div
                key={doc.id}
                className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-navy-800/40 transition"
              >
                <div className="flex items-start gap-3">
                  <div className="h-10 w-10 rounded-xl bg-brand-blue/15 text-brand-blue flex items-center justify-center shrink-0">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-semibold text-sm">{doc.filename}</p>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400 mt-1">
                      <span>{doc.page_count} pages</span>
                      <span className="flex items-center gap-1">
                        <Layers className="h-3.5 w-3.5" /> {doc.chunk_count} chunks
                      </span>
                      <span>{(doc.file_size_bytes / 1024).toFixed(1)} KB</span>
                      {doc.subject_tag && (
                        <span className="px-2 py-0.5 rounded-full bg-brand-purple/10 text-brand-purple dark:text-purple-300">
                          {doc.subject_tag}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-center">
                  <button
                    onClick={() => void handleOpenPreview(doc.id)}
                    disabled={loadingPreview}
                    className="btn-secondary text-xs"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Preview Chunks
                  </button>
                  <button
                    onClick={() => setDeleteTarget(doc)}
                    className="btn-secondary text-xs text-rose-500 hover:bg-rose-500/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Extracted Chunks Preview Modal */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Document Chunks Preview"
        >
          <div className="glass-card max-w-3xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold">{previewDoc.filename}</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {previewDoc.page_count} pages • {previewDoc.chunks.length} extracted chunks
                </p>
              </div>
              <button
                onClick={() => setPreviewDoc(null)}
                aria-label="Close preview"
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-navy-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-3">
              {previewDoc.chunks.map((chunk) => (
                <div
                  key={chunk.id}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-navy-800/40"
                >
                  <div className="flex items-center justify-between text-[11px] font-semibold text-brand-purple dark:text-blue-400 mb-1.5">
                    <span>Chunk #{chunk.chunk_index + 1} • Page {chunk.page_number}</span>
                    <span>~{chunk.token_estimate} tokens</span>
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                    {chunk.content_preview}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Document?"
        message={`This will permanently remove "${deleteTarget?.filename}" and all associated ChromaDB vector embeddings.`}
        confirmLabel="Delete PDF"
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
