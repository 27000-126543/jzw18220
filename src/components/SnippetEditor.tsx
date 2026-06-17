import { useEffect, useState, useCallback } from 'react'
import Editor from '@monaco-editor/react'
import type { Snippet, Tag } from '@shared/types'

interface SnippetEditorProps {
  snippet: Snippet | null
  tags: Tag[]
  onClose: (refresh: boolean) => void
  onToast: (message: string, type?: 'success' | 'error' | 'info' | 'warning') => void
}

const categoryLabels: Record<string, string> = {
  language: '🔤 语言标签',
  feature: '⚡ 功能标签',
  project: '📁 项目标签'
}

const monacoLangOptions = [
  'plaintext', 'javascript', 'typescript', 'python', 'go', 'rust', 'java',
  'cpp', 'c', 'csharp', 'php', 'ruby', 'sql', 'html', 'css', 'scss',
  'shell', 'json', 'yaml', 'markdown'
]

const languageDisplayNames: Record<string, string> = {
  plaintext: '纯文本',
  javascript: 'JavaScript',
  typescript: 'TypeScript',
  python: 'Python',
  go: 'Go',
  rust: 'Rust',
  java: 'Java',
  cpp: 'C++',
  c: 'C',
  csharp: 'C#',
  php: 'PHP',
  ruby: 'Ruby',
  sql: 'SQL',
  html: 'HTML',
  css: 'CSS',
  scss: 'SCSS',
  shell: 'Shell/Bash',
  json: 'JSON',
  yaml: 'YAML',
  markdown: 'Markdown'
}

