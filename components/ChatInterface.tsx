'use client';

import React, { useState, useRef, useEffect } from 'react';
import { 
  PaperAirplaneIcon, 
  UserIcon, 
  SparklesIcon,
  ClockIcon,
  DocumentTextIcon,
  ExclamationTriangleIcon,
  LinkIcon,
  EyeIcon,
  ChevronDownIcon,
  ChevronUpIcon
} from '@heroicons/react/24/outline';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { chatWithRAG, ChatMessage, Citation, handleAPIError } from '@/lib/api';
import { useMessages, useIsLoading, useAddMessage, useSetIsLoading } from '@/lib/store';
import clsx from 'clsx';

interface ChatInterfaceProps {
  className?: string;
  onNewMessage?: (message: ChatMessage) => void;
}

export default function ChatInterface({ className, onNewMessage }: ChatInterfaceProps) {
  const messages = useMessages();
  const isLoading = useIsLoading();
  const addMessage = useAddMessage();
  const setIsLoading = useSetIsLoading();
  const [input, setInput] = useState('');
  const [collapsedCitations, setCollapsedCitations] = useState<Set<string>>(new Set());
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const toggleCitations = (messageId: string) => {
    setCollapsedCitations(prev => {
      const newSet = new Set(prev);
      if (newSet.has(messageId)) {
        newSet.delete(messageId);
      } else {
        newSet.add(messageId);
      }
      return newSet;
    });
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = {
      id: Date.now().toString(),
      role: 'user' as const,
      content: input.trim(),
      timestamp: new Date()
    };

    addMessage(userMessage);
    const currentInput = input.trim();
    setInput('');
    setIsLoading(true);
    onNewMessage?.(userMessage);

    try {
      const response = await chatWithRAG([
        ...messages.map(m => ({ role: m.role, content: m.content })),
        { role: 'user', content: currentInput }
      ]);

      const assistantMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant' as const,
        content: response.choices[0]?.message.content || 'No response generated',
        timestamp: new Date(),
        citations: response.citations || [],
        processing_time: response.processing_time
      };

      addMessage(assistantMessage);
      onNewMessage?.(assistantMessage);

    } catch (error) {
      const errorMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant' as const,
        content: 'Sorry, I encountered an error processing your request.',
        timestamp: new Date(),
        error: handleAPIError(error)
      };

      addMessage(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const formatCitationText = (text: string, citations: Citation[]) => {
    // Replace citation markers [1], [2], etc. with clickable links
    return text.replace(/\[(\d+)\]/g, (match, num) => {
      const citation = citations.find(c => c.citation_number === parseInt(num));
      if (citation) {
        return `[${num}](#citation-${num})`;
      }
      return match;
    });
  };

  return (
    <div className={clsx('flex flex-col h-full max-h-full', className)}>
      {/* Messages Container */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6 min-h-0 max-h-full">
        {messages.length === 0 ? (
          <div className="text-center py-12">
            <SparklesIcon className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Start a conversation with your documents
            </h3>
            <p className="text-gray-600 max-w-md mx-auto">
              Ask questions about your uploaded documents and get answers with citations 
              to verify the information.
            </p>
            
            {/* Example questions */}
            <div className="mt-6 space-y-2">
              <p className="text-sm font-medium text-gray-700">Try asking:</p>
              <div className="flex flex-wrap gap-2 justify-center">
                {[
                  "What is the main topic?",
                  "Summarize the key findings",
                  "What are the conclusions?"
                ].map((example) => (
                  <button
                    key={example}
                    onClick={() => setInput(example)}
                    className="px-3 py-1 text-sm bg-gray-100 hover:bg-gray-200 rounded-full transition-colors"
                  >
                    {example}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={clsx(
                'flex',
                message.role === 'user' ? 'justify-end' : 'justify-start'
              )}
            >
              <div
                className={clsx(
                  'w-full max-w-4xl flex gap-3',
                  message.role === 'user' ? 'flex-row-reverse' : 'flex-row'
                )}
                style={{ maxWidth: '100%', overflow: 'hidden' }}
              >
                {/* Avatar */}
                <div className={clsx(
                  'w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0',
                  message.role === 'user' 
                    ? 'bg-blue-500' 
                    : message.error 
                      ? 'bg-red-500' 
                      : 'bg-gray-800'
                )}>
                  {message.role === 'user' ? (
                    <UserIcon className="w-5 h-5 text-white" />
                  ) : (
                    <SparklesIcon className="w-5 h-5 text-white" />
                  )}
                </div>

                {/* Message Content */}
                <div className={clsx(
                  'flex-1 min-w-0 max-w-none overflow-hidden',
                  message.role === 'user' ? 'text-right' : 'text-left'
                )}
                style={{ 
                  wordBreak: 'break-word', 
                  overflowWrap: 'break-word',
                  maxWidth: '100%',
                  minWidth: 0
                }}>
                  <div className={clsx(
                    'block p-3 rounded-lg w-full',
                    message.role === 'user'
                      ? 'bg-blue-500 text-white'
                      : message.error
                        ? 'bg-red-50 border border-red-200'
                        : 'bg-white border border-gray-200 shadow-sm'
                  )}>
                    {message.role === 'assistant' && !message.error ? (
                      <div 
                        className="overflow-hidden"
                        style={{ wordBreak: 'break-word', overflowWrap: 'break-word', maxWidth: '100%' }}
                      >
                        <ReactMarkdown
                          remarkPlugins={[remarkGfm]}
                          className="prose prose-sm max-w-none prose-a:text-blue-600 break-words overflow-wrap-anywhere word-break-break-all hyphens-auto text-wrap-balance"
                          style={{ wordBreak: 'break-word', overflowWrap: 'break-word' }}
                          components={{
                            // Custom link renderer for citations
                            a: ({ href, children }) => {
                              if (href?.startsWith('#citation-')) {
                                const citationNum = href.replace('#citation-', '');
                                return (
                                  <a
                                    href={href}
                                    className="text-blue-600 hover:text-blue-800 font-medium break-words"
                                    style={{ wordBreak: 'break-word', overflowWrap: 'break-word' }}
                                    onClick={(e) => {
                                      e.preventDefault();
                                      document.getElementById(`citation-${citationNum}`)?.scrollIntoView({ behavior: 'smooth' });
                                    }}
                                  >
                                    {children}
                                  </a>
                                );
                              }
                              return <a href={href} target="_blank" rel="noopener noreferrer" className="break-words" style={{ wordBreak: 'break-word', overflowWrap: 'break-word' }}>{children}</a>;
                            },
                            // Force break long text nodes
                            p: ({ children }) => (
                              <p className="break-words" style={{ wordBreak: 'break-word', overflowWrap: 'break-word' }}>
                                {children}
                              </p>
                            ),
                            // Handle code blocks
                            code: ({ children }) => (
                              <code className="break-words" style={{ wordBreak: 'break-word', overflowWrap: 'break-word' }}>
                                {children}
                              </code>
                            ),
                            pre: ({ children }) => (
                              <pre className="overflow-x-auto max-w-full" style={{ wordBreak: 'break-word', overflowWrap: 'break-word' }}>
                                {children}
                              </pre>
                            )
                          }}
                        >
                          {message.citations?.length ? 
                            formatCitationText(message.content, message.citations) : 
                            message.content
                          }
                        </ReactMarkdown>
                      </div>
                    ) : (
                      <p className="text-sm whitespace-pre-wrap break-words overflow-wrap-anywhere" style={{ wordBreak: 'break-word', overflowWrap: 'break-word' }}>
                        {message.content}
                      </p>
                    )}

                    {/* Error display */}
                    {message.error && (
                      <div className="mt-2 p-2 bg-red-100 border border-red-200 rounded text-red-700 text-xs">
                        <ExclamationTriangleIcon className="w-4 h-4 inline mr-1" />
                        {message.error}
                      </div>
                    )}
                  </div>

                  {/* Message metadata */}
                  <div className={clsx(
                    'mt-1 text-xs text-gray-500 flex items-center gap-2',
                    message.role === 'user' ? 'justify-end' : 'justify-start'
                  )}>
                    <ClockIcon className="w-3 h-3" />
                    <span>{message.timestamp.toLocaleTimeString()}</span>
                    {message.processing_time && (
                      <span>• {message.processing_time.toFixed(2)}s</span>
                    )}
                    {message.citations?.length && (
                      <span>• {message.citations.length} citations</span>
                    )}
                  </div>

                  {/* Citations */}
                  {message.citations && message.citations.length > 0 && (
                    <div className="mt-4">
                      <button
                        onClick={() => toggleCitations(message.id)}
                        className="flex items-center gap-2 text-sm font-medium text-gray-900 hover:text-blue-600 transition-colors p-2 rounded-md hover:bg-gray-50"
                      >
                        <DocumentTextIcon className="w-4 h-4" />
                        Sources ({message.citations.length})
                        {collapsedCitations.has(message.id) ? (
                          <ChevronDownIcon className="w-4 h-4" />
                        ) : (
                          <ChevronUpIcon className="w-4 h-4" />
                        )}
                      </button>
                      
                      {!collapsedCitations.has(message.id) && (
                        <div className="mt-3 space-y-3 max-h-96 overflow-y-auto">
                      {message.citations.map((citation) => {
                        const handleViewPDF = () => {
                          // For now, we'll create a simple PDF URL with page fragment
                          // In a real implementation, you'd serve PDFs from your backend
                          const pdfUrl = `/api/pdf/${citation.source_metadata.filename}#page=${citation.source_metadata.page_number}`;
                          window.open(pdfUrl, '_blank');
                        };

                        return (
                          <div
                            key={citation.citation_number}
                            id={`citation-${citation.citation_number}`}
                            className="group bg-gradient-to-r from-gray-50 to-blue-50 border border-gray-200 hover:border-blue-300 rounded-xl p-4 text-sm scroll-mt-4 transition-all duration-200 hover:shadow-md"
                          >
                            <div className="flex items-start gap-3">
                              <span className="inline-flex items-center justify-center w-7 h-7 bg-gradient-to-r from-blue-500 to-blue-600 text-white text-xs font-bold rounded-full flex-shrink-0 shadow-sm">
                                {citation.citation_number}
                              </span>
                              <div className="flex-1 min-w-0">
                                <p className="text-gray-800 mb-3 leading-relaxed font-medium">
                                  {citation.text_snippet}
                                </p>
                                
                                {/* Enhanced metadata section */}
                                <div className="flex flex-wrap items-center gap-2 mb-3">
                                  {citation.source_metadata.filename && (
                                    <span className="inline-flex items-center gap-1 bg-white px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-medium">
                                      <DocumentTextIcon className="w-3 h-3 text-gray-500" />
                                      {citation.source_metadata.filename}
                                    </span>
                                  )}
                                  {citation.source_metadata.page_number && (
                                    <span className="inline-flex items-center gap-1 bg-blue-50 px-3 py-1.5 rounded-lg border border-blue-200 text-xs font-medium text-blue-700">
                                      📄 Page {citation.source_metadata.page_number}
                                    </span>
                                  )}
                                  {citation.score && (
                                    <span className="inline-flex items-center gap-1 bg-green-50 px-3 py-1.5 rounded-lg border border-green-200 text-xs font-medium text-green-700">
                                      🎯 {(citation.score * 100).toFixed(1)}% match
                                    </span>
                                  )}
                                </div>

                                {/* Action buttons */}
                                <div className="flex items-center gap-2 opacity-70 group-hover:opacity-100 transition-opacity">
                                  <button
                                    onClick={handleViewPDF}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-500 hover:bg-blue-600 text-white text-xs font-medium rounded-lg transition-colors shadow-sm hover:shadow"
                                  >
                                    <EyeIcon className="w-3 h-3" />
                                    View in PDF
                                  </button>
                                  <button
                                    onClick={() => {
                                      const citationText = `"${citation.text_snippet}" - ${citation.source_metadata.filename}, Page ${citation.source_metadata.page_number}`;
                                      navigator.clipboard.writeText(citationText);
                                      // You could add a toast notification here
                                    }}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-medium rounded-lg transition-colors"
                                  >
                                    <LinkIcon className="w-3 h-3" />
                                    Copy Citation
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        )}

        {/* Loading indicator */}
        {isLoading && (
          <div className="flex justify-start">
            <div className="max-w-3xl flex gap-3">
              <div className="w-8 h-8 rounded-full bg-gray-800 flex items-center justify-center flex-shrink-0">
                <SparklesIcon className="w-5 h-5 text-white animate-pulse" />
              </div>
              <div className="bg-white border border-gray-200 shadow-sm rounded-lg p-3">
                <div className="flex items-center space-x-2">
                  <div className="flex space-x-1">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                  </div>
                  <span className="text-sm text-gray-600">Searching documents and generating response...</span>
                </div>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="border-t border-gray-200 p-4 flex-shrink-0">
        <div className="flex gap-3">
          <div className="flex-1">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Ask a question about your documents..."
              disabled={isLoading}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
            />
          </div>
          <button
            onClick={sendMessage}
            disabled={!input.trim() || isLoading}
            className="px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
          >
            <PaperAirplaneIcon className="w-5 h-5" />
            Send
          </button>
        </div>
        
        <p className="mt-2 text-xs text-gray-500">
          Press Enter to send • Citations will be provided for all answers
        </p>
      </div>
    </div>
  );
}