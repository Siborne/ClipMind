<template>
  <div 
    class="clipboard-manager"
    :class="{ 'dark-theme': settings.theme === 'dark' }"
    :data-font-size="fontSize"
  >
    <!-- Header -->
    <div class="header">
      <div class="header-content">
        <h1>{{ showSettings ? t.settings : t.appTitle }}</h1>
        <button 
          class="settings-btn" 
          @click="toggleSettings"
          :title="showSettings ? t.back : t.settingsBtn"
        >
          {{ showSettings ? '←' : '⚙️' }}
        </button>
      </div>
    </div>
    
    <!-- Main Content -->
    <div v-if="!showSettings" class="main-content">
      <!-- Search Bar -->
      <div class="search-bar">
        <input
          id="search-input"
          v-model="searchQuery"
          @input="updateFilteredHistory"
          type="text"
          :placeholder="t.searchPlaceholder"
          class="search-input"
        />
      </div>
      
      <!-- History List -->
      <div class="history-list">
        <div v-if="isLoading" class="loading">
          {{ t.loading }}
        </div>
        <div v-else-if="filteredHistory.length === 0" class="empty-state">
          <p>{{ searchQuery ? t.noResults : t.emptyHistory }}</p>
          <p class="hint">{{ t.emptyHint }}</p>
        </div>
        <div
          v-for="(item, index) in filteredHistory"
          :key="item.id"
          class="history-item"
          :class="{ 
            'pinned': item.pinned, 
            'selected': index === selectedIndex,
            'deleting': deletingItem === item.id
          }"
        >
          <div class="item-content" @click="pasteFromHistory(item.content, item.type)">
            <!-- Text content -->
            <div v-if="item.type === 'text'" class="content-text">{{ item.content }}</div>
            
            <!-- Image content -->
            <div v-else-if="item.type === 'image'" class="content-image">
              <img :src="item.content" alt="Clipboard image" class="image-thumbnail" />
            </div>
            
            <div class="item-meta">
              <span class="timestamp">{{ formatTimestamp(item.timestamp) }}</span>
              <span class="type" :class="`type-${item.type}-type`">
                <span class="type-icon">{{ getTypeIcon(item.type) }}</span>
                <span class="type-label">{{ getTypeText(item.type) }}</span>
              </span>
            </div>
          </div>
          <div class="item-actions">
            <button 
              class="action-btn edit-btn" 
              v-if="item.type === 'text'"
              @click.stop="startEdit(item)"
              :title="t.edit"
            >
              ✏️
            </button>
            <button 
              class="action-btn copy-btn" 
              @click.stop="copyToClipboard(item.content)"
              :title="t.copy"
            >
              📋
            </button>
            <button 
              class="action-btn pin-btn" 
              @click.stop="togglePin(item.id)"
              :title="item.pinned ? t.unpin : t.pin"
            >
              {{ item.pinned ? '📌' : '📎' }}
            </button>
            <button 
              class="action-btn delete-btn" 
              @click.stop="deleteItem(item.id)"
              :disabled="deletingItem === item.id"
              :title="t.delete"
            >
              🗑️
            </button>
          </div>
        </div>
      </div>
      
      <!-- Footer -->
      <div class="footer">
        <p class="shortcut-hint">{{ t.shortcutHint }}</p>
        <div class="footer-actions">
          <button class="clear-btn" @click="clearHistory" :title="t.clearHistory">
            {{ t.clearHistory }}
          </button>
        </div>
      </div>
    </div>
    
    <!-- Settings Content -->
    <div v-else class="settings-content-wrapper">
      <div class="settings-content">
        <!-- Keyboard Shortcuts -->
        <div class="settings-section">
          <h3>{{ t.keyboardShortcuts }}</h3>
          <div class="setting-item">
            <label>{{ t.openClosePanel }}</label>
            <input 
              type="text" 
              class="shortcut-input"
              v-model="tempSettings.shortcutOpen"
            />
            <button class="reset-btn" @click="resetShortcut">{{ t.resetDefault }}</button>
          </div>
        </div>
        
        <!-- Theme -->
        <div class="settings-section">
          <h3>{{ t.theme }}</h3>
          <div class="theme-options">
            <label class="theme-option">
              <input type="radio" name="theme" value="light" v-model="tempSettings.theme" />
              <span>{{ t.lightMode }}</span>
            </label>
            <label class="theme-option">
              <input type="radio" name="theme" value="dark" v-model="tempSettings.theme" />
              <span>{{ t.darkMode }}</span>
            </label>
            <label class="theme-option">
              <input type="radio" name="theme" value="system" v-model="tempSettings.theme" />
              <span>{{ t.followSystem }}</span>
            </label>
          </div>
        </div>
        
        <!-- Language -->
        <div class="settings-section">
          <h3>{{ t.language }}</h3>
          <div class="language-options">
            <label class="language-option">
              <input type="radio" name="language" value="zh" v-model="tempSettings.language" />
              <span>中文</span>
            </label>
            <label class="language-option">
              <input type="radio" name="language" value="en" v-model="tempSettings.language" />
              <span>English</span>
            </label>
          </div>
        </div>
        
        <!-- Font Size -->
        <div class="settings-section">
          <h3>{{ t.fontSize }}</h3>
          <div class="font-size-options">
            <button class="font-size-btn" :class="{ active: fontSize === 10 }" @click="fontSize = 10">A-</button>
            <button class="font-size-btn" :class="{ active: fontSize === 12 }" @click="fontSize = 12">A</button>
            <button class="font-size-btn" :class="{ active: fontSize === 14 }" @click="fontSize = 14">A+</button>
            <button class="font-size-btn" :class="{ active: fontSize === 16 }" @click="fontSize = 16">A++</button>
            <button class="font-size-btn" :class="{ active: fontSize === 18 }" @click="fontSize = 18">A+++</button>
          </div>
        </div>
        
        <!-- Auto-save Interval -->
        <div class="settings-section">
          <h3>{{ t.autoSaveInterval }}</h3>
          <div class="auto-save-options">
            <label class="auto-save-option">
              <input type="radio" name="autoSave" value="1" v-model="tempSettings.autoSaveInterval" />
              <span>{{ t.oneMinute }}</span>
            </label>
            <label class="auto-save-option">
              <input type="radio" name="autoSave" value="3" v-model="tempSettings.autoSaveInterval" />
              <span>{{ t.threeMinutes }}</span>
            </label>
            <label class="auto-save-option">
              <input type="radio" name="autoSave" value="5" v-model="tempSettings.autoSaveInterval" />
              <span>{{ t.fiveMinutes }}</span>
            </label>
            <label class="auto-save-option">
              <input type="radio" name="autoSave" value="0" v-model="tempSettings.autoSaveInterval" />
              <span>{{ t.manual }}</span>
            </label>
          </div>
        </div>
        
        <!-- Editor Settings -->
        <div class="settings-section">
          <h3>{{ t.editorSettings }}</h3>
          <div class="setting-item checkbox">
            <input type="checkbox" id="lineNumbers" v-model="tempSettings.showLineNumbers" />
            <label for="lineNumbers">{{ t.showLineNumbers }}</label>
          </div>
          <div class="setting-item checkbox">
            <input type="checkbox" id="autoComplete" v-model="tempSettings.autoComplete" />
            <label for="autoComplete">{{ t.autoComplete }}</label>
          </div>
        </div>
      </div>
      
      <!-- Settings Footer -->
      <div class="settings-footer">
        <button class="cancel-btn" @click="toggleSettings">{{ t.cancel }}</button>
        <button class="save-btn" @click="saveSettings">{{ t.saveSettings }}</button>
      </div>
    </div>
    
    <!-- Message -->
    <div v-if="message" class="message">
      {{ message }}
    </div>
    
    <!-- Custom Confirm Dialog -->
    <div v-if="showConfirmDialog" class="confirm-dialog-overlay" @click.self="handleConfirmDialogCancel">
      <div class="confirm-dialog">
        <div class="confirm-dialog-header">
          <h3>{{ confirmDialogTitle }}</h3>
        </div>
        <div class="confirm-dialog-body">
          <p>{{ confirmDialogMessage }}</p>
        </div>
        <div class="confirm-dialog-footer">
          <button class="confirm-dialog-btn cancel" @click="handleConfirmDialogCancel">
            {{ t.cancel }}
          </button>
          <button class="confirm-dialog-btn confirm" @click="handleConfirmDialogConfirm">
            {{ t.clearHistory }}
          </button>
        </div>
      </div>
    </div>
    
    <!-- Edit Mode Dialog -->
    <div v-if="editMode" class="confirm-dialog-overlay" @click.self="cancelEdit">
      <div class="confirm-dialog edit-dialog">
        <div class="confirm-dialog-header">
          <h3>{{ t.edit }}</h3>
        </div>
        <div class="confirm-dialog-body">
          <textarea
            v-model="editingContent"
            class="edit-textarea"
            placeholder="{{ t.editPlaceholder }}"
            @input="onEditInput"
            ref="editTextarea"
          ></textarea>
          <div class="edit-status">
            <span v-if="isSaving" class="saving-indicator">{{ t.saving }}</span>
            <span v-else-if="editingContent !== originalContent" class="unsaved-indicator">{{ t.unsavedChanges }}</span>
            <span v-else class="saved-indicator">{{ t.saved }}</span>
          </div>
        </div>
        <div class="confirm-dialog-footer">
          <button class="confirm-dialog-btn cancel" @click="cancelEdit">
            {{ t.cancel }}
          </button>
          <button class="confirm-dialog-btn confirm" @click="saveEdit">
            {{ t.save }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch, computed } from 'vue'

