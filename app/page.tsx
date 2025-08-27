'use client';

import React, { useEffect } from 'react';
import { 
  DocumentPlusIcon, 
  ChatBubbleLeftRightIcon, 
  Cog6ToothIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  ClockIcon,
  FolderIcon
} from '@heroicons/react/24/outline';
import DocumentUpload from '@/components/DocumentUpload';
import ChatInterface from '@/components/ChatInterface';
import DocumentManager from '@/components/DocumentManager';
import { checkHealth } from '@/lib/api';
import { useSystemStatus, useActiveTab, useDocumentCount, useSettings, useSetSystemStatus, useSetActiveTab, useHandleUploadComplete, useUpdateSettings } from '@/lib/store';
import clsx from 'clsx';

type TabType = 'upload' | 'chat' | 'documents' | 'settings';

export default function HomePage() {
  const systemStatus = useSystemStatus();
  const activeTab = useActiveTab();
  const documentCount = useDocumentCount();
  const settings = useSettings();
  const setSystemStatus = useSetSystemStatus();
  const setActiveTab = useSetActiveTab();
  const handleUploadComplete = useHandleUploadComplete();
  const updateSettings = useUpdateSettings();

  // Check system health on mount
  useEffect(() => {
    const checkSystemHealth = async () => {
      try {
        const health = await checkHealth();
        setSystemStatus({ 
          status: health.status === 'healthy' ? 'healthy' : 'degraded', 
          data: health 
        });
      } catch (error) {
        setSystemStatus({ 
          status: 'error', 
          error: error instanceof Error ? error.message : 'Unknown error' 
        });
      }
    };

    checkSystemHealth();
    // Refresh health status based on settings
    const interval = setInterval(checkSystemHealth, settings.healthCheckInterval);
    return () => clearInterval(interval);
  }, [setSystemStatus, settings.healthCheckInterval]);

  const tabs = [
    {
      id: 'upload' as const,
      name: 'Upload',
      icon: DocumentPlusIcon,
      description: 'Add documents to your knowledge base'
    },
    {
      id: 'chat' as const,
      name: 'Chat',
      icon: ChatBubbleLeftRightIcon,
      description: 'Ask questions about your documents'
    },
    {
      id: 'documents' as const,
      name: 'Documents',
      icon: FolderIcon,
      description: 'Manage your indexed documents'
    },
    {
      id: 'settings' as const,
      name: 'Settings',
      icon: Cog6ToothIcon,
      description: 'Configure system settings'
    }
  ];

  return (
    <div className="min-h-screen bg-gray-50 text-black">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <h1 className="text-2xl font-bold text-gray-900">ValuWiki</h1>
                <p className="text-sm text-gray-600">RAG Knowledge Assistant</p>
              </div>
            </div>

            {/* System Status */}
            <div className="flex items-center space-x-4">
              <div className={clsx(
                'flex items-center space-x-2 px-3 py-1 rounded-full text-sm font-medium',
                {
                  'bg-gray-100 text-gray-600': systemStatus.status === 'checking',
                  'bg-green-100 text-green-800': systemStatus.status === 'healthy',
                  'bg-yellow-100 text-yellow-800': systemStatus.status === 'degraded',
                  'bg-red-100 text-red-800': systemStatus.status === 'error'
                }
              )}>
                {systemStatus.status === 'checking' && (
                  <>
                    <ClockIcon className="w-4 h-4 animate-spin" />
                    <span>Checking...</span>
                  </>
                )}
                {systemStatus.status === 'healthy' && (
                  <>
                    <CheckCircleIcon className="w-4 h-4" />
                    <span>System Healthy</span>
                  </>
                )}
                {systemStatus.status === 'degraded' && (
                  <>
                    <ExclamationTriangleIcon className="w-4 h-4" />
                    <span>Degraded</span>
                  </>
                )}
                {systemStatus.status === 'error' && (
                  <>
                    <ExclamationTriangleIcon className="w-4 h-4" />
                    <span>System Error</span>
                  </>
                )}
              </div>

              {documentCount > 0 && (
                <div className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-medium">
                  {documentCount} document{documentCount !== 1 ? 's' : ''} indexed
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Sidebar Navigation */}
          <div className="lg:w-80">
            <nav className="space-y-2">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={clsx(
                      'w-full flex items-center px-4 py-3 text-left rounded-lg transition-colors',
                      activeTab === tab.id
                        ? 'bg-blue-50 text-blue-700 border-2 border-blue-200'
                        : 'text-gray-700 hover:bg-gray-100 border-2 border-transparent'
                    )}
                  >
                    <Icon className={clsx(
                      'w-6 h-6 mr-3',
                      activeTab === tab.id ? 'text-blue-600' : 'text-gray-400'
                    )} />
                    <div>
                      <div className="font-medium">{tab.name}</div>
                      <div className="text-sm opacity-75">{tab.description}</div>
                    </div>
                  </button>
                );
              })}
            </nav>

            {/* System Info Panel */}
            {systemStatus.data && (
              <div className="mt-6 bg-white rounded-lg border border-gray-200 p-4">
                <h3 className="font-medium text-gray-900 mb-3">System Status</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">RAG Service</span>
                    <span className={clsx(
                      'font-medium',
                      systemStatus.data.rag_service === 'healthy' ? 'text-green-600' : 'text-yellow-600'
                    )}>
                      {systemStatus.data.rag_service}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Vector Store</span>
                    <span className={clsx(
                      'font-medium',
                      systemStatus.data.vector_store?.status === 'healthy' ? 'text-green-600' : 'text-yellow-600'
                    )}>
                      {systemStatus.data.vector_store?.status || 'unknown'}
                    </span>
                  </div>
                  {systemStatus.data.reranking_enabled !== undefined && (
                    <div className="flex justify-between">
                      <span className="text-gray-600">Re-ranking</span>
                      <span className={clsx(
                        'font-medium',
                        systemStatus.data.reranking_enabled ? 'text-green-600' : 'text-gray-600'
                      )}>
                        {systemStatus.data.reranking_enabled ? 'enabled' : 'disabled'}
                      </span>
                    </div>
                  )}
                  {systemStatus.data.rerank_model && (
                    <div className="mt-2 text-xs text-gray-500">
                      Model: {systemStatus.data.rerank_model}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Main Content */}
          <div className="flex-1">
            <div className="bg-white rounded-lg border border-gray-200 h-[calc(100vh-12rem)]">
              {activeTab === 'upload' && (
                <div className="p-6">
                  <div className="mb-6">
                    <h2 className="text-xl font-semibold text-gray-900 mb-2">
                      Upload Documents
                    </h2>
                    <p className="text-gray-600">
                      Add PDF documents to your knowledge base for AI-powered question answering.
                    </p>
                  </div>
                  <DocumentUpload 
                    onUploadComplete={handleUploadComplete}
                    className="max-w-2xl mx-auto"
                  />
                </div>
              )}

              {activeTab === 'chat' && (
                <div className="h-full flex flex-col overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-200 flex-shrink-0">
                    <h2 className="text-xl font-semibold text-gray-900">
                      Chat with Your Documents
                    </h2>
                    <p className="text-gray-600">
                      Ask questions and get answers with citations from your uploaded documents.
                    </p>
                  </div>
                  <div className="flex-1 min-h-0 overflow-hidden">
                    <ChatInterface />
                  </div>
                </div>
              )}

              {activeTab === 'documents' && (
                <div className="p-6">
                  <div className="mb-6">
                    <h2 className="text-xl font-semibold text-gray-900 mb-2">
                      Document Management
                    </h2>
                    <p className="text-gray-600">
                      View and manage your indexed documents. Delete documents you no longer need.
                    </p>
                  </div>
                  <DocumentManager 
                    onDocumentDeleted={() => {
                      // Optionally refresh system status or document count
                      // You could add a callback to update the global document count
                    }}
                  />
                </div>
              )}

              {activeTab === 'settings' && (
                <div className="p-6">
                  <div className="mb-6">
                    <h2 className="text-xl font-semibold text-gray-900 mb-2">
                      Settings
                    </h2>
                    <p className="text-gray-600">
                      Configure your RAG system preferences.
                    </p>
                  </div>
                  
                  <div className="max-w-2xl space-y-6">
                    {/* API Configuration */}
                    <div className="bg-gray-50 rounded-lg p-4">
                      <h3 className="font-medium text-gray-900 mb-3">API Configuration</h3>
                      <div className="grid grid-cols-1 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Backend URL
                          </label>
                          <input
                            type="text"
                            value={settings.apiBaseUrl}
                            onChange={(e) => updateSettings({ apiBaseUrl: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            placeholder="http://localhost:8000"
                          />
                          <p className="text-xs text-gray-500 mt-1">
                            Backend API base URL for the RAG service
                          </p>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Max File Size (MB)
                          </label>
                          <input
                            type="number"
                            value={settings.maxFileSize / (1024 * 1024)}
                            onChange={(e) => updateSettings({ maxFileSize: parseInt(e.target.value) * 1024 * 1024 })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            min="1"
                            max="100"
                          />
                          <p className="text-xs text-gray-500 mt-1">
                            Maximum allowed file size for document uploads
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* User Experience Settings */}
                    <div className="bg-gray-50 rounded-lg p-4">
                      <h3 className="font-medium text-gray-900 mb-3">User Experience</h3>
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <label className="text-sm font-medium text-gray-700">
                              Auto-switch to Chat
                            </label>
                            <p className="text-xs text-gray-500">
                              Automatically switch to chat tab after successful upload
                            </p>
                          </div>
                          <button
                            onClick={() => updateSettings({ autoSwitchToChat: !settings.autoSwitchToChat })}
                            className={clsx(
                              'relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2',
                              settings.autoSwitchToChat ? 'bg-blue-600' : 'bg-gray-200'
                            )}
                          >
                            <span
                              className={clsx(
                                'inline-block h-4 w-4 rounded-full bg-white transition-transform',
                                settings.autoSwitchToChat ? 'translate-x-6' : 'translate-x-1'
                              )}
                            />
                          </button>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Health Check Interval (seconds)
                          </label>
                          <input
                            type="number"
                            value={settings.healthCheckInterval / 1000}
                            onChange={(e) => updateSettings({ healthCheckInterval: parseInt(e.target.value) * 1000 })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            min="5"
                            max="300"
                          />
                          <p className="text-xs text-gray-500 mt-1">
                            How often to check backend system health
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* System Information */}
                    <div className="bg-gray-50 rounded-lg p-4">
                      <h3 className="font-medium text-gray-900 mb-3">System Information</h3>
                      {systemStatus.data ? (
                        <div className="space-y-2 text-sm">
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <span className="text-gray-600">Frontend Version</span>
                              <p className="font-medium">1.0.0</p>
                            </div>
                            <div>
                              <span className="text-gray-600">Last Health Check</span>
                              <p className="font-medium">
                                {new Date(systemStatus.data.timestamp).toLocaleTimeString()}
                              </p>
                            </div>
                          </div>
                          
                          {systemStatus.data.vector_store?.vector_count !== undefined && (
                            <div>
                              <span className="text-gray-600">Indexed Vectors</span>
                              <p className="font-medium">
                                {systemStatus.data.vector_store.vector_count.toLocaleString()}
                              </p>
                            </div>
                          )}
                        </div>
                      ) : (
                        <p className="text-gray-500">System information unavailable</p>
                      )}
                    </div>

                    {/* Usage Tips */}
                    <div className="bg-blue-50 rounded-lg p-4">
                      <h3 className="font-medium text-blue-900 mb-3">💡 Usage Tips</h3>
                      <ul className="space-y-2 text-sm text-blue-800">
                        <li>• Upload high-quality PDFs with selectable text for best results</li>
                        <li>• Ask specific questions to get more precise citations</li>
                        <li>• Use follow-up questions to dive deeper into topics</li>
                        <li>• Citations show page numbers and relevance scores</li>
                        <li>• The system uses semantic chunking and re-ranking for accuracy</li>
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
