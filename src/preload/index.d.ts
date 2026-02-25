import { ElectronAPI } from '@electron-toolkit/preload'

declare global {
  interface Window {
    electron: ElectronAPI
    api: {
      clipboard: {
        getHistory: () => Promise<any[]>
        pasteFromHistory: (content: string, type: 'text' | 'image' = 'text') => void
        clearHistory: () => void
        togglePin: (itemId: string) => void
        deleteItem: (itemId: string) => void
        copyToClipboard: (content: string) => void
        updateItem: (itemId: string, newContent: string) => void
      }
      app: {
        toggleWindow: () => void
        updateShortcut: (shortcut: string) => Promise<boolean>
      }
      settings: {
        getAll: () => Promise<Record<string, string>>
        save: (settings: Record<string, string>) => Promise<boolean>
        reset: () => Promise<boolean>
      }
    }
  }
}