// Types
interface ClipboardItem {
  id: string
  content: string
  timestamp: number
  type: 'text' | 'image'
  pinned: boolean
}

// Language dictionary
const translations = {
  zh: {
    appTitle: 'ClipMind',
    settings: '设置',
    back: '返回',
    settingsBtn: '设置',
    searchPlaceholder: '搜索剪贴板历史...',
    loading: '加载中...',
    noResults: '没有找到匹配的记录',
    emptyHistory: '剪贴板历史为空',
    emptyHint: '复制一些内容到剪贴板来开始使用',
    copy: '复制',
    edit: '编辑',
    pin: '固定到顶部',
    unpin: '取消固定',
    delete: '删除',
    clearHistory: '清空历史',
    shortcutHint: '按 Esc 关闭 | 使用 Ctrl+Shift+V 打开',
    keyboardShortcuts: '键盘快捷键',
    openClosePanel: '打开/关闭面板',
    resetDefault: '恢复默认',
    theme: '主题',
    lightMode: '亮色模式',
    darkMode: '暗色模式',
    followSystem: '跟随系统',
    language: '语言',
    fontSize: '字体大小',
    autoSaveInterval: '自动保存间隔',
    oneMinute: '1分钟',
    threeMinutes: '3分钟',
    fiveMinutes: '5分钟',
    manual: '手动',
    editorSettings: '编辑器设置',
    showLineNumbers: '显示行号',
    autoComplete: '代码自动补全',
    test: '测试',
    testButton: '测试按钮',
    testSettingsChange: '测试设置更改',
    currentSettings: '当前设置值:',
    themeLabel: '主题',
    languageLabel: '语言',
    fontSizeLabel: '字体大小',
    autoSaveIntervalLabel: '自动保存间隔',
    showLineNumbersLabel: '显示行号',
    autoCompleteLabel: '代码自动补全',
    shortcutLabel: '快捷键',
    cancel: '取消',
    saveSettings: '保存设置',
    save: '保存',
    settingsLoaded: '设置加载成功',
    settingsLoadFailed: '设置加载失败',
    settingsChanged: '设置已更改',
    settingsSaved: '设置已保存',
    saveFailed: '保存失败',
    shortcutReset: '快捷键已重置为默认值',
    testSuccess: '测试按钮点击成功',
    pasteSuccess: '粘贴成功',
    pasteFailed: '粘贴失败',
    clearSuccess: '历史记录已清空',
    clearFailed: '清空历史记录失败',
    operationSuccess: '操作成功',
    operationFailed: '操作失败',
    deleted: '已删除',
    deleteFailed: '删除失败',
    copied: '已复制',
    copyFailed: '复制失败',
    confirmClear: '确定要清空所有剪贴板历史记录吗？此操作不可恢复。',
    editPlaceholder: '编辑内容...',
    saving: '保存中...',
    saved: '已保存',
    unsavedChanges: '有未保存的更改',
    saveSuccess: '保存成功',
    saveError: '保存失败'
  },
  en: {
    appTitle: 'ClipMind',
    settings: 'Settings',
    back: 'Back',
    settingsBtn: 'Settings',
    searchPlaceholder: 'Search clipboard history...',
    loading: 'Loading...',
    noResults: 'No matching records found',
    emptyHistory: 'Clipboard history is empty',
    emptyHint: 'Copy some content to clipboard to start using',
    copy: 'Copy',
    edit: 'Edit',
    pin: 'Pin to top',
    unpin: 'Unpin',
    delete: 'Delete',
    clearHistory: 'Clear History',
    shortcutHint: 'Press Esc to close | Use Ctrl+Shift+V to open',
    keyboardShortcuts: 'Keyboard Shortcuts',
    openClosePanel: 'Open/Close Panel',
    resetDefault: 'Reset Default',
    theme: 'Theme',
    lightMode: 'Light Mode',
    darkMode: 'Dark Mode',
    followSystem: 'Follow System',
    language: 'Language',
    fontSize: 'Font Size',
    autoSaveInterval: 'Auto-save Interval',
    oneMinute: '1 minute',
    threeMinutes: '3 minutes',
    fiveMinutes: '5 minutes',
    manual: 'Manual',
    editorSettings: 'Editor Settings',
    showLineNumbers: 'Show Line Numbers',
    autoComplete: 'Auto Complete',
    test: 'Test',
    testButton: 'Test Button',
    testSettingsChange: 'Test Settings Change',
    currentSettings: 'Current Settings:',
    themeLabel: 'Theme',
    languageLabel: 'Language',
    fontSizeLabel: 'Font Size',
    autoSaveIntervalLabel: 'Auto-save Interval',
    showLineNumbersLabel: 'Show Line Numbers',
    autoCompleteLabel: 'Auto Complete',
    shortcutLabel: 'Shortcut',
    cancel: 'Cancel',
    saveSettings: 'Save Settings',
    save: 'Save',
    settingsLoaded: 'Settings loaded successfully',
    settingsLoadFailed: 'Failed to load settings',
    settingsChanged: 'Settings changed',
    settingsSaved: 'Settings saved',
    saveFailed: 'Save failed',
    shortcutReset: 'Shortcut reset to default',
    testSuccess: 'Test button clicked successfully',
    pasteSuccess: 'Paste successful',
    pasteFailed: 'Paste failed',
    clearSuccess: 'History cleared',
    clearFailed: 'Failed to clear history',
    operationSuccess: 'Operation successful',
    operationFailed: 'Operation failed',
    deleted: 'Deleted',
    deleteFailed: 'Delete failed',
    copied: 'Copied',
    copyFailed: 'Copy failed',
    confirmClear: 'Are you sure you want to clear all clipboard history? This action cannot be undone.',
    editPlaceholder: 'Edit content...',
    saving: 'Saving...',
    saved: 'Saved',
    unsavedChanges: 'Unsaved changes',
    saveSuccess: 'Save successful',
    saveError: 'Save failed'
  }
}

