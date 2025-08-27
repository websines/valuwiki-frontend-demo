'use client';

import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { 
  CloudArrowUpIcon, 
  DocumentTextIcon, 
  CheckCircleIcon, 
  ExclamationTriangleIcon,
  XMarkIcon
} from '@heroicons/react/24/outline';
import { uploadDocument, IngestResponse } from '@/lib/api';
import clsx from 'clsx';

interface DocumentUploadProps {
  onUploadComplete?: (result: IngestResponse) => void;
  onUploadStart?: (filename: string) => void;
  className?: string;
}

interface UploadState {
  status: 'idle' | 'uploading' | 'success' | 'error';
  progress?: number;
  filename?: string;
  result?: IngestResponse;
  error?: string;
}

export default function DocumentUpload({ 
  onUploadComplete, 
  onUploadStart,
  className 
}: DocumentUploadProps) {
  const [uploadState, setUploadState] = useState<UploadState>({ status: 'idle' });

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;

    // Validate file type
    if (file.type !== 'application/pdf') {
      setUploadState({
        status: 'error',
        error: 'Only PDF files are supported',
        filename: file.name
      });
      return;
    }

    // Validate file size (50MB limit)
    const maxSize = 50 * 1024 * 1024; // 50MB
    if (file.size > maxSize) {
      setUploadState({
        status: 'error',
        error: `File too large. Maximum size is ${maxSize / (1024 * 1024)}MB`,
        filename: file.name
      });
      return;
    }

    try {
      setUploadState({ 
        status: 'uploading', 
        filename: file.name,
        progress: 0
      });

      onUploadStart?.(file.name);

      // Simulate progress updates
      const progressInterval = setInterval(() => {
        setUploadState(prev => ({
          ...prev,
          progress: Math.min((prev.progress || 0) + Math.random() * 30, 90)
        }));
      }, 200);

      const result = await uploadDocument(file);
      
      clearInterval(progressInterval);
      
      setUploadState({
        status: 'success',
        filename: file.name,
        result,
        progress: 100
      });

      onUploadComplete?.(result);

      // Auto-clear success state after 5 seconds
      setTimeout(() => {
        setUploadState({ status: 'idle' });
      }, 5000);

    } catch (error) {
      setUploadState({
        status: 'error',
        filename: file.name,
        error: error instanceof Error ? error.message : 'Upload failed'
      });
    }
  }, [onUploadComplete, onUploadStart]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf']
    },
    maxFiles: 1,
    disabled: uploadState.status === 'uploading'
  });

  const resetUpload = () => {
    setUploadState({ status: 'idle' });
  };

  return (
    <div className={clsx('w-full', className)}>
      {/* Upload Area */}
      <div
        {...getRootProps()}
        className={clsx(
          'relative border-2 border-dashed rounded-lg p-8 text-center transition-colors cursor-pointer',
          {
            'border-blue-300 bg-blue-50 hover:bg-blue-100': isDragActive,
            'border-gray-300 hover:border-gray-400 hover:bg-gray-50': 
              uploadState.status === 'idle' && !isDragActive,
            'border-blue-500 bg-blue-50': uploadState.status === 'uploading',
            'border-green-500 bg-green-50': uploadState.status === 'success',
            'border-red-500 bg-red-50': uploadState.status === 'error',
            'cursor-not-allowed opacity-50': uploadState.status === 'uploading'
          }
        )}
      >
        <input {...getInputProps()} />
        
        {/* Upload States */}
        {uploadState.status === 'idle' && (
          <div>
            <CloudArrowUpIcon className="mx-auto h-12 w-12 text-gray-400" />
            <div className="mt-4">
              <p className="text-sm font-medium text-gray-900">
                {isDragActive ? 'Drop your PDF here' : 'Upload PDF Document'}
              </p>
              <p className="mt-1 text-sm text-gray-500">
                Drag and drop or click to browse • Max 50MB
              </p>
            </div>
          </div>
        )}

        {uploadState.status === 'uploading' && (
          <div>
            <DocumentTextIcon className="mx-auto h-12 w-12 text-blue-500 animate-pulse" />
            <div className="mt-4">
              <p className="text-sm font-medium text-gray-900">
                Processing {uploadState.filename}
              </p>
              <div className="mt-2 w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${uploadState.progress || 0}%` }}
                />
              </div>
              <p className="mt-1 text-xs text-gray-500">
                Parsing PDF and creating semantic chunks...
              </p>
            </div>
          </div>
        )}

        {uploadState.status === 'success' && uploadState.result && (
          <div>
            <CheckCircleIcon className="mx-auto h-12 w-12 text-green-500" />
            <div className="mt-4">
              <p className="text-sm font-medium text-gray-900">
                Successfully processed {uploadState.filename}
              </p>
              <div className="mt-2 text-sm text-gray-600 space-y-1">
                <p>• {uploadState.result.pages_processed} pages processed</p>
                <p>• {uploadState.result.chunks_created} semantic chunks created</p>
                <p>• Processing time: {uploadState.result.processing_time?.toFixed(2)}s</p>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  resetUpload();
                }}
                className="mt-3 text-sm text-blue-600 hover:text-blue-800"
              >
                Upload another document
              </button>
            </div>
          </div>
        )}

        {uploadState.status === 'error' && (
          <div>
            <ExclamationTriangleIcon className="mx-auto h-12 w-12 text-red-500" />
            <div className="mt-4">
              <p className="text-sm font-medium text-gray-900">
                Upload failed: {uploadState.filename}
              </p>
              <p className="mt-1 text-sm text-red-600">
                {uploadState.error}
              </p>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  resetUpload();
                }}
                className="mt-3 text-sm text-blue-600 hover:text-blue-800"
              >
                Try again
              </button>
            </div>
          </div>
        )}

        {/* Close button for success/error states */}
        {(uploadState.status === 'success' || uploadState.status === 'error') && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              resetUpload();
            }}
            className="absolute top-2 right-2 p-1 rounded-full hover:bg-white/50"
          >
            <XMarkIcon className="h-5 w-5 text-gray-400" />
          </button>
        )}
      </div>

      {/* Tips */}
      {uploadState.status === 'idle' && (
        <div className="mt-4 text-xs text-gray-500">
          <p>💡 Tips for best results:</p>
          <ul className="mt-1 space-y-1 list-disc list-inside">
            <li>Use high-quality PDFs with selectable text</li>
            <li>Avoid scanned documents or images</li>
            <li>Academic papers and reports work best</li>
          </ul>
        </div>
      )}
    </div>
  );
}