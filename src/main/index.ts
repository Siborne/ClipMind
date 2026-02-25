import { app, BrowserWindow, ipcMain, clipboard, globalShortcut, Tray, Menu, nativeImage } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import { clipboardDB } from './database'

// Types
interface ClipboardItem {
  id: string
  content: string
  timestamp: number
  type: 'text' | 'image'
  pinned: boolean
}

// Global variables
let mainWindow: BrowserWindow | null = null
let tray: Tray | null = null
let clipboardHistory: ClipboardItem[] = []
let lastClipboardContent: string = ''
let lastClipboardImage: string = ''
let clipboardTimer: NodeJS.Timeout | null = null
let isAppVisible: boolean = false
let isPastingFromHistory: boolean = false

// Window position storage
let windowPosition: { x: number; y: number } | null = null

// Clipboard monitoring system with smart polling
let pollingInterval = 500 // Initial interval in ms
let lastActivityTime = Date.now()

// Global shortcut storage
let currentShortcut = 'CommandOrControl+Shift+V'

function startClipboardMonitor() {
  // Clear any existing timer
  if (clipboardTimer) {
    clearInterval(clipboardTimer)
  }

  // Start new timer with adaptive interval
  clipboardTimer = setInterval(() => {
    try {
      // Check clipboard formats first
      const formats = clipboard.availableFormats()
      
      // Handle image data
      if (formats.includes('image/png') || formats.includes('image/jpeg') || formats.includes('image/gif')) {
        try {
          // Skip processing if we're currently pasting from history
          if (isPastingFromHistory) {
            return
          }
          
          // Get image data as nativeImage
          const image = clipboard.readImage()
          
          // Check if image is valid
          if (!image.isEmpty()) {
            // Convert image to base64 for storage and comparison
            const imageData = image.toDataURL()
            
            // Only process if image data has changed
            if (imageData !== lastClipboardImage) {
              // Update last activity time
              lastActivityTime = Date.now()
              
              // Reset to fast polling when activity is detected
              if (pollingInterval !== 500) {
                pollingInterval = 500
                restartClipboardMonitor()
              }
              
              // Create new clipboard item for image
              const newItem: ClipboardItem = {
                id: Date.now().toString(),
                content: imageData,
                timestamp: Date.now(),
                type: 'image',
                pinned: false
              }
              
              // Add to database
              clipboardDB.addItem(newItem)
              
              // Update in-memory history
              clipboardHistory.unshift(newItem)
              
              // Keep in-memory history limited to 50 items
              if (clipboardHistory.length > 50) {
                clipboardHistory = clipboardHistory.slice(0, 50)
              }
              
              // Send new content to renderer process
              if (mainWindow && mainWindow.webContents) {
                mainWindow.webContents.send('clipboard:updated', clipboardHistory)
              }
              
              // Update last clipboard image
              lastClipboardImage = imageData
            }
          }
        } catch (error) {
          console.error('Error handling image clipboard data:', error)
        }
        return
      }
      
      // Only process if text format is available
      if (!formats.includes('text/plain') && !formats.includes('text/html')) {
        return
      }
      
      const currentContent = clipboard.readText()
      
      // Content comparison algorithm to detect changes
      if (currentContent !== lastClipboardContent && currentContent.trim() !== '') {
        // Update last activity time
        lastActivityTime = Date.now()
        
        // Reset to fast polling when activity is detected
        if (pollingInterval !== 500) {
          pollingInterval = 500
          restartClipboardMonitor()
        }
        
        // Debounce logic - avoid duplicate triggers
        setTimeout(() => {
          const finalContent = clipboard.readText()
          if (finalContent === currentContent) {
            addToClipboardHistory(finalContent)
            lastClipboardContent = finalContent
            
            // Send new content to renderer process
            if (mainWindow && mainWindow.webContents) {
              mainWindow.webContents.send('clipboard:updated', clipboardHistory)
            }
          }
        }, 100) // Small debounce delay
      } else {
        // Adaptive polling - slow down if no activity
        const now = Date.now()
        if (now - lastActivityTime > 30000) { // 30 seconds of inactivity
          if (pollingInterval < 2000) { // Max interval: 2 seconds
            pollingInterval = 2000
            restartClipboardMonitor()
          }
        } else if (now - lastActivityTime > 10000) { // 10 seconds of inactivity
          if (pollingInterval < 1000) { // Medium interval: 1 second
            pollingInterval = 1000
            restartClipboardMonitor()
          }
        }
      }
    } catch (error) {
      console.error('Error monitoring clipboard:', error)
      // Add error logging
      if (process.env.NODE_ENV === 'development') {
        console.log('Clipboard monitoring error details:', error)
      }
    }
  }, pollingInterval)
}