// Computed property for translations
const t = computed(() => translations[settings.value.language as keyof typeof translations] || translations.zh)

// State
const clipboardHistory = ref<ClipboardItem[]>([])
const searchQuery = ref('')
const isLoading = ref(false)
const message = ref('')
const selectedIndex = ref(-1)
const showSettings = ref(false)
const fontSize = ref(14)
const deletingItem = ref<string | null>(null)

// Edit mode state
const editMode = ref(false)
const editingItemId = ref<string | null>(null)
const editingContent = ref('')
const originalContent = ref('')
const editHistory = ref<string[]>([])
const editHistoryIndex = ref(-1)
const isSaving = ref(false)
const autoSaveTimer = ref<number | null>(null)

// Custom dialog state
const showConfirmDialog = ref(false)
const confirmDialogTitle = ref('')
const confirmDialogMessage = ref('')
const confirmDialogCallback = ref<(() => void) | null>(null)

// Settings state
const originalSettings = ref<{
  theme: string
  language: string
  fontSize: string
  autoSaveInterval: string
  showLineNumbers: boolean
  autoComplete: boolean
  shortcutOpen: string
}>({
  theme: 'light',
  language: 'zh',
  fontSize: '14',
  autoSaveInterval: '3',
  showLineNumbers: true,
  autoComplete: true,
  shortcutOpen: 'Ctrl+Shift+V'
})

