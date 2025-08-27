/**
 * Zustand store for ValuWiki application state management
 */
import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import { HealthResponse, ChatMessage, IngestResponse, Citation } from './api';

// Application state types
export interface SystemStatus {
  status: 'checking' | 'healthy' | 'degraded' | 'error';
  data?: HealthResponse;
  error?: string;
  lastChecked?: Date;
}

export interface AppSettings {
  apiBaseUrl: string;
  maxFileSize: number;
  autoSwitchToChat: boolean;
  healthCheckInterval: number;
}

export interface AppState {
  // System status
  systemStatus: SystemStatus;
  
  // UI state
  activeTab: 'upload' | 'chat' | 'documents' | 'settings';
  documentCount: number;
  
  // Chat state
  messages: Array<{
    id: string;
    role: 'user' | 'assistant';
    content: string;
    timestamp: Date;
    processing_time?: number;
    citations?: Citation[];
    error?: string;
  }>;
  isLoading: boolean;
  
  // Settings
  settings: AppSettings;
  
  // Actions
  setSystemStatus: (status: SystemStatus) => void;
  setActiveTab: (tab: 'upload' | 'chat' | 'documents' | 'settings') => void;
  incrementDocumentCount: () => void;
  addMessage: (message: {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    timestamp: Date;
    processing_time?: number;
    citations?: Citation[];
    error?: string;
  }) => void;
  clearMessages: () => void;
  setIsLoading: (loading: boolean) => void;
  updateSettings: (settings: Partial<AppSettings>) => void;
  handleUploadComplete: (result: IngestResponse) => void;
}

// Default settings
const defaultSettings: AppSettings = {
  apiBaseUrl: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000',
  maxFileSize: 50 * 1024 * 1024, // 50MB
  autoSwitchToChat: true,
  healthCheckInterval: 30000, // 30 seconds
};

// Create the store
export const useAppStore = create<AppState>()(
  devtools(
    persist(
      (set, get) => ({
        // Initial state
        systemStatus: { status: 'checking' },
        activeTab: 'upload',
        documentCount: 0,
        messages: [],
        isLoading: false,
        settings: defaultSettings,

        // Actions
        setSystemStatus: (status) => {
          set({ systemStatus: { ...status, lastChecked: new Date() } }, false, 'setSystemStatus');
        },

        setActiveTab: (tab) => {
          set({ activeTab: tab }, false, 'setActiveTab');
        },

        incrementDocumentCount: () => {
          set((state) => ({ documentCount: state.documentCount + 1 }), false, 'incrementDocumentCount');
        },

        addMessage: (message) => {
          set((state) => ({ 
            messages: [...state.messages, message] 
          }), false, 'addMessage');
        },

        clearMessages: () => {
          set({ messages: [] }, false, 'clearMessages');
        },

        setIsLoading: (loading) => {
          set({ isLoading: loading }, false, 'setIsLoading');
        },

        updateSettings: (newSettings) => {
          set((state) => ({
            settings: { ...state.settings, ...newSettings }
          }), false, 'updateSettings');
        },

        handleUploadComplete: (result) => {
          if (result.success) {
            get().incrementDocumentCount();
            
            // Auto-switch to chat tab if enabled
            if (get().settings.autoSwitchToChat) {
              setTimeout(() => {
                get().setActiveTab('chat');
              }, 1500);
            }
          }
        },
      }),
      {
        name: 'valuwiki-app-state',
        // Only persist settings and non-sensitive state
        partialize: (state) => ({
          settings: state.settings,
          documentCount: state.documentCount,
          activeTab: state.activeTab,
        }),
      }
    ),
    {
      name: 'valuwiki-store',
    }
  )
);

// Selectors for common state access patterns
export const useSystemStatus = () => useAppStore((state) => state.systemStatus);
export const useActiveTab = () => useAppStore((state) => state.activeTab);
export const useDocumentCount = () => useAppStore((state) => state.documentCount);
export const useMessages = () => useAppStore((state) => state.messages);
export const useIsLoading = () => useAppStore((state) => state.isLoading);
export const useSettings = () => useAppStore((state) => state.settings);

// Individual action selectors to avoid re-render issues
export const useSetSystemStatus = () => useAppStore((state) => state.setSystemStatus);
export const useSetActiveTab = () => useAppStore((state) => state.setActiveTab);
export const useIncrementDocumentCount = () => useAppStore((state) => state.incrementDocumentCount);
export const useAddMessage = () => useAppStore((state) => state.addMessage);
export const useClearMessages = () => useAppStore((state) => state.clearMessages);
export const useSetIsLoading = () => useAppStore((state) => state.setIsLoading);
export const useUpdateSettings = () => useAppStore((state) => state.updateSettings);
export const useHandleUploadComplete = () => useAppStore((state) => state.handleUploadComplete);