// Restart clipboard monitor with new interval
function restartClipboardMonitor() {
  if (clipboardTimer) {
    clearInterval(clipboardTimer)
    clipboardTimer = null
  }
  startClipboardMonitor()
}

// Add item to clipboard history
function addToClipboardHistory(content: string) {
  const newItem: ClipboardItem = {
    id: Date.now().toString(),
    content,
    timestamp: Date.now(),
    type: 'text',
    pinned: false
  }

  // Add to database
  clipboardDB.addItem(newItem)
  
  // Update in-memory history
  clipboardHistory.unshift(newItem)
  
  // Keep in-memory history limited to 50 items
  if (clipboardHistory.length > 50) {
    clipboardHistory = clipboardHistory.slice(0, 50)
  }
}

// Create the main window
function createWindow(): void {
  // Create the browser window
  mainWindow = new BrowserWindow({
    width: 400,
    height: 650,
    minHeight: 650,
    maxHeight: 800,
    show: false,
    frame: false,
    autoHideMenuBar: true,
    transparent: true,
    resizable: true,
    backgroundColor: '#00000000',
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  // Set window to adjust size based on content
  mainWindow.on('ready-to-show', () => {
    if (mainWindow) {
      // Let content determine the initial height
      mainWindow.setSize(400, 650)
    }
  })

  // Set window position
  setWindowPosition()

  // Open dev tools in development mode
  if (is.dev) {
    mainWindow.webContents.openDevTools()
  }

  // HMR for renderer base on electron-vite cli
  // Load the remote URL for development or the local html file for production
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }

  // Save window position when moved
  mainWindow.on('move', () => {
    if (mainWindow) {
      const position = mainWindow.getPosition()
      windowPosition = { x: position[0], y: position[1] }
    }
  })

  // Handle window close
  mainWindow.on('closed', () => {
    mainWindow = null
  })

  // Handle focus loss
  mainWindow.on('blur', () => {
    if (!mainWindow) return
    mainWindow.hide()
    isAppVisible = false
  })
}

// Set window position (bottom right by default)
function setWindowPosition() {
  if (!mainWindow) return

  if (windowPosition) {
    // Use saved position
    mainWindow.setPosition(windowPosition.x, windowPosition.y)
  } else {
    // Set default position: bottom right
    const { screen } = require('electron')
    const primaryDisplay = screen.getPrimaryDisplay()
    const { width, height } = primaryDisplay.workAreaSize
    const windowWidth = 400
    const windowHeight = 500
    const x = width - windowWidth - 20 // 20px margin from right
    const y = height - windowHeight - 20 // 20px margin from bottom
    mainWindow.setPosition(x, y)
    windowPosition = { x, y }
  }
}

// Toggle window visibility
function toggleWindow() {
  if (!mainWindow) {
    createWindow()
    return // Wait for window to be created
  }

  if (isAppVisible) {
    mainWindow.hide()
    isAppVisible = false
  } else {
    // Show window with animation
    mainWindow.show()
    mainWindow.focus()
    isAppVisible = true
  }
}

// Setup global shortcuts
function setupGlobalShortcuts() {
  // Register default shortcut
  registerShortcut(currentShortcut)
}

// Register a specific shortcut
function registerShortcut(shortcut: string): boolean {
  // Unregister existing shortcut if any
  if (currentShortcut) {
    globalShortcut.unregister(currentShortcut)
  }
  
  // Register new shortcut
  const success = globalShortcut.register(shortcut, toggleWindow)
  
  if (success) {
    currentShortcut = shortcut
    console.log(`Global shortcut ${shortcut} registered successfully`)
  } else {
    console.error(`Failed to register global shortcut ${shortcut}. It may be already in use.`)
    // Re-register the old shortcut if new one failed
    if (currentShortcut && currentShortcut !== shortcut) {
      globalShortcut.register(currentShortcut, toggleWindow)
    }
  }
  
  return success
}

// Update global shortcut
function updateShortcut(newShortcut: string): boolean {
  return registerShortcut(newShortcut)
}

// Setup system tray
function setupSystemTray() {
  try {
    // Create tray icon
    const trayIcon = nativeImage.createFromPath(join(__dirname, '../../resources/icon.png'))
    tray = new Tray(trayIcon)

    // Create context menu
    const contextMenu = Menu.buildFromTemplate([
      {
        label: 'Show Clipboard',
        click: toggleWindow
      },
      {
        label: 'Clear Clipboard History',
        click: () => {
          clipboardHistory = []
          if (mainWindow && mainWindow.webContents) {
            mainWindow.webContents.send('clipboard:updated', clipboardHistory)
          }
        }
      },
      {
        label: 'Quit',
        click: () => {
          app.quit()
        }
      }
    ])

    // Set tray properties
    tray.setToolTip('ClipMind - Clipboard Manager')
    tray.setContextMenu(contextMenu)
    tray.on('click', toggleWindow)
  } catch (error) {
    console.error('Error setting up system tray:', error)
  }
}

// One-click paste functionality
function pasteFromHistory(content: string, type: 'text' | 'image' = 'text') {
  try {
    // Set flag to prevent clipboard monitor from recording this as new content
    isPastingFromHistory = true
    
    // Write content to clipboard based on type
    if (type === 'image') {
      // For image content, try to convert from base64 and write as image
      try {
        // Check if content is a base64 data URL
        if (content.startsWith('data:image/')) {
          // Create nativeImage from base64
          const image = nativeImage.createFromDataURL(content)
          if (!image.isEmpty()) {
            clipboard.writeImage(image)
            // Update last clipboard image to prevent duplicate recording
            lastClipboardImage = content
            console.log('Image pasted to clipboard')
          }
        }
      } catch (imageError) {
        console.error('Error pasting image:', imageError)
        // Fallback to writing as text if image processing fails
        clipboard.writeText(content)
      }
    } else {
      // For text content, write as text
      clipboard.writeText(content)
      // Update last clipboard content to prevent duplicate recording
      lastClipboardContent = content
      console.log('Text pasted to clipboard:', content)
    }
    
    // Alternative approach: window focus and simulate paste
    if (mainWindow) {
      // Hide the window first
      mainWindow.hide()
      isAppVisible = false
      
      // Give system time to switch focus
      setTimeout(() => {
        // TODO: Implement alternative paste method if needed
      }, 100)
    }
    
    // Clear the flag after a short delay to ensure clipboard monitor doesn't record this
    setTimeout(() => {
      isPastingFromHistory = false
    }, 500)
  } catch (error) {
    console.error('Error pasting from history:', error)
    // Clear flag on error
    isPastingFromHistory = false
  }
}

// IPC handlers
function setupIpcHandlers() {
  // Get clipboard history
  ipcMain.on('clipboard:getHistory', (event) => {
    event.reply('clipboard:history', clipboardHistory)
  })

  // Paste from history
  ipcMain.on('clipboard:pasteFromHistory', (_, content: string, type: 'text' | 'image' = 'text') => {
    pasteFromHistory(content, type)
  })

  // Clear clipboard history
  ipcMain.on('clipboard:clearHistory', () => {
    clipboardDB.clearAll()
    clipboardHistory = []
    if (mainWindow && mainWindow.webContents) {
      mainWindow.webContents.send('clipboard:updated', clipboardHistory)
    }
  })

  // Toggle pin status of clipboard item
  ipcMain.on('clipboard:togglePin', (_, itemId: string) => {
    const itemIndex = clipboardHistory.findIndex(item => item.id === itemId)
    if (itemIndex !== -1) {
      clipboardHistory[itemIndex].pinned = !clipboardHistory[itemIndex].pinned
      clipboardDB.updatePinStatus(itemId, clipboardHistory[itemIndex].pinned)
      // Reorder history: pinned items first
      clipboardHistory.sort((a, b) => {
        if (a.pinned && !b.pinned) return -1
        if (!a.pinned && b.pinned) return 1
        return 0
      })
      if (mainWindow && mainWindow.webContents) {
        mainWindow.webContents.send('clipboard:updated', clipboardHistory)
      }
    }
  })

  // Delete individual clipboard item
  ipcMain.on('clipboard:deleteItem', (_, itemId: string) => {
    clipboardDB.deleteItem(itemId)
    clipboardHistory = clipboardHistory.filter(item => item.id !== itemId)
    if (mainWindow && mainWindow.webContents) {
      mainWindow.webContents.send('clipboard:updated', clipboardHistory)
    }
  })

  // Copy to clipboard without pasting
  ipcMain.on('clipboard:copyToClipboard', (_, content: string) => {
    clipboard.writeText(content)
  })

  // Update clipboard item content
  ipcMain.on('clipboard:updateItem', (_, itemId: string, newContent: string) => {
    try {
      // Update in-memory history
      const itemIndex = clipboardHistory.findIndex(item => item.id === itemId)
      if (itemIndex !== -1) {
        clipboardHistory[itemIndex].content = newContent
        clipboardHistory[itemIndex].timestamp = Date.now()
        
        // Update in database
        clipboardDB.updateItem(itemId, newContent)
        
        // Send updated history to renderer
        if (mainWindow && mainWindow.webContents) {
          mainWindow.webContents.send('clipboard:updated', clipboardHistory)
        }
      }
    } catch (error) {
      console.error('Error updating clipboard item:', error)
    }
  })

  // Settings IPC handlers
  ipcMain.on('settings:getAll', (event) => {
    try {
      const settings = clipboardDB.getAllSettings()
      event.reply('settings:getAll:response', settings)
    } catch (error) {
      console.error('Error getting settings:', error)
      event.reply('settings:getAll:response', {})
    }
  })

  ipcMain.on('settings:save', (event, settings) => {
    try {
      let success = true
      for (const [key, value] of Object.entries(settings)) {
        if (!clipboardDB.setSetting(key, String(value))) {
          success = false
          break
        }
      }
      event.reply('settings:save:response', success)
    } catch (error) {
      console.error('Error saving settings:', error)
      event.reply('settings:save:response', false)
    }
  })

  ipcMain.on('settings:reset', (event) => {
    try {
      const success = clipboardDB.resetSettings()
      event.reply('settings:reset:response', success)
    } catch (error) {
      console.error('Error resetting settings:', error)
      event.reply('settings:reset:response', false)
    }
  })

  // Update global shortcut
  ipcMain.on('app:updateShortcut', (event, shortcut: string) => {
    try {
      const success = updateShortcut(shortcut)
      event.reply('app:updateShortcut:response', success)
    } catch (error) {
      console.error('Error updating shortcut:', error)
      event.reply('app:updateShortcut:response', false)
    }
  })

  // Toggle window
  ipcMain.on('app:toggleWindow', toggleWindow)
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
app.whenReady().then(() => {
  // Set app user model id for windows
  electronApp.setAppUserModelId('com.electron')

  // Initialize database
  clipboardDB.connect()
  
  // Load history from database
  clipboardHistory = clipboardDB.getAllItems()

  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // Setup IPC handlers
  setupIpcHandlers()

  // Setup global shortcuts
  setupGlobalShortcuts()

  // Setup system tray
  setupSystemTray()

  // Start clipboard monitoring
  startClipboardMonitor()

  // Create window (initially hidden)
  createWindow()

  // Handle app activation (macOS)
  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

// Quit when all windows are closed, except on macOS
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// Cleanup on app quit
app.on('will-quit', () => {
  // Unregister all global shortcuts
  globalShortcut.unregisterAll()
  
  // Clear clipboard timer
  if (clipboardTimer) {
    clearInterval(clipboardTimer)
  }
})

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and require them here.