const tempSettings = ref<{
  theme: string
  language: string
  fontSize: string
  autoSaveInterval: string
  showLineNumbers: boolean
  autoComplete: boolean
  shortcutOpen: string
}>({
  theme: 'light',
  language: 'zh',
  fontSize: '14',
  autoSaveInterval: '3',
  showLineNumbers: true,
  autoComplete: true,
  shortcutOpen: 'Ctrl+Shift+V'
})

// For backward compatibility with existing code
const settings = ref<{
  theme: string
  language: string
  fontSize: string
  autoSaveInterval: string
  showLineNumbers: boolean
  autoComplete: boolean
  shortcutOpen: string
}>({
  theme: 'light',
  language: 'zh',
  fontSize: '14',
  autoSaveInterval: '3',
  showLineNumbers: true,
  autoComplete: true,
  shortcutOpen: 'Ctrl+Shift+V'
})

// Computed filtered history
const filteredHistory = ref<ClipboardItem[]>([])

// Load settings
async function loadSettings() {
  try {
    console.log('Loading settings...')
    const savedSettings = await window.api.settings.getAll()
    console.log('Loaded settings:', savedSettings)
    const loadedSettings = {
      theme: savedSettings.theme || 'light',
      language: savedSettings.language || 'zh',
      fontSize: savedSettings.fontSize || '14',
      autoSaveInterval: savedSettings.autoSaveInterval || '3',
      showLineNumbers: (savedSettings.showLineNumbers === '1'),
      autoComplete: (savedSettings.autoComplete === '1'),
      shortcutOpen: savedSettings.shortcutOpen || 'Ctrl+Shift+V'
    }
    
    // Update all settings references
    settings.value = { ...loadedSettings }
    originalSettings.value = { ...loadedSettings }
    tempSettings.value = { ...loadedSettings }
    
    fontSize.value = parseInt(loadedSettings.fontSize)
    console.log('Settings updated:', settings.value)
    message.value = t.value.settingsLoaded
    setTimeout(() => message.value = '', 2000)
  } catch (error) {
    console.error('Error loading settings:', error)
    message.value = t.value.settingsLoadFailed
    setTimeout(() => message.value = '', 2000)
  }
}

