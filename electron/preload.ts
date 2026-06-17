import { contextBridge, ipcRenderer } from 'electron'
import type { Snippet, Tag, SnippetCreateInput, SnippetUpdateInput, TagInput } from '../shared/types'

const api = {
  snippets: {
    list: (params?: { keyword?: string; language?: string; tagId?: number; onlyStarred?: boolean }) =>
      ipcRenderer.invoke('snippets:list', params || {}) as Promise<Snippet[]>,
    get: (id: number) => ipcRenderer.invoke('snippets:get', id) as Promise<Snippet | null>,
    create: (input: SnippetCreateInput) => ipcRenderer.invoke('snippets:create', input) as Promise<Snippet>,
    update: (input: SnippetUpdateInput) => ipcRenderer.invoke('snippets:update', input) as Promise<Snippet>,
    delete: (id: number) => ipcRenderer.invoke('snippets:delete', id) as Promise<boolean>,
    toggleStar: (id: number) => ipcRenderer.invoke('snippets:toggleStar', id) as Promise<Snippet>
  },
  tags: {
    list: (category?: 'language' | 'feature' | 'project') =>
      ipcRenderer.invoke('tags:list', category) as Promise<Tag[]>,
    create: (input: TagInput) => ipcRenderer.invoke('tags:create', input) as Promise<Tag>,
    delete: (id: number) => ipcRenderer.invoke('tags:delete', id) as Promise<boolean>
  },
  languages: {
    list: () => ipcRenderer.invoke('languages:list') as Promise<string[]>
  },
  files: {
    importCode: () => ipcRenderer.invoke('files:importCode') as Promise<{ fileName: string; code: string; language: string } | null>
  },
  backup: {
    exportJson: () => ipcRenderer.invoke('export:json') as Promise<boolean>,
    importJson: () => ipcRenderer.invoke('import:json') as Promise<{ success: boolean; imported: number }>
  },
  clipboard: {
    writeText: (text: string) => navigator.clipboard.writeText(text)
  }
}

contextBridge.exposeInMainWorld('api', api)

export type ApiType = typeof api
