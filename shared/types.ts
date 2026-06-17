export interface Snippet {
  id: number
  title: string
  language: string
  code: string
  notes: string
  starred: number
  created_at: string
  updated_at: string
  tags: Tag[]
}

export interface Tag {
  id: number
  name: string
  category: 'language' | 'feature' | 'project'
}

export interface SnippetCreateInput {
  title: string
  language: string
  code: string
  notes?: string
  tagIds?: number[]
}

export interface SnippetUpdateInput extends SnippetCreateInput {
  id: number
  starred?: number
}

export interface TagInput {
  name: string
  category: 'language' | 'feature' | 'project'
}

export interface SearchResult {
  snippets: Snippet[]
  total: number
}

export interface ExportData {
  version: string
  exportedAt: string
  snippets: Array<Snippet & { tags: Tag[] }>
  tags: Tag[]
}