// Save settings
async function saveSettings() {
  try {
    console.log('Saving settings...')
    const settingsToSave = {
      theme: tempSettings.value.theme,
      language: tempSettings.value.language,
      fontSize: tempSettings.value.fontSize,
      autoSaveInterval: tempSettings.value.autoSaveInterval,
      showLineNumbers: tempSettings.value.showLineNumbers ? '1' : '0',
      autoComplete: tempSettings.value.autoComplete ? '1' : '0',
      shortcutOpen: tempSettings.value.shortcutOpen
    }
    console.log('Settings to save:', settingsToSave)
    
    // Update global shortcut if it has changed
    const shortcutSuccess = await window.api.app.updateShortcut(tempSettings.value.shortcutOpen)
    console.log('Update shortcut result:', shortcutSuccess)
    
    if (!shortcutSuccess) {
      message.value = t.value.saveFailed
      setTimeout(() => message.value = '', 2000)
      return
    }
    
    const success = await window.api.settings.save(settingsToSave)
    console.log('Save settings result:', success)
    if (success) {
      // Update original settings and current settings
      originalSettings.value = { ...tempSettings.value }
      settings.value = { ...tempSettings.value }
      message.value = t.value.settingsSaved
      setTimeout(() => message.value = '', 1000)
      toggleSettings()
    } else {
      message.value = t.value.saveFailed
      setTimeout(() => message.value = '', 2000)
    }
  } catch (error) {
    console.error('Error saving settings:', error)
    message.value = t.value.saveFailed
    setTimeout(() => message.value = '', 2000)
  }
}

// Reset shortcut to default
async function resetShortcut() {
  console.log('Resetting shortcut to default...')
  const defaultShortcut = 'Ctrl+Shift+V'
  tempSettings.value.shortcutOpen = defaultShortcut
  
  message.value = t.value.shortcutReset
  setTimeout(() => message.value = '', 2000)
}

