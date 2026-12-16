import React, { useEffect, useState } from 'react';
import { Eye, FileText, Layers, Trash2, Upload, X } from 'lucide-react';
import { api, ApiError } from '../api/client';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Badge, EmptyState, PageHeader, PageSkeleton } from '../components/ui';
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
      <PageHeader
        eyebrow="Study & Practice"
        title="Document Intelligence Library"
        description="Upload lecture notes, textbooks, or study guides (PDF up to 15 MB). Chunks are extracted, embedded, and strictly isolated to your student account."
      />

      <form onSubmit={handleUpload} className="pp-card p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <div>
            <label htmlFor="subject-tag-input" className="pp-label">
              Subject / Course Tag (Optional)
            </label>
            <input
              id="subject-tag-input"
              type="text"
              value={subjectTag}
              onChange={(e) => setSubjectTag(e.target.value)}
              placeholder="e.g. Operating Systems, ML"
              className="pp-input"
            />
          </div>
          <div>
            <label htmlFor="pdf-file-input" className="pp-label">
              Select PDF Document
            </label>
            <input
              id="pdf-file-input"
              type="file"
              accept="application/pdf,.pdf"
              onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
              className="block w-full text-xs text-ink-muted file:mr-3 file:py-2 file:px-3.5 file:rounded-lg file:border file:border-line file:text-xs file:font-medium file:bg-subtle file:text-ink hover:file:bg-subtle/80"
            />
          </div>
          <button type="submit" disabled={!selectedFile || uploading} className="pp-btn-primary h-[38px]">
            <Upload className="h-4 w-4" />
            {uploading ? 'Extracting & Embedding...' : 'Upload & Index PDF'}
          </button>
        </div>

        {error && (
          <div role="alert" className="pp-alert-error">
            {error}
          </div>
        )}
      </form>

      {loading ? (
        <PageSkeleton rows={3} />
      ) : documents.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No study documents indexed yet"
          description="Upload a PDF lecture deck or textbook chapter above to enable cited RAG tutoring and document-grounded quizzes."
        />
      ) : (
        <section className="pp-card overflow-hidden">
          <div className="px-6 py-4 border-b border-line flex items-center justify-between">
            <h2 className="text-sm font-semibold text-ink">
              Indexed Documents ({documents.length})
            </h2>
          </div>

          <div className="divide-y divide-line">
            {documents.map((doc) => (
              <div
                key={doc.id}
                className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-subtle/40 transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="h-9 w-9 rounded-lg bg-subtle border border-line text-accent-text flex items-center justify-center shrink-0">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-sm text-ink truncate">{doc.filename}</p>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-ink-muted mt-1">
                      <span className="tabular-nums">{doc.page_count} pages</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Layers className="h-3.5 w-3.5" /> {doc.chunk_count} chunks
                      </span>
                      <span className="tabular-nums">{(doc.file_size_bytes / 1024).toFixed(1)} KB</span>
                      {doc.subject_tag && <Badge tone="accent">{doc.subject_tag}</Badge>}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-center shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleOpenPreview(doc.id)}
                    disabled={loadingPreview}
                    className="pp-btn-secondary text-xs py-1.5 px-3"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Preview Chunks
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(doc)}
                    className="pp-btn-secondary text-xs py-1.5 px-3 text-status-danger hover:bg-status-danger-bg"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Extracted Chunks Preview Modal */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Document Chunks Preview"
        >
          <div className="pp-card max-w-3xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-elevated pp-fade-in">
            <div className="px-6 py-4 border-b border-line flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-ink">{previewDoc.filename}</h2>
                <p className="text-xs text-ink-muted">
                  {previewDoc.page_count} pages · {previewDoc.chunks.length} extracted chunks
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                aria-label="Close preview"
                className="p-1.5 rounded-lg text-ink-muted hover:bg-subtle hover:text-ink"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-3">
              {previewDoc.chunks.map((chunk) => (
                <div
                  key={chunk.id}
                  className="p-4 rounded-lg border border-line bg-subtle/40"
                >
                  <div className="flex items-center justify-between text-[11px] font-mono font-medium text-accent-text mb-1.5">
                    <span>Chunk #{chunk.chunk_index + 1} · Page {chunk.page_number}</span>
                    <span>~{chunk.token_estimate} tokens</span>
                  </div>
                  <p className="text-xs text-ink-muted leading-relaxed whitespace-pre-wrap">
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
