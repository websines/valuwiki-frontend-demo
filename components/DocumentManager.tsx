'use client';

import React, { useState, useEffect } from 'react';
import { 
  DocumentTextIcon, 
  TrashIcon, 
  UserIcon, 
  CalendarIcon,
  HashtagIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon
} from '@heroicons/react/24/outline';
import { listDocuments, deleteDocument, DocumentInfo, handleAPIError } from '@/lib/api';
import clsx from 'clsx';

interface DocumentManagerProps {
  className?: string;
  onDocumentDeleted?: () => void;
}

export default function DocumentManager({ className, onDocumentDeleted }: DocumentManagerProps) {
  const [documents, setDocuments] = useState<DocumentInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [deleteSuccess, setDeleteSuccess] = useState<string | null>(null);

  const loadDocuments = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await listDocuments();
      if (response.success) {
        setDocuments(response.documents);
      } else {
        setError(response.error || 'Failed to load documents');
      }
    } catch (err) {
      setError(handleAPIError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (fileHash: string, filename: string) => {
    if (!window.confirm(`Are you sure you want to delete "${filename}"? This action cannot be undone.`)) {
      return;
    }

    try {
      setDeleting(fileHash);
      setError(null);
      setDeleteSuccess(null);
      
      const response = await deleteDocument(fileHash);
      
      if (response.success) {
        setDeleteSuccess(`"${filename}" deleted successfully (${response.deleted_nodes} chunks removed)`);
        // Remove from local state
        setDocuments(docs => docs.filter(doc => doc.file_hash !== fileHash));
        onDocumentDeleted?.();
        
        // Clear success message after 5 seconds
        setTimeout(() => setDeleteSuccess(null), 5000);
      } else {
        setError(response.error || 'Failed to delete document');
      }
    } catch (err) {
      setError(handleAPIError(err));
    } finally {
      setDeleting(null);
    }
  };

  useEffect(() => {
    loadDocuments();
  }, []);

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'Unknown';
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return 'Invalid date';
    }
  };

  return (
    <div className={clsx('space-y-4', className)}>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
          <DocumentTextIcon className="w-5 h-5" />
          Indexed Documents ({documents.length})
        </h2>
        <button
          onClick={loadDocuments}
          disabled={loading}
          className="px-3 py-1.5 text-sm bg-gray-100 hover:bg-gray-200 rounded-md transition-colors disabled:opacity-50"
        >
          {loading ? 'Loading...' : 'Refresh'}
        </button>
      </div>

      {/* Success message */}
      {deleteSuccess && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-3 flex items-start gap-2">
          <CheckCircleIcon className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-green-800">{deleteSuccess}</p>
        </div>
      )}

      {/* Error message */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-start gap-2">
          <ExclamationTriangleIcon className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-800">{error}</p>
        </div>
      )}

      {/* Documents list */}
      {loading && documents.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          <DocumentTextIcon className="mx-auto h-12 w-12 text-gray-300 mb-3" />
          <p>Loading documents...</p>
        </div>
      ) : documents.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          <DocumentTextIcon className="mx-auto h-12 w-12 text-gray-300 mb-3" />
          <p>No documents indexed yet.</p>
          <p className="text-sm">Upload a PDF to get started!</p>
        </div>
      ) : (
        <div className="space-y-3">
          {documents.map((doc) => (
            <div
              key={doc.file_hash}
              className="bg-white border border-gray-200 rounded-xl p-4 hover:shadow-sm transition-shadow"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                      <DocumentTextIcon className="w-5 h-5 text-blue-600" />
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-gray-900 truncate">
                        {doc.title || doc.filename}
                      </h3>
                      {doc.title && (
                        <p className="text-sm text-gray-600 truncate mt-0.5">
                          📄 {doc.filename}
                        </p>
                      )}
                      
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-xs text-gray-500">
                        {doc.author && (
                          <span className="flex items-center gap-1">
                            <UserIcon className="w-3 h-3" />
                            {doc.author}
                          </span>
                        )}
                        {doc.total_pages && (
                          <span>
                            📄 {doc.total_pages} pages
                          </span>
                        )}
                        <span className="flex items-center gap-1">
                          <CalendarIcon className="w-3 h-3" />
                          {formatDate(doc.processing_timestamp)}
                        </span>
                        <span className="flex items-center gap-1 font-mono">
                          <HashtagIcon className="w-3 h-3" />
                          {doc.file_hash.substring(0, 8)}...
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => handleDelete(doc.file_hash, doc.filename)}
                  disabled={deleting === doc.file_hash}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0"
                  title="Delete document"
                >
                  <TrashIcon className="w-4 h-4" />
                  {deleting === doc.file_hash ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}