// Load clipboard history with retry mechanism
async function loadHistory() {
  isLoading.value = true
  let retries = 3
  
  while (retries > 0) {
    try {
      const history = await window.api.clipboard.getHistory()
      clipboardHistory.value = history
      updateFilteredHistory()
      break
    } catch (error) {
      console.error('Error loading clipboard history:', error)
      retries--
      
      if (retries === 0) {
        message.value = t.value.settingsLoadFailed
        setTimeout(() => message.value = '', 2000)
      } else {
        // Wait before retry
        await new Promise(resolve => setTimeout(resolve, 500))
      }
    }
  }
  
  isLoading.value = false
}

// Paste from history with status feedback
async function pasteFromHistory(content: string, type: 'text' | 'image' = 'text') {
  try {
    await window.api.clipboard.pasteFromHistory(content, type)
    message.value = t.value.pasteSuccess
    setTimeout(() => message.value = '', 1000)
    
    // Auto-hide window after paste
    setTimeout(() => {
      window.api.app.toggleWindow()
    }, 500)
  } catch (error) {
    console.error('Error pasting from history:', error)
    message.value = t.value.pasteFailed
    setTimeout(() => message.value = '', 2000)
  }
}

// Clear history with confirmation
function clearHistory() {
  confirmDialogTitle.value = t.value.clearHistory
  confirmDialogMessage.value = t.value.confirmClear
  confirmDialogCallback.value = async () => {
    try {
      await window.api.clipboard.clearHistory()
      clipboardHistory.value = []
      filteredHistory.value = []
      message.value = t.value.clearSuccess
      setTimeout(() => message.value = '', 2000)
    } catch (error) {
      console.error('Error clearing history:', error)
      message.value = t.value.clearFailed
      setTimeout(() => message.value = '', 2000)
    }
  }
  showConfirmDialog.value = true
}

// Handle confirm dialog
function handleConfirmDialogConfirm() {
  if (confirmDialogCallback.value) {
    confirmDialogCallback.value()
  }
  showConfirmDialog.value = false
  confirmDialogCallback.value = null
}

// Handle confirm dialog cancel
function handleConfirmDialogCancel() {
  showConfirmDialog.value = false
  confirmDialogCallback.value = null
}

// Toggle pin status of clipboard item
async function togglePin(itemId: string) {
  try {
    await window.api.clipboard.togglePin(itemId)
    // Status is updated via IPC listener
    message.value = t.value.operationSuccess
    setTimeout(() => message.value = '', 2000)
  } catch (error) {
    console.error('Error toggling pin status:', error)
    message.value = t.value.operationFailed
    setTimeout(() => message.value = '', 2000)
  }
}

// Delete individual clipboard item
async function deleteItem(itemId: string) {
  try {
    deletingItem.value = itemId
    await window.api.clipboard.deleteItem(itemId)
    message.value = t.value.deleted
    setTimeout(() => message.value = '', 1000)
  } catch (error) {
    console.error('Error deleting item:', error)
    message.value = t.value.deleteFailed
    setTimeout(() => message.value = '', 2000)
  } finally {
    setTimeout(() => {
      deletingItem.value = null
    }, 300)
  }
}

// Edit functions
function startEdit(item: ClipboardItem) {
  if (item.type !== 'text') return
  
  editingItemId.value = item.id
  editingContent.value = item.content
  originalContent.value = item.content
  editHistory.value = [item.content]
  editHistoryIndex.value = 0
  editMode.value = true
  
  // Start auto-save timer
  startAutoSaveTimer()
  
  // Focus the textarea after a short delay
  setTimeout(() => {
    const textarea = document.querySelector('.edit-textarea') as HTMLTextAreaElement
    if (textarea) {
      textarea.focus()
    }
  }, 100)
}

function startAutoSaveTimer() {
  // Clear existing timer if any
  if (autoSaveTimer.value) {
    clearInterval(autoSaveTimer.value)
  }
  
  // Set up new auto-save timer (every 3 seconds)
  autoSaveTimer.value = window.setInterval(() => {
    if (editMode.value && editingContent.value !== originalContent.value) {
      autoSave()
    }
  }, 3000)
}

