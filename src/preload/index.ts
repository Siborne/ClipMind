import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

// Custom APIs for renderer
const api = {
  clipboard: {
    getHistory: (): Promise<any[]> => {
      return new Promise((resolve) => {
        ipcRenderer.once('clipboard:history', (_, history) => {
          resolve(history)
        })
        ipcRenderer.send('clipboard:getHistory')
      })
    },
    pasteFromHistory: (content: string, type: 'text' | 'image' = 'text') => {
      ipcRenderer.send('clipboard:pasteFromHistory', content, type)
    },
    clearHistory: () => {
      ipcRenderer.send('clipboard:clearHistory')
    },
    togglePin: (itemId: string) => {
      ipcRenderer.send('clipboard:togglePin', itemId)
    },
    deleteItem: (itemId: string) => {
      ipcRenderer.send('clipboard:deleteItem', itemId)
    },
    copyToClipboard: (content: string) => {
      ipcRenderer.send('clipboard:copyToClipboard', content)
    },
    updateItem: (itemId: string, newContent: string) => {
      ipcRenderer.send('clipboard:updateItem', itemId, newContent)
    }
  },
  app: {
    toggleWindow: () => {
      ipcRenderer.send('app:toggleWindow')
    },
    updateShortcut: (shortcut: string): Promise<boolean> => {
      return new Promise((resolve) => {
        ipcRenderer.once('app:updateShortcut:response', (_, success) => {
          resolve(success)
        })
        ipcRenderer.send('app:updateShortcut', shortcut)
      })
    }
  },
  settings: {
    getAll: (): Promise<Record<string, string>> => {
      return new Promise((resolve) => {
        ipcRenderer.once('settings:getAll:response', (_, settings) => {
          resolve(settings)
        })
        ipcRenderer.send('settings:getAll')
      })
    },
    save: (settings: Record<string, string>): Promise<boolean> => {
      return new Promise((resolve) => {
        ipcRenderer.once('settings:save:response', (_, success) => {
          resolve(success)
        })
        ipcRenderer.send('settings:save', settings)
      })
    },
    reset: (): Promise<boolean> => {
      return new Promise((resolve) => {
        ipcRenderer.once('settings:reset:response', (_, success) => {
          resolve(success)
        })
        ipcRenderer.send('settings:reset')
      })
    }
  }
}

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.api = api
}
