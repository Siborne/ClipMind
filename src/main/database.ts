import Database from 'better-sqlite3'
import { app } from 'electron'
import { join } from 'path'
import { existsSync, mkdirSync } from 'fs'

interface ClipboardItem {
  id: string
  content: string
  timestamp: number
  type: 'text' | 'image'
  pinned: boolean
}

class ClipboardDatabase {
  private db: Database.Database | null = null
  private dbPath: string

  constructor() {
    const userDataPath = app.getPath('userData')
    const dbDir = join(userDataPath, 'data')
    
    if (!existsSync(dbDir)) {
      mkdirSync(dbDir, { recursive: true })
    }
    
    this.dbPath = join(dbDir, 'clipboard.db')
  }

  connect() {
    try {
      this.db = new Database(this.dbPath)
      this.db.pragma('journal_mode = WAL')
      this.initializeSchema()
      console.log('Database connected successfully')
    } catch (error) {
      console.error('Failed to connect to database:', error)
      throw error
    }
  }

  private initializeSchema() {
    if (!this.db) return
    
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS clipboard_history (
        id TEXT PRIMARY KEY,
        content TEXT NOT NULL,
        timestamp INTEGER NOT NULL,
        type TEXT NOT NULL,
        pinned INTEGER NOT NULL DEFAULT 0
      )
    `)
    
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_timestamp ON clipboard_history(timestamp DESC)
    `)
    
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_pinned ON clipboard_history(pinned DESC, timestamp DESC)
    `)
    
    // Create settings table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      )
    `)
    
    // Insert default settings if not exists
    this.db.exec(`
      INSERT OR IGNORE INTO settings (key, value) VALUES ('theme', 'light')
    `)
    
    this.db.exec(`
      INSERT OR IGNORE INTO settings (key, value) VALUES ('language', 'zh')
    `)
    
    this.db.exec(`
      INSERT OR IGNORE INTO settings (key, value) VALUES ('fontSize', '14')
    `)
    
    this.db.exec(`
      INSERT OR IGNORE INTO settings (key, value) VALUES ('autoSaveInterval', '3')
    `)
    
    this.db.exec(`
      INSERT OR IGNORE INTO settings (key, value) VALUES ('showLineNumbers', '1')
    `)
    
    this.db.exec(`
      INSERT OR IGNORE INTO settings (key, value) VALUES ('autoComplete', '1')
    `)
    
    this.db.exec(`
      INSERT OR IGNORE INTO settings (key, value) VALUES ('shortcutOpen', 'Ctrl+Shift+V')
    `)
  }

  getAllItems(): ClipboardItem[] {
    if (!this.db) return []
    
    try {
      const stmt = this.db.prepare(`
        SELECT * FROM clipboard_history 
        ORDER BY pinned DESC, timestamp DESC 
        LIMIT 50
      `)
      const rows = stmt.all() as any[]
      return rows.map(row => ({
        id: row.id,
        content: row.content,
        timestamp: row.timestamp,
        type: row.type,
        pinned: row.pinned === 1
      }))
    } catch (error) {
      console.error('Error fetching items:', error)
      return []
    }
  }

  addItem(item: ClipboardItem): boolean {
    if (!this.db) return false
    
    try {
      const stmt = this.db.prepare(`
        INSERT OR REPLACE INTO clipboard_history 
        (id, content, timestamp, type, pinned) 
        VALUES (?, ?, ?, ?, ?)
      `)
      stmt.run(item.id, item.content, item.timestamp, item.type, item.pinned ? 1 : 0)
      
      this.cleanupOldItems()
      return true
    } catch (error) {
      console.error('Error adding item:', error)
      return false
    }
  }

  updatePinStatus(id: string, pinned: boolean): boolean {
    if (!this.db) return false
    
    try {
      const stmt = this.db.prepare(`
        UPDATE clipboard_history 
        SET pinned = ? 
        WHERE id = ?
      `)
      stmt.run(pinned ? 1 : 0, id)
      return true
    } catch (error) {
      console.error('Error updating pin status:', error)
      return false
    }
  }

  deleteItem(id: string): boolean {
    if (!this.db) return false
    
    try {
      const stmt = this.db.prepare(`
        DELETE FROM clipboard_history 
        WHERE id = ?
      `)
      stmt.run(id)
      return true
    } catch (error) {
      console.error('Error deleting item:', error)
      return false
    }
  }

  updateItem(id: string, newContent: string): boolean {
    if (!this.db) return false
    
    try {
      const stmt = this.db.prepare(`
        UPDATE clipboard_history 
        SET content = ?, timestamp = ? 
        WHERE id = ?
      `)
      stmt.run(newContent, Date.now(), id)
      return true
    } catch (error) {
      console.error('Error updating item:', error)
      return false
    }
  }

  clearAll(): boolean {
    if (!this.db) return false
    
    try {
      this.db.prepare('DELETE FROM clipboard_history').run()
      return true
    } catch (error) {
      console.error('Error clearing database:', error)
      return false
    }
  }

  private cleanupOldItems() {
    if (!this.db) return
    
    try {
      const stmt = this.db.prepare(`
        DELETE FROM clipboard_history 
        WHERE id NOT IN (
          SELECT id FROM clipboard_history 
          ORDER BY pinned DESC, timestamp DESC 
          LIMIT 50
        )
      `)
      stmt.run()
    } catch (error) {
      console.error('Error cleaning up old items:', error)
    }
  }

  close() {
    if (this.db) {
      this.db.close()
      this.db = null
      console.log('Database connection closed')
    }
  }
  
  // Settings methods
  getSetting(key: string): string | null {
    if (!this.db) return null
    
    try {
      const stmt = this.db.prepare(`
        SELECT value FROM settings WHERE key = ?
      `)
      const result = stmt.get(key) as any
      return result ? result.value : null
    } catch (error) {
      console.error('Error getting setting:', error)
      return null
    }
  }
  
  setSetting(key: string, value: string): boolean {
    if (!this.db) return false
    
    try {
      const stmt = this.db.prepare(`
        INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)
      `)
      stmt.run(key, value)
      return true
    } catch (error) {
      console.error('Error setting setting:', error)
      return false
    }
  }
  
  getAllSettings(): Record<string, string> {
    if (!this.db) return {}
    
    try {
      const stmt = this.db.prepare(`
        SELECT key, value FROM settings
      `)
      const rows = stmt.all() as any[]
      const settings: Record<string, string> = {}
      rows.forEach(row => {
        settings[row.key] = row.value
      })
      return settings
    } catch (error) {
      console.error('Error getting all settings:', error)
      return {}
    }
  }
  
  resetSettings(): boolean {
    if (!this.db) return false
    
    try {
      this.db.exec(`
        DELETE FROM settings
      `)
      this.initializeSchema() // Recreate default settings
      return true
    } catch (error) {
      console.error('Error resetting settings:', error)
      return false
    }
  }
}

export const clipboardDB = new ClipboardDatabase()
