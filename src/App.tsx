import { useState, useEffect, useCallback, useMemo } from 'react'
import type { Snippet, Tag } from '@shared/types'
import Sidebar from './components/Sidebar'
import SnippetList from './components/SnippetList'
import SnippetDetail from './components/SnippetDetail'
import SnippetEditor from './components/SnippetEditor'
import { ToastProvider, useToast } from './components/Toast'

function AppInner() {
  const [snippets, setSnippets] = useState<Snippet[]>([])
  const [tags, setTags] = useState<Tag[]>([])
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [searchKeyword, setSearchKeyword] = useState('')
  const [filterLanguage, setFilterLanguage] = useState<string>('')
  const [filterTagId, setFilterTagId] = useState<number | null>(null)
  const [onlyStarred, setOnlyStarred] = useState(false)
  const [showEditor, setShowEditor] = useState(false)
  const [editingSnippet, setEditingSnippet] = useState<Snippet | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const { showToast } = useToast()

  const loadData = useCallback(async () => {
    setIsLoading(true)
    try {
      const [snippetsData, tagsData] = await Promise.all([
        window.api.snippets.list({
          keyword: searchKeyword,
          language: filterLanguage,
          tagId: filterTagId ?? undefined,
          onlyStarred
        }),
        window.api.tags.list()
      ])
      setSnippets(snippetsData)
      setTags(tagsData)
      if (snippetsData.length > 0 && (!selectedId || !snippetsData.find((s: Snippet) => s.id === selectedId))) {
        setSelectedId(snippetsData[0].id)
      }
    } catch (err) {
      console.error('加载数据失败:', err)
      showToast('加载数据失败', 'error')
    } finally {
      setIsLoading(false)
    }
  }, [searchKeyword, filterLanguage, filterTagId, onlyStarred, selectedId, showToast])

  useEffect(() => {
    loadData()
  }, [loadData])

  const selectedSnippet = useMemo(() => {
    return snippets.find(s => s.id === selectedId) || null
  }, [snippets, selectedId])

  const handleCreate = () => {
    setEditingSnippet(null)
    setShowEditor(true)
  }

  const handleEdit = (snippet: Snippet) => {
    setEditingSnippet(snippet)
    setShowEditor(true)
  }

  const handleDelete = async (id: number) => {
    if (!confirm('确定要删除这个代码片段吗？此操作不可撤销。')) return
    const ok = await window.api.snippets.delete(id)
    if (ok) {
      showToast('删除成功', 'success')
      setSnippets(prev => prev.filter(s => s.id !== id))
      if (selectedId === id) {
        setSelectedId(snippets.length > 1 ? snippets.find(s => s.id !== id)?.id || null : null)
      }
    }
  }

  const handleToggleStar = async (id: number) => {
    const updated = await window.api.snippets.toggleStar(id)
    setSnippets(prev => {
      const newList = prev.map(s => s.id === id ? updated : s)
      return newList.sort((a, b) => {
        if (b.starred !== a.starred) return b.starred - a.starred
        return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
      })
    })
    showToast(updated.starred ? '已加星标' : '已取消星标', 'success')
  }

  const handleCopy = async (code: string) => {
    await window.api.clipboard.writeText(code)
    showToast('已复制到剪贴板', 'success')
  }

  const handleEditorClose = (refresh: boolean) => {
    setShowEditor(false)
    setEditingSnippet(null)
    if (refresh) {
      loadData()
    }
  }

  const handleExport = async () => {
    const ok = await window.api.backup.exportJson()
    showToast(ok ? '导出成功' : '导出取消', ok ? 'success' : 'info')
  }

  const handleImport = async () => {
    const result = await window.api.backup.importJson()
    if (result.success) {
      showToast(`导入成功，共导入 ${result.imported} 个片段`, 'success')
      loadData()
    } else if (result.imported === 0 && !result.success) {
      showToast('导入取消', 'info')
    } else {
      showToast('导入失败', 'error')
    }
  }

  const handleImportFile = async () => {
    const result = await window.api.files.importCode()
    if (result) {
      setEditingSnippet(null)
      setShowEditor(true)
      setTimeout(() => {
        const event = new CustomEvent('prefill-editor', {
          detail: {
            title: result.fileName.replace(/\.[^/.]+$/, ''),
            code: result.code,
            language: result.language
          }
        })
        window.dispatchEvent(event)
      }, 50)
    }
  }

  return (
    <div className="flex flex-col h-full bg-slate-900">
      <header className="flex items-center justify-between px-4 py-3 bg-slate-800/50 border-b border-slate-700">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500 to-purple-600 flex items-center justify-center font-bold text-white text-sm">
            {'</>'}
          </div>
          <h1 className="text-lg font-semibold text-slate-100">代码片段管理器</h1>
          <span className="text-xs text-slate-500 bg-slate-700/50 px-2 py-0.5 rounded-full">
            {snippets.length} 个片段
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button className="btn-ghost text-sm" onClick={handleImportFile} title="从文件导入">
            📂 导入文件
          </button>
          <button className="btn-ghost text-sm" onClick={handleImport} title="导入JSON备份">
            ⬆️ 导入备份
          </button>
          <button className="btn-ghost text-sm" onClick={handleExport} title="导出JSON备份">
            ⬇️ 导出备份
          </button>
          <button className="btn-primary text-sm" onClick={handleCreate}>
            ＋ 新建片段
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <Sidebar
          tags={tags}
          onlyStarred={onlyStarred}
          onToggleStarred={() => setOnlyStarred(v => !v)}
          filterTagId={filterTagId}
          onSelectTag={setFilterTagId}
          onClearFilters={() => {
            setFilterTagId(null)
            setFilterLanguage('')
            setOnlyStarred(false)
          }}
        />

        <SnippetList
          snippets={snippets}
          selectedId={selectedId}
          onSelect={setSelectedId}
          onToggleStar={handleToggleStar}
          onEdit={handleEdit}
          onDelete={handleDelete}
          onCopy={handleCopy}
          searchKeyword={searchKeyword}
          onSearchChange={setSearchKeyword}
          filterLanguage={filterLanguage}
          onLanguageChange={setFilterLanguage}
          tags={tags}
          isLoading={isLoading}
        />

        <SnippetDetail
          snippet={selectedSnippet}
          onEdit={handleEdit}
          onDelete={handleDelete}
          onToggleStar={handleToggleStar}
          onCopy={handleCopy}
        />
      </div>

      {showEditor && (
        <SnippetEditor
          snippet={editingSnippet}
          tags={tags}
          onClose={handleEditorClose}
          onToast={showToast}
        />
      )}
    </div>
  )
}

export default function App() {
  return (
    <ToastProvider>
      <AppInner />
    </ToastProvider>
  )
}
