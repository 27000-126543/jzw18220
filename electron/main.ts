import { app, BrowserWindow, ipcMain, dialog } from 'electron'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import fs from 'node:fs'
import type { Snippet, Tag, SnippetCreateInput, SnippetUpdateInput, TagInput, ExportData } from '../shared/types'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

interface DBData {
  tags: Tag[]
  snippets: Array<Snippet & { tag_ids: number[] }>
  tagIdCounter: number
  snippetIdCounter: number
}

let db: DBData
let dbFilePath: string
let mainWindow: BrowserWindow | null = null

const DEFAULT_LANGUAGES = [
  'JavaScript', 'TypeScript', 'Python', 'Go', 'Rust', 'Java',
  'C++', 'C#', 'PHP', 'Ruby', 'SQL', 'HTML', 'CSS',
  'Shell', 'JSON', 'YAML', 'Markdown'
]

function getDbPath(): string {
  const userDataPath = app.getPath('userData')
  return path.join(userDataPath, 'snippets-db.json')
}

function initDatabase() {
  dbFilePath = getDbPath()
  if (fs.existsSync(dbFilePath)) {
    try {
      const raw = fs.readFileSync(dbFilePath, 'utf-8')
      db = JSON.parse(raw)
    } catch {
      createDefaultDB()
    }
  } else {
    createDefaultDB()
  }
}

function createDefaultDB() {
  db = {
    tags: [],
    snippets: [],
    tagIdCounter: 0,
    snippetIdCounter: 0
  }
  let id = 1
  for (const lang of DEFAULT_LANGUAGES) {
    db.tags.push({ id, name: lang, category: 'language' })
    id++
  }
  db.tagIdCounter = id - 1
  saveDB()
}

function saveDB() {
  try {
    fs.writeFileSync(dbFilePath, JSON.stringify(db, null, 2), 'utf-8')
  } catch (err) {
    console.error('Failed to save DB:', err)
  }
}

function attachTags(snippets: Array<Snippet & { tag_ids: number[] }>): Snippet[] {
  return snippets.map(s => {
    const { tag_ids, ...rest } = s
    return {
      ...rest,
      tags: db.tags.filter(t => tag_ids.includes(t.id))
    }
  })
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL)
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'))
  }
}

app.whenReady().then(() => {
  initDatabase()
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  saveDB()
  if (process.platform !== 'darwin') app.quit()
})

ipcMain.handle('snippets:list', (_e, params: { keyword?: string; language?: string; tagId?: number; onlyStarred?: boolean }) => {
  let results = [...db.snippets]

  if (params.keyword && params.keyword.trim()) {
    const kw = params.keyword.trim().toLowerCase()
    results = results.filter(s => {
      if (s.title.toLowerCase().includes(kw)) return true
      if (s.code.toLowerCase().includes(kw)) return true
      if (s.notes.toLowerCase().includes(kw)) return true
      const snippetTags = db.tags.filter(t => s.tag_ids.includes(t.id))
      return snippetTags.some(t => t.name.toLowerCase().includes(kw))
    })
  }
  if (params.language) {
    results = results.filter(s => s.language === params.language)
  }
  if (params.tagId) {
    results = results.filter(s => s.tag_ids.includes(params.tagId as number))
  }
  if (params.onlyStarred) {
    results = results.filter(s => s.starred === 1)
  }

  results.sort((a, b) => {
    if (b.starred !== a.starred) return b.starred - a.starred
    return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
  })

  return attachTags(results)
})

ipcMain.handle('snippets:get', (_e, id: number) => {
  const snippet = db.snippets.find(s => s.id === id)
  if (!snippet) return null
  return attachTags([snippet])[0]
})

ipcMain.handle('snippets:create', (_e, input: SnippetCreateInput) => {
  const id = ++db.snippetIdCounter
  const now = new Date().toISOString()
  const snippet = {
    id,
    title: input.title,
    language: input.language,
    code: input.code,
    notes: input.notes || '',
    starred: 0,
    created_at: now,
    updated_at: now,
    tag_ids: input.tagIds || []
  }
  db.snippets.push(snippet as any)
  saveDB()
  return snippet
})

ipcMain.handle('snippets:update', (_e, input: SnippetUpdateInput) => {
  const idx = db.snippets.findIndex(s => s.id === input.id)
  if (idx === -1) return null
  const old = db.snippets[idx]
  const updated = {
    ...old,
    title: input.title,
    language: input.language,
    code: input.code,
    notes: input.notes || '',
    starred: input.starred ?? old.starred,
    tag_ids: input.tagIds || [],
    updated_at: new Date().toISOString()
  }
  db.snippets[idx] = updated
  saveDB()
  return updated
})

ipcMain.handle('snippets:delete', (_e, id: number) => {
  const idx = db.snippets.findIndex(s => s.id === id)
  if (idx === -1) return false
  db.snippets.splice(idx, 1)
  saveDB()
  return true
})

ipcMain.handle('snippets:toggleStar', (_e, id: number) => {
  const idx = db.snippets.findIndex(s => s.id === id)
  if (idx === -1) return null
  db.snippets[idx].starred = db.snippets[idx].starred === 1 ? 0 : 1
  db.snippets[idx].updated_at = new Date().toISOString()
  saveDB()
  return attachTags([db.snippets[idx]])[0]
})