async function autoSave() {
  if (!editingItemId.value || editingContent.value === originalContent.value) return
  
  try {
    isSaving.value = true
    await window.api.clipboard.updateItem(editingItemId.value, editingContent.value)
    
    // Update local history
    const itemIndex = clipboardHistory.value.findIndex(item => item.id === editingItemId.value)
    if (itemIndex !== -1) {
      clipboardHistory.value[itemIndex].content = editingContent.value
      clipboardHistory.value[itemIndex].timestamp = Date.now()
      updateFilteredHistory()
    }
    
    // Update original content to prevent repeated saves
    originalContent.value = editingContent.value
  } catch (error) {
    console.error('Error auto-saving:', error)
  } finally {
    isSaving.value = false
  }
}

async function saveEdit() {
  if (!editingItemId.value) return
  
  try {
    isSaving.value = true
    await window.api.clipboard.updateItem(editingItemId.value, editingContent.value)
    
    // Update local history
    const itemIndex = clipboardHistory.value.findIndex(item => item.id === editingItemId.value)
    if (itemIndex !== -1) {
      clipboardHistory.value[itemIndex].content = editingContent.value
      clipboardHistory.value[itemIndex].timestamp = Date.now()
      updateFilteredHistory()
    }
    
    message.value = t.value.saveSuccess
    setTimeout(() => message.value = '', 1000)
    
    // Clear auto-save timer and exit edit mode
    if (autoSaveTimer.value) {
      clearInterval(autoSaveTimer.value)
      autoSaveTimer.value = null
    }
    editMode.value = false
  } catch (error) {
    console.error('Error saving edit:', error)
    message.value = t.value.saveError
    setTimeout(() => message.value = '', 2000)
  } finally {
    isSaving.value = false
  }
}

function cancelEdit() {
  // Clear auto-save timer
  if (autoSaveTimer.value) {
    clearInterval(autoSaveTimer.value)
    autoSaveTimer.value = null
  }
  
  editMode.value = false
  editingItemId.value = null
  editingContent.value = ''
  originalContent.value = ''
  editHistory.value = []
  editHistoryIndex.value = -1
}

function onEditInput() {
  // Add to edit history
  const currentContent = editingContent.value
  if (currentContent !== editHistory.value[editHistoryIndex.value]) {
    // Remove future history if we're editing after an undo
    if (editHistoryIndex.value < editHistory.value.length - 1) {
      editHistory.value = editHistory.value.slice(0, editHistoryIndex.value + 1)
    }
    
    // Add new content to history
    editHistory.value.push(currentContent)
    editHistoryIndex.value = editHistory.value.length - 1
    
    // Limit history size
    if (editHistory.value.length > 50) {
      editHistory.value.shift()
      editHistoryIndex.value--
    }
  }
}

// Handle keyboard events for edit mode
function handleEditKeydown(event: KeyboardEvent) {
  if (!editMode.value) return
  
  // Ctrl+Z - Undo
  if (event.ctrlKey && event.key === 'z') {
    event.preventDefault()
    if (editHistoryIndex.value > 0) {
      editHistoryIndex.value--
      editingContent.value = editHistory.value[editHistoryIndex.value]
    }
  }
  
  // Ctrl+Y - Redo
  if (event.ctrlKey && event.key === 'y') {
    event.preventDefault()
    if (editHistoryIndex.value < editHistory.value.length - 1) {
      editHistoryIndex.value++
      editingContent.value = editHistory.value[editHistoryIndex.value]
    }
  }
  
  // Esc - Cancel edit
  if (event.key === 'Escape') {
    cancelEdit()
  }
  
  // Ctrl+Enter - Save edit
  if (event.ctrlKey && event.key === 'Enter') {
    saveEdit()
  }
}

// Copy to clipboard without pasting
async function copyToClipboard(content: string) {
  try {
    await window.api.clipboard.copyToClipboard(content)
    message.value = t.value.copied
    setTimeout(() => message.value = '', 1000)
  } catch (error) {
    console.error('Error copying to clipboard:', error)
    message.value = t.value.copyFailed
    setTimeout(() => message.value = '', 2000)
  }
}

// Toggle settings panel
function toggleSettings() {
  if (showSettings.value) {
    // When closing settings, reset temp settings to original
    tempSettings.value = { ...originalSettings.value }
    fontSize.value = parseInt(originalSettings.value.fontSize)
  }
  showSettings.value = !showSettings.value
  console.log('Settings panel toggled:', showSettings.value)
}