export default function SnippetEditor({
  snippet,
  tags,
  onClose,
  onToast
}: SnippetEditorProps) {
  const [title, setTitle] = useState('')
  const [language, setLanguage] = useState('javascript')
  const [code, setCode] = useState('')
  const [notes, setNotes] = useState('')
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>([])
  const [newTagName, setNewTagName] = useState('')
  const [newTagCategory, setNewTagCategory] = useState<'feature' | 'project'>('feature')
  const [showNewTagInput, setShowNewTagInput] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (snippet) {
      setTitle(snippet.title)
      setLanguage(snippet.language)
      setCode(snippet.code)
      setNotes(snippet.notes || '')
      setSelectedTagIds(snippet.tags.map(t => t.id))
    }
  }, [snippet])

  const handlePrefill = useCallback((e: Event) => {
    const detail = (e as CustomEvent).detail
    if (detail) {
      if (detail.title) setTitle(detail.title)
      if (detail.code) setCode(detail.code)
      if (detail.language) {
        const lang = (detail.language as string).toLowerCase()
        const mapped = monacoLangOptions.includes(lang) ? lang : 'plaintext'
        setLanguage(mapped)
      }
    }
  }, [])

  useEffect(() => {
    window.addEventListener('prefill-editor', handlePrefill as EventListener)
    return () => window.removeEventListener('prefill-editor', handlePrefill as EventListener)
  }, [handlePrefill])

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !showNewTagInput) onClose(false)
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [onClose, showNewTagInput])

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {}
    if (!title.trim()) newErrors.title = '请输入标题'
    if (!code.trim()) newErrors.code = '代码内容不能为空'
    if (!language.trim()) newErrors.language = '请选择语言'
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const toggleTag = (tagId: number) => {
    setSelectedTagIds(prev =>
      prev.includes(tagId)
        ? prev.filter(id => id !== tagId)
        : [...prev, tagId]
    )
  }

  const handleCreateTag = async () => {
    if (!newTagName.trim()) return
    try {
      const newTag = await window.api.tags.create({
        name: newTagName.trim(),
        category: newTagCategory
      })
      if (newTag) {
        setSelectedTagIds(prev => [...prev, newTag.id])
        onToast(`标签 "${newTag.name}" 已创建`, 'success')
      }
      setNewTagName('')
      setShowNewTagInput(false)
    } catch {
      onToast('创建标签失败', 'error')
    }
  }

  const handleSave = async () => {
    if (!validate()) return
    setIsSaving(true)
    try {
      const langDisplay = languageDisplayNames[language] || language
      const payload = {
        title: title.trim(),
        language: langDisplay,
        code,
        notes: notes.trim(),
        tagIds: selectedTagIds
      }

      if (snippet) {
        await window.api.snippets.update({ ...payload, id: snippet.id, starred: snippet.starred })
        onToast('更新成功', 'success')
      } else {
        await window.api.snippets.create(payload)
        onToast('创建成功', 'success')
      }
      onClose(true)
    } catch (err) {
      console.error(err)
      onToast(snippet ? '更新失败' : '创建失败', 'error')
    } finally {
      setIsSaving(false)
    }
  }

  const groupedTags = tags.reduce<Record<string, Tag[]>>((acc, tag) => {
    if (!acc[tag.category]) acc[tag.category] = []
    acc[tag.category].push(tag)
    return acc
  }, {})

  return (
    <div
      className="modal-overlay"
      onClick={e => e.target === e.currentTarget && onClose(false)}
    >
      <div className="modal-content w-[92vw] max-w-[1100px] h-[88vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-700 bg-slate-800/50">
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            {snippet ? '✏️ 编辑代码片段' : '➕ 新建代码片段'}
          </h2>
          <button
            onClick={() => onClose(false)}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-700 transition-colors"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-hidden flex">
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">
                标题 <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={e => {
                  setTitle(e.target.value)
                  if (errors.title) setErrors(p => ({ ...p, title: '' }))
                }}
                placeholder="为这个代码片段起一个描述性的标题..."
                className={`input-field ${errors.title ? 'border-red-500 focus:ring-red-500' : ''}`}
                autoFocus
              />
              {errors.title && (
                <p className="mt-1 text-xs text-red-400">{errors.title}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">
                语言类型 <span className="text-red-400">*</span>
              </label>
              <select
                value={language}
                onChange={e => setLanguage(e.target.value)}
                className="select-field"
              >
                {monacoLangOptions.map(l => (
                  <option key={l} value={l}>
                    {languageDisplayNames[l] || l}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">
                代码内容 <span className="text-red-400">*</span>
              </label>
              <div className="border border-slate-600 rounded-lg overflow-hidden h-72"
                   style={{ minHeight: '280px' }}>
                <Editor
                  height="280px"
                  language={language}
                  value={code}
                  theme="vs-dark"
                  onChange={v => {
                    setCode(v || '')
                    if (errors.code) setErrors(p => ({ ...p, code: '' }))
                  }}
                  options={{
                    minimap: { enabled: false },
                    fontSize: 13,
                    lineNumbers: 'on',
                    scrollBeyondLastLine: false,
                    fontFamily: "'JetBrains Mono', 'Fira Code', 'Consolas', monospace",
                    fontLigatures: true,
                    automaticLayout: true,
                    wordWrap: 'on',
                    bracketPairColorization: { enabled: true }
                  }}
                />
              </div>
              {errors.code && (
                <p className="mt-1 text-xs text-red-400">{errors.code}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">
                💡 使用说明备注 <span className="text-slate-500 font-normal">（可选）</span>
              </label>
              <textarea
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="描述这个代码的用途、使用场景、注意事项、依赖环境等..."
                rows={4}
                className="input-field resize-none font-mono text-sm"
              />
            </div>
          </div>

          <div className="w-72 flex-shrink-0 border-l border-slate-700 bg-slate-800/20 flex flex-col overflow-hidden">
            <div className="p-4 border-b border-slate-700">
              <div className="flex items-center justify-between mb-3">
                <label className="text-sm font-medium text-slate-300">
                  🏷️ 标签系统
                </label>
                <button
                  onClick={() => setShowNewTagInput(v => !v)}
                  className="text-xs text-primary-400 hover:text-primary-300 transition-colors"
                >
                  {showNewTagInput ? '取消' : '+ 新建'}
                </button>
              </div>

              {showNewTagInput && (
                <div className="space-y-2 mb-3 p-2 bg-slate-900/60 rounded-lg border border-slate-700">
                  <input
                    type="text"
                    value={newTagName}
                    onChange={e => setNewTagName(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleCreateTag()}
                    placeholder="输入新标签名..."
                    className="input-field text-xs py-1.5"
                    autoFocus
                  />
                  <select
                    value={newTagCategory}
                    onChange={e => setNewTagCategory(e.target.value as 'feature' | 'project')}
                    className="select-field text-xs py-1.5"
                  >
                    <option value="feature">功能标签</option>
                    <option value="project">项目标签</option>
                  </select>
                  <button
                    onClick={handleCreateTag}
                    disabled={!newTagName.trim()}
                    className="btn-primary w-full text-xs py-1.5"
                  >
                    创建标签
                  </button>
                </div>
              )}

              <div className="text-xs text-slate-500">
                已选择 <span className="text-primary-400 font-semibold">{selectedTagIds.length}</span> 个标签
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-4">
              {(['language', 'feature', 'project'] as const).map(category => {
                const catTags = groupedTags[category] || []
                return (
                  <div key={category}>
                    <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider px-1 mb-1.5">
                      {categoryLabels[category]}
                    </div>
                    {catTags.length === 0 ? (
                      <div className="text-xs text-slate-600 px-1 italic py-1">
                        暂无此分类标签
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {catTags.map(tag => {
                          const isSelected = selectedTagIds.includes(tag.id)
                          return (
                            <button
                              key={tag.id}
                              onClick={() => toggleTag(tag.id)}
                              className={`tag-chip text-xs cursor-pointer transition-all border ${
                                isSelected
                                  ? category === 'language'
                                    ? 'bg-blue-600 text-white border-blue-500'
                                    : category === 'feature'
                                    ? 'bg-emerald-600 text-white border-emerald-500'
                                    : 'bg-purple-600 text-white border-purple-500'
                                  : 'bg-slate-700/50 text-slate-300 border-slate-600 hover:bg-slate-700'
                              }`}
                            >
                              {isSelected && <span className="mr-0.5">✓</span>}
                              {tag.name}
                            </button>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 px-5 py-4 border-t border-slate-700 bg-slate-800/50">
          <button
            onClick={() => onClose(false)}
            className="btn-secondary text-sm"
            disabled={isSaving}
          >
            取消
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="btn-primary text-sm flex items-center gap-2"
          >
            {isSaving && (
              <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
            )}
            {isSaving ? '保存中...' : snippet ? '保存修改' : '创建片段'}
          </button>
        </div>
      </div>
    </div>
  )
}