ipcMain.handle('tags:list', (_e, category?: 'language' | 'feature' | 'project') => {
  let tags = [...db.tags]
  if (category) {
    tags = tags.filter(t => t.category === category)
  }
  return tags.sort((a, b) => {
    if (a.category !== b.category) return a.category.localeCompare(b.category)
    return a.name.localeCompare(b.name)
  })
})

ipcMain.handle('tags:create', (_e, input: TagInput) => {
  const existing = db.tags.find(t => t.name === input.name && t.category === input.category)
  if (existing) return existing
  const id = ++db.tagIdCounter
  const tag: Tag = { id, name: input.name, category: input.category }
  db.tags.push(tag)
  saveDB()
  return tag
})

ipcMain.handle('tags:delete', (_e, id: number) => {
  const idx = db.tags.findIndex(t => t.id === id)
  if (idx === -1) return false
  db.tags.splice(idx, 1)
  db.snippets.forEach(s => {
    s.tag_ids = s.tag_ids.filter(tid => tid !== id)
  })
  saveDB()
  return true
})

ipcMain.handle('languages:list', () => {
  const set = new Set<string>()
  db.snippets.forEach(s => set.add(s.language))
  return Array.from(set).sort()
})

ipcMain.handle('files:importCode', async () => {
  if (!mainWindow) return null
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: [
      { name: '所有文件', extensions: ['*'] },
      { name: '代码文件', extensions: ['js', 'ts', 'tsx', 'jsx', 'py', 'go', 'rs', 'java', 'cpp', 'c', 'h', 'cs', 'php', 'rb', 'sql', 'html', 'css', 'sh', 'json', 'yaml', 'yml', 'md'] }
    ]
  })
  if (result.canceled || result.filePaths.length === 0) return null
  const filePath = result.filePaths[0]
  const ext = path.extname(filePath).slice(1).toLowerCase()
  const code = fs.readFileSync(filePath, 'utf-8')
  const fileName = path.basename(filePath)
  const langMap: Record<string, string> = {
    js: 'javascript', ts: 'typescript', tsx: 'typescript', jsx: 'javascript',
    py: 'python', go: 'go', rs: 'rust', java: 'java',
    cpp: 'cpp', c: 'c', h: 'c', cs: 'csharp',
    php: 'php', rb: 'ruby', sql: 'sql',
    html: 'html', css: 'css', scss: 'css',
    sh: 'shell', bash: 'shell',
    json: 'json', yaml: 'yaml', yml: 'yaml',
    md: 'markdown'
  }
  return {
    fileName,
    code,
    language: langMap[ext] || 'plaintext'
  }
})

ipcMain.handle('export:json', async () => {
  if (!mainWindow) return false
  const snippets = attachTags(db.snippets)
  const exportData: ExportData = {
    version: '1.0.0',
    exportedAt: new Date().toISOString(),
    snippets,
    tags: db.tags
  }

  const result = await dialog.showSaveDialog(mainWindow, {
    defaultPath: `snippets-backup-${Date.now()}.json`,
    filters: [{ name: 'JSON文件', extensions: ['json'] }]
  })
  if (result.canceled || !result.filePath) return false

  fs.writeFileSync(result.filePath, JSON.stringify(exportData, null, 2), 'utf-8')
  return true
})

ipcMain.handle('import:json', async () => {
  if (!mainWindow) return { success: false, imported: 0 }
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: [{ name: 'JSON文件', extensions: ['json'] }]
  })
  if (result.canceled || result.filePaths.length === 0) return { success: false, imported: 0 }

  try {
    const raw = fs.readFileSync(result.filePaths[0], 'utf-8')
    const data: ExportData = JSON.parse(raw)

    const tagMap = new Map<string, number>()
    let imported = 0

    if (data.tags) {
      for (const tag of data.tags) {
        let existing = db.tags.find(t => t.name === tag.name && t.category === tag.category)
        if (!existing) {
          const id = ++db.tagIdCounter
          existing = { id, name: tag.name, category: tag.category }
          db.tags.push(existing)
        }
        tagMap.set(`${tag.category}:${tag.name}`, existing.id)
      }
    }

    for (const s of data.snippets) {
      const id = ++db.snippetIdCounter
      const tagIds: number[] = []
      for (const tag of s.tags || []) {
        let tid = tagMap.get(`${tag.category}:${tag.name}`)
        if (!tid) {
          let existing = db.tags.find(t => t.name === tag.name && t.category === tag.category)
          if (!existing) {
            const newId = ++db.tagIdCounter
            existing = { id: newId, name: tag.name, category: tag.category }
            db.tags.push(existing)
          }
          tid = existing.id
          tagMap.set(`${tag.category}:${tag.name}`, tid)
        }
        tagIds.push(tid)
      }

      const now = new Date().toISOString()
      db.snippets.push({
        id,
        title: s.title,
        language: s.language,
        code: s.code,
        notes: s.notes || '',
        starred: s.starred || 0,
        created_at: s.created_at || now,
        updated_at: s.updated_at || now,
        tag_ids: tagIds
      })
      imported++
    }

    saveDB()
    return { success: true, imported }
  } catch (err) {
    console.error('Import error:', err)
    return { success: false, imported: 0 }
  }
})