// Debounce search function
let searchTimeout: NodeJS.Timeout | null = null
function updateFilteredHistory() {
  // Clear any existing timeout
  if (searchTimeout) {
    clearTimeout(searchTimeout)
  }
  
  // Set new timeout to debounce search
  searchTimeout = setTimeout(() => {
    if (!searchQuery.value.trim()) {
      filteredHistory.value = [...clipboardHistory.value]
    } else {
      const query = searchQuery.value.toLowerCase().trim()
      filteredHistory.value = clipboardHistory.value.filter(item => 
        item.content.toLowerCase().includes(query)
      )
    }
    selectedIndex.value = -1
  }, 150) // 150ms debounce
}

// Format timestamp
function formatTimestamp(timestamp: number): string {
  const now = Date.now()
  const diff = now - timestamp
  const minutes = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)
  const date = new Date(timestamp)
  
  if (minutes < 1) {
    return '刚刚'
  } else if (minutes < 60) {
    return `${minutes}分钟前`
  } else if (hours < 24) {
    return `${hours}小时前`
  } else if (days < 7) {
    const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
    const weekday = weekdays[date.getDay()]
    const hoursStr = date.getHours().toString().padStart(2, '0')
    const minutesStr = date.getMinutes().toString().padStart(2, '0')
    return `${weekday} ${hoursStr}:${minutesStr}`
  } else {
    const year = date.getFullYear()
    const month = (date.getMonth() + 1).toString().padStart(2, '0')
    const day = date.getDate().toString().padStart(2, '0')
    const hoursStr = date.getHours().toString().padStart(2, '0')
    const minutesStr = date.getMinutes().toString().padStart(2, '0')
    return `${year}-${month}-${day} ${hoursStr}:${minutesStr}`
  }
}

// Get type icon based on item type
function getTypeIcon(type: string): string {
  switch (type) {
    case 'text':
      return '📝'
    case 'image':
      return '🖼️'
    case 'link':
      return '🔗'
    case 'file':
      return '📄'
    default:
      return '📋'
  }
}

// Get type text based on item type
function getTypeText(type: string): string {
  switch (type) {
    case 'text':
      return '文本'
    case 'image':
      return '图片'
    case 'link':
      return '链接'
    case 'file':
      return '文件'
    default:
      return '其他'
  }
}

// Handle keyboard events
function handleKeydown(event: KeyboardEvent) {
  // Handle edit mode keyboard events first
  handleEditKeydown(event)
  
  if (editMode.value) return
  
  if (event.key === 'Escape') {
    if (showSettings.value) {
      toggleSettings()
    } else {
      window.api.app.toggleWindow()
    }
  } else if (event.key === 'ArrowDown') {
    event.preventDefault()
    selectedIndex.value = Math.min(selectedIndex.value + 1, filteredHistory.value.length - 1)
  } else if (event.key === 'ArrowUp') {
    event.preventDefault()
    selectedIndex.value = Math.max(selectedIndex.value - 1, 0)
  } else if (event.key === 'Enter' && selectedIndex.value >= 0) {
    event.preventDefault()
    const selectedItem = filteredHistory.value[selectedIndex.value]
    if (selectedItem) {
      pasteFromHistory(selectedItem.content, selectedItem.type)
    }
  }
}

// Setup IPC listeners
function setupIpcListeners() {
  window.electron.ipcRenderer.on('clipboard:updated', (_, updatedHistory) => {
    clipboardHistory.value = updatedHistory
    updateFilteredHistory()
  })
}

// Watch for fontSize changes
watch(fontSize, (newSize) => {
  tempSettings.value.fontSize = newSize.toString()
  console.log('Font size changed:', newSize)
})

// Watch for settings changes
watch(settings, (newSettings) => {
  console.log('Settings changed:', newSettings)
}, { deep: true })

// Lifecycle hooks
onMounted(async () => {
  console.log('Component mounted!')
  loadHistory()
  await loadSettings()
  setupIpcListeners()
  document.addEventListener('keydown', handleKeydown)
  
  // Focus search input on mount
  setTimeout(() => {
    const searchInput = document.getElementById('search-input') as HTMLInputElement
    if (searchInput) {
      searchInput.focus()
    }
  }, 100)
})

onUnmounted(() => {
  document.removeEventListener('keydown', handleKeydown)
  window.electron.ipcRenderer.removeAllListeners('clipboard:updated')
})
</script>

<!-- 全局调试脚本已移至<script setup>标签中 -->