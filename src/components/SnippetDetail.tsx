import { useMemo, useRef, useEffect, useState } from 'react'
import Editor from '@monaco-editor/react'
import type { Snippet } from '@shared/types'

interface SnippetDetailProps {
  snippet: Snippet | null
  onEdit: (snippet: Snippet) => void
  onDelete: (id: number) => void
  onToggleStar: (id: number) => void
  onCopy: (code: string) => void
}

const languageMap: Record<string, string> = {
  javascript: 'javascript',
  js: 'javascript',
  typescript: 'typescript',
  ts: 'typescript',
  tsx: 'typescript',
  jsx: 'javascript',
  python: 'python',
  py: 'python',
  go: 'go',
  golang: 'go',
  rust: 'rust',
  rs: 'rust',
  java: 'java',
  'c++': 'cpp',
  cpp: 'cpp',
  'c#': 'csharp',
  csharp: 'csharp',
  cs: 'csharp',
  php: 'php',
  ruby: 'ruby',
  rb: 'ruby',
  sql: 'sql',
  html: 'html',
  css: 'css',
  scss: 'scss',
  shell: 'shell',
  bash: 'shell',
  sh: 'shell',
  json: 'json',
  yaml: 'yaml',
  yml: 'yaml',
  markdown: 'markdown',
  md: 'markdown',
  plaintext: 'plaintext',
  text: 'plaintext'
}

function getMonacoLanguage(lang: string): string {
  return languageMap[lang.toLowerCase()] || 'plaintext'
}

export default function SnippetDetail({
  snippet,
  onEdit,
  onDelete,
  onToggleStar,
  onCopy
}: SnippetDetailProps) {
  const copyBtnRef = useRef<HTMLButtonElement>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (copied) {
      const t = setTimeout(() => setCopied(false), 1500)
      return () => clearTimeout(t)
    }
  }, [copied])

  const handleCopy = () => {
    if (!snippet) return
    onCopy(snippet.code)
    setCopied(true)
  }

  const codeLineCount = useMemo(() => {
    if (!snippet) return 0
    return snippet.code.split('\n').length
  }, [snippet])

  if (!snippet) {
    return (
      <div className="flex-1 flex items-center justify-center bg-slate-900">
        <div className="text-center text-slate-500 p-12">
          <div className="text-6xl mb-6">👈</div>
          <div className="text-xl mb-2 text-slate-400">选择一个代码片段</div>
          <div className="text-sm text-slate-600 max-w-sm">
            从左侧列表中选择一个代码片段查看详情，
            或者点击右上角 "新建片段" 添加你的第一个代码片段
          </div>
        </div>
      </div>
    )
  }

  const monacoLang = getMonacoLanguage(snippet.language)

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-slate-900">
      <div className="px-5 py-4 border-b border-slate-700 bg-slate-800/30">
        <div className="flex items-start justify-between gap-4 mb-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 mb-2">
              <h2 className="text-xl font-bold text-white truncate">{snippet.title}</h2>
              <button
                onClick={() => onToggleStar(snippet.id)}
                className={`text-2xl transition-transform hover:scale-110 ${
                  snippet.starred ? '' : 'opacity-40 hover:opacity-80'
                }`}
                title={snippet.starred ? '取消星标' : '加星标'}
              >
                {snippet.starred ? '⭐' : '☆'}
              </button>
            </div>
            <div className="flex items-center flex-wrap gap-2">
              <span className="bg-primary-600/30 text-primary-300 border border-primary-500/30 px-2.5 py-1 rounded-md text-sm font-medium">
                {snippet.language}
              </span>
              <span className="text-slate-500 text-xs flex items-center gap-1">
                📏 {codeLineCount} 行
              </span>
              <span className="text-slate-500 text-xs flex items-center gap-1">
                📅 创建于 {new Date(snippet.created_at).toLocaleString('zh-CN')}
              </span>
              <span className="text-slate-500 text-xs flex items-center gap-1">
                ✏️ 更新于 {new Date(snippet.updated_at).toLocaleString('zh-CN')}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              ref={copyBtnRef}
              onClick={handleCopy}
              className={`${copied ? 'bg-emerald-600 hover:bg-emerald-600' : ''} btn-primary text-sm flex items-center gap-1.5`}
            >
              <span>{copied ? '✓' : '📋'}</span>
              <span>{copied ? '已复制' : '复制代码'}</span>
            </button>
            <button
              onClick={() => onEdit(snippet)}
              className="btn-secondary text-sm flex items-center gap-1.5"
            >
              <span>✏️</span>
              <span>编辑</span>
            </button>
            <button
              onClick={() => onDelete(snippet.id)}
              className="btn-danger text-sm flex items-center gap-1.5"
            >
              <span>🗑️</span>
              <span>删除</span>
            </button>
          </div>
        </div>

        {snippet.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {snippet.tags.map(tag => (
              <span
                key={tag.id}
                className={`tag-chip text-xs ${
                  tag.category === 'language'
                    ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                    : tag.category === 'feature'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                }`}
              >
                <span className="mr-1 opacity-60">
                  {tag.category === 'language' ? '🔤' : tag.category === 'feature' ? '⚡' : '📁'}
                </span>
                {tag.name}
              </span>
            ))}
          </div>
        )}
      </div>

      {snippet.notes && snippet.notes.trim() && (
        <div className="px-5 py-3 border-b border-slate-700 bg-slate-800/20">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
            💡 使用说明
          </div>
          <div className="text-sm text-slate-300 whitespace-pre-wrap leading-relaxed bg-slate-800/50 p-3 rounded-lg border border-slate-700/50">
            {snippet.notes}
          </div>
        </div>
      )}

      <div className="flex-1 overflow-hidden code-preview-container">
        <Editor
          height="100%"
          language={monacoLang}
          value={snippet.code}
          theme="vs-dark"
          options={{
            readOnly: true,
            minimap: { enabled: codeLineCount > 50 },
            fontSize: 13,
            lineNumbers: 'on',
            scrollBeyondLastLine: false,
            fontFamily: "'JetBrains Mono', 'Fira Code', 'Consolas', monospace",
            fontLigatures: true,
            cursorBlinking: 'solid',
            renderLineHighlight: 'all',
            smoothScrolling: true,
            padding: { top: 12, bottom: 12 },
            bracketPairColorization: { enabled: true }
          }}
        />
      </div>
    </div>
  )
}
