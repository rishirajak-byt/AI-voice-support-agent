import { useRef, useState } from 'react';
import { KnowledgeDoc } from '../../types';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';

interface KnowledgeBaseProps {
  docs: KnowledgeDoc[];
  onUpload: (file: File) => Promise<void>;
  onDelete: (docId: string) => Promise<void>;
}

export function KnowledgeBase({ docs, onUpload, onDelete }: KnowledgeBaseProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      await onUpload(file);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="p-4 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-medium text-gray-900 dark:text-gray-100">Knowledge Base</h3>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
            Documents are chunked and embedded. The agent uses them to answer questions.
          </p>
        </div>
        <div>
          <input ref={inputRef} type="file" accept=".pdf,.docx,.txt" onChange={handleFile} className="hidden" />
          <Button size="sm" loading={uploading} onClick={() => inputRef.current?.click()}>
            {uploading ? 'Processing…' : 'Upload File'}
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 dark:bg-red-900/30 px-3 py-2 text-sm text-red-600 dark:text-red-300">
          {error}
        </div>
      )}

      {docs.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed border-gray-200 dark:border-gray-700 p-8 text-center">
          <p className="text-sm text-gray-400 dark:text-gray-500">No documents yet.</p>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Upload PDF, DOCX, or TXT files to give the agent knowledge.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {docs.map(doc => (
            <div key={doc.docId} className="flex items-center justify-between border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 bg-white dark:bg-gray-800">
              <div className="flex items-center gap-3 min-w-0">
                <span className="text-lg">📄</span>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">{doc.filename}</p>
                  <p className="text-xs text-gray-400 dark:text-gray-500">
                    {doc.chunks} chunks · {new Date(doc.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Badge variant="info">{doc.chunks} chunks</Badge>
                <Button size="sm" variant="danger" onClick={() => onDelete(doc.docId)}>Delete</Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
