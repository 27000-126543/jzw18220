import type { Tag } from '@shared/types'

interface SidebarProps {
  tags: Tag[]
  onlyStarred: boolean
  onToggleStarred: () => void
  filterTagId: number | null
  onSelectTag: (id: number | null) => void
  onClearFilters: () => void
}

const categoryLabels: Record<string, string> = {
  language: '🔤 语言',
  feature: '⚡ 功能',
  project: '📁 项目'
}

const categoryColors: Record<string, string> = {
  language: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  feature: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  project: 'bg-purple-500/20 text-purple-300 border-purple-500/30'
}

export default function Sidebar({
  tags,
  onlyStarred,
  onToggleStarred,
  filterTagId,
  onSelectTag,
  onClearFilters
}: SidebarProps) {
  const grouped = tags.reduce<Record<string, Tag[]>>((acc, tag) => {
    if (!acc[tag.category]) acc[tag.category] = []
    acc[tag.category].push(tag)
    return acc
  }, {})

  const hasActiveFilter = onlyStarred || filterTagId !== null

  return (
    <aside className="w-56 flex-shrink-0 bg-slate-800/30 border-r border-slate-700 overflow-y-auto">
      <div className="p-3 space-y-4">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider px-2 mb-2">
            快捷筛选
          </div>
          <button
            onClick={onToggleStarred}
            className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
              onlyStarred
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                : 'text-slate-300 hover:bg-slate-700/50 border border-transparent'
            }`}
          >
            <span className="text-lg">⭐</span>
            <span>星标片段</span>
          </button>
          {hasActiveFilter && (
            <button
              onClick={onClearFilters}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-slate-400 hover:bg-slate-700/50 transition-colors"
            >
              <span>✕</span>
              <span>清除筛选</span>
            </button>
          )}
        </div>

        <div className="border-t border-slate-700 pt-4">
          <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider px-2 mb-2">
            标签分类
          </div>
          {(['language', 'feature', 'project'] as const).map(category => {
            const categoryTags = grouped[category] || []
            return (
              <div key={category} className="mb-3">
                <div className="text-xs text-slate-500 px-2 mb-1 flex items-center justify-between">
                  <span>{categoryLabels[category]}</span>
                  <span className="bg-slate-700 px-1.5 py-0.5 rounded text-slate-400">
                    {categoryTags.length}
                  </span>
                </div>
                <div className="space-y-0.5">
                  {categoryTags.length === 0 ? (
                    <div className="px-3 py-1.5 text-xs text-slate-600 italic">
                      暂无标签
                    </div>
                  ) : (
                    categoryTags.map(tag => (
                      <button
                        key={tag.id}
                        onClick={() => onSelectTag(filterTagId === tag.id ? null : tag.id)}
                        className={`w-full flex items-center gap-2 px-3 py-1.5 rounded-md text-sm transition-all ${
                          filterTagId === tag.id
                            ? 'bg-primary-600/20 text-primary-300 border border-primary-500/30'
                            : 'text-slate-400 hover:bg-slate-700/50 hover:text-slate-200 border border-transparent'
                        }`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${
                          tag.category === 'language' ? 'bg-blue-400' :
                          tag.category === 'feature' ? 'bg-emerald-400' : 'bg-purple-400'
                        }`} />
                        <span className="truncate">{tag.name}</span>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
      {false && <div className={categoryColors.language}></div>}
    </aside>
  )
}
