import { useMemo } from 'react'
import type { Snippet, Tag } from '@shared/types'

interface SnippetListProps {
  snippets: Snippet[]
  selectedId: number | null
  onSelect: (id: number) => void
  onToggleStar: (id: number) => void
  onEdit: (snippet: Snippet) => void
  onDelete: (id: number) => void
  onCopy: (code: string) => void
  searchKeyword: string
  onSearchChange: (v: string) => void
  filterLanguage: string
  onLanguageChange: (v: string) => void
  tags: Tag[]
  isLoading: boolean
}

const langBadgeColors: Record<string, string> = {
  javascript: 'bg-yellow-500/20 text-yellow-300',
  typescript: 'bg-blue-500/20 text-blue-300',
  python: 'bg-green-500/20 text-green-300',
  go: 'bg-cyan-500/20 text-cyan-300',
  rust: 'bg-orange-500/20 text-orange-300',
  java: 'bg-red-500/20 text-red-300',
  'c++': 'bg-pink-500/20 text-pink-300',
  cpp: 'bg-pink-500/20 text-pink-300',
  'c#': 'bg-purple-500/20 text-purple-300',
  csharp: 'bg-purple-500/20 text-purple-300',
  php: 'bg-indigo-500/20 text-indigo-300',
  ruby: 'bg-rose-500/20 text-rose-300',
  sql: 'bg-amber-500/20 text-amber-300',
  html: 'bg-orange-500/20 text-orange-300',
  css: 'bg-sky-500/20 text-sky-300',
  shell: 'bg-slate-500/20 text-slate-300',
  bash: 'bg-slate-500/20 text-slate-300',
  json: 'bg-emerald-500/20 text-emerald-300',
  yaml: 'bg-lime-500/20 text-lime-300',
  markdown: 'bg-teal-500/20 text-teal-300'
}

function formatDate(dateStr: string) {
  const d = new Date(dateStr)
  const now = new Date()
  const diff = now.getTime() - d.getTime()
  const days = Math.floor(diff / 86400000)
  if (days === 0) {
    const hours = Math.floor(diff / 3600000)
    if (hours === 0) {
      const mins = Math.floor(diff / 60000)
      return mins <= 1 ? '刚刚' : `${mins}分钟前`
    }
    return `${hours}小时前`
  }
  if (days === 1) return '昨天'
  if (days < 7) return `${days}天前`
  return d.toLocaleDateString('zh-CN')
}

export default function SnippetList({
  snippets,
  selectedId,
  onSelect,
  onToggleStar,
  onEdit,
  onDelete,
  onCopy,
  searchKeyword,
  onSearchChange,
  filterLanguage,
  onLanguageChange,
  tags,
  isLoading
}: SnippetListProps) {
  const languages = useMemo(() => {
    const set = new Set<string>()
    tags.filter(t => t.category === 'language').forEach(t => set.add(t.name))
    snippets.forEach(s => set.add(s.language))
    return Array.from(set).sort()
  }, [snippets, tags])

  return (
    <div className="w-80 flex-shrink-0 bg-slate-850 border-r border-slate-700 flex flex-col overflow-hidden"
         style={{ backgroundColor: '#0f172a' }}>
      <div className="p-3 space-y-2 border-b border-slate-700 bg-slate-800/50">
        <div className="relative">
          <input
            type="text"
            value={searchKeyword}
            onChange={e => onSearchChange(e.target.value)}
            placeholder="搜索标题、代码、标签..."
            className="input-field pl-9 text-sm"
          />
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-sm">🔍</span>
          {searchKeyword && (
            <button
              onClick={() => onSearchChange('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 w-6 h-6 flex items-center justify-center rounded hover:bg-slate-700"
            >
              ✕
            </button>
          )}
        </div>
        <select
          value={filterLanguage}
          onChange={e => onLanguageChange(e.target.value)}
          className="select-field text-sm"
        >
          <option value="">所有语言</option>
          {languages.map(l => (
            <option key={l} value={l}>{l}</option>
          ))}
        </select>
      </div>

      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="flex items-center justify-center h-40 text-slate-500">
            <span className="animate-pulse">加载中...</span>
          </div>
        ) : snippets.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-60 text-slate-500 p-6 text-center">
            <div className="text-4xl mb-3">📭</div>
            <div className="text-sm mb-1">没有找到代码片段</div>
            <div className="text-xs text-slate-600">
              {searchKeyword || filterLanguage ? '尝试修改筛选条件' : '点击右上角"新建片段"开始'}
            </div>
          </div>
        ) : (
          <div className="divide-y divide-slate-700/50">
            {snippets.map(snippet => {
              const isSelected = selectedId === snippet.id
              const langKey = snippet.language.toLowerCase()
              const badgeClass = langBadgeColors[langKey] || 'bg-slate-600/50 text-slate-300'
              return (
                <div
                  key={snippet.id}
                  onClick={() => onSelect(snippet.id)}
                  className={`group cursor-pointer p-3 transition-all border-l-2 ${
                    isSelected
                      ? 'bg-primary-900/30 border-l-primary-500'
                      : 'border-l-transparent hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-start gap-2 mb-2">
                    <button
                      onClick={e => {
                        e.stopPropagation()
                        onToggleStar(snippet.id)
                      }}
                      className={`mt-0.5 flex-shrink-0 w-5 h-5 flex items-center justify-center rounded transition-transform hover:scale-110 ${
                        snippet.starred ? '' : 'opacity-30 hover:opacity-70'
                      }`}
                      title={snippet.starred ? '取消星标' : '加星标'}
                    >
                      {snippet.starred ? '⭐' : '☆'}
                    </button>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className={`font-medium text-sm truncate ${
                          isSelected ? 'text-white' : 'text-slate-200'
                        }`}>
                          {snippet.title}
                        </h3>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${badgeClass}`}>
                          {snippet.language}
                        </span>
                        <span className="text-[10px] text-slate-500">
                          {formatDate(snippet.updated_at)}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={e => {
                          e.stopPropagation()
                          onCopy(snippet.code)
                        }}
                        className="p-1 rounded hover:bg-slate-700 text-slate-400 hover:text-slate-200 text-xs"
                        title="复制代码"
                      >
                        📋
                      </button>
                      <button
                        onClick={e => {
                          e.stopPropagation()
                          onEdit(snippet)
                        }}
                        className="p-1 rounded hover:bg-slate-700 text-slate-400 hover:text-slate-200 text-xs"
                        title="编辑"
                      >
                        ✏️
                      </button>
                      <button
                        onClick={e => {
                          e.stopPropagation()
                          onDelete(snippet.id)
                        }}
                        className="p-1 rounded hover:bg-red-900/50 text-slate-400 hover:text-red-400 text-xs"
                        title="删除"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                  {snippet.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 ml-7">
                      {snippet.tags.slice(0, 4).map(tag => (
                        <span
                          key={tag.id}
                          className={`tag-chip ${
                            tag.category === 'language' ? 'bg-blue-900/40 text-blue-300' :
                            tag.category === 'feature' ? 'bg-emerald-900/40 text-emerald-300' :
                            'bg-purple-900/40 text-purple-300'
                          }`}
                        >
                          {tag.name}
                        </span>
                      ))}
                      {snippet.tags.length > 4 && (
                        <span className="tag-chip bg-slate-700/50 text-slate-400">
                          +{snippet.tags.length - 4}
                        </span>
                      )}
                    </div>
                  )}
                  <div className="mt-2 ml-7 text-xs text-slate-500 line-clamp-2 font-mono">
                    {snippet.code.slice(0, 120)}
                    {snippet.code.length > 120 && '...'}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
