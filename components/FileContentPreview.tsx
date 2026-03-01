'use client';

import React, { useState, useEffect } from 'react';

interface FileContentPreviewProps {
  owner: string;
  repo: string;
  filePath: string;
  fileName: string;
  onClose: () => void;
}

const languageMap: Record<string, string> = {
  'js': 'javascript',
  'jsx': 'javascript',
  'ts': 'typescript',
  'tsx': 'typescript',
  'py': 'python',
  'java': 'java',
  'go': 'go',
  'rs': 'rust',
  'cpp': 'cpp',
  'c': 'c',
  'h': 'c',
  'php': 'php',
  'rb': 'ruby',
  'swift': 'swift',
  'kt': 'kotlin',
  'scala': 'scala',
  'r': 'r',
  'sql': 'sql',
  'sh': 'bash',
  'bash': 'bash',
  'ps1': 'powershell',
  'html': 'html',
  'css': 'css',
  'scss': 'scss',
  'sass': 'sass',
  'less': 'less',
  'json': 'json',
  'xml': 'xml',
  'yaml': 'yaml',
  'yml': 'yaml',
  'md': 'markdown',
  'dockerfile': 'dockerfile',
  'makefile': 'makefile',
};

function getLanguage(fileName: string): string {
  const ext = fileName.split('.').pop()?.toLowerCase() || '';
  return languageMap[ext] || 'text';
}

function simpleSyntaxHighlight(code: string, language: string): string {
  // Simple syntax highlighting with basic regex
  let highlighted = code
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  if (language === 'javascript' || language === 'typescript') {
    // Keywords
    highlighted = highlighted.replace(
      /\b(const|let|var|function|class|import|export|from|return|if|else|for|while|async|await|try|catch|throw|new|this|true|false|null|undefined)\b/g,
      '<span class="text-pink-400">$1</span>'
    );
    // Strings
    highlighted = highlighted.replace(
      /(['"`])((?:(?!\1)[^\\]|\\.)*)(\1)/g,
      '<span class="text-green-400">$1$2$3</span>'
    );
    // Comments
    highlighted = highlighted.replace(
      /(\/\/.*$)/gm,
      '<span class="text-slate-500">$1</span>'
    );
    // Numbers
    highlighted = highlighted.replace(
      /\b(\d+(?:\.\d+)?)\b/g,
      '<span class="text-orange-400">$1</span>'
    );
    // Functions
    highlighted = highlighted.replace(
      /\b([a-zA-Z_$][a-zA-Z0-9_$]*)\s*(?=\()/g,
      '<span class="text-blue-400">$1</span>'
    );
  } else if (language === 'python') {
    highlighted = highlighted.replace(
      /\b(def|class|import|from|return|if|elif|else|for|while|try|except|raise|with|as|True|False|None|and|or|not|in|is|lambda|yield|async|await)\b/g,
      '<span class="text-pink-400">$1</span>'
    );
    highlighted = highlighted.replace(
      /(['"])((?:(?!\1)[^\\]|\\.)*)(\1)/g,
      '<span class="text-green-400">$1$2$3</span>'
    );
    highlighted = highlighted.replace(
      /(#.*$)/gm,
      '<span class="text-slate-500">$1</span>'
    );
    highlighted = highlighted.replace(
      /\b(\d+(?:\.\d+)?)\b/g,
      '<span class="text-orange-400">$1</span>'
    );
  } else if (language === 'json') {
    highlighted = highlighted.replace(
      /"([^"]*)"(?=\s*:)/g,
      '<span class="text-blue-400">"$1"</span>'
    );
    highlighted = highlighted.replace(
      /: "([^"]*)"/g,
      ': <span class="text-green-400">"$1"</span>'
    );
    highlighted = highlighted.replace(
      /\b(true|false|null)\b/g,
      '<span class="text-pink-400">$1</span>'
    );
    highlighted = highlighted.replace(
      /\b(\d+(?:\.\d+)?)\b/g,
      '<span class="text-orange-400">$1</span>'
    );
  }

  return highlighted;
}

export default function FileContentPreview({ 
  owner, 
  repo, 
  filePath, 
  fileName, 
  onClose 
}: FileContentPreviewProps) {
  const [content, setContent] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lineCount, setLineCount] = useState(0);

  useEffect(() => {
    async function fetchContent() {
      setLoading(true);
      setError('');
      
      try {
        // Try main branch first, then master
        let response = await fetch(
          `https://raw.githubusercontent.com/${owner}/${repo}/main/${filePath}`
        );
        
        if (!response.ok) {
          response = await fetch(
            `https://raw.githubusercontent.com/${owner}/${repo}/master/${filePath}`
          );
        }
        
        if (!response.ok) {
          throw new Error('Failed to fetch file content');
        }
        
        const text = await response.text();
        setContent(text);
        setLineCount(text.split('\n').length);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load file');
      } finally {
        setLoading(false);
      }
    }

    fetchContent();
  }, [owner, repo, filePath]);

  const language = getLanguage(fileName);
  const highlightedContent = simpleSyntaxHighlight(content, language);
  const lines = content.split('\n');

  // Limit display to first 500 lines for performance
  const displayLines = lines.slice(0, 500);
  const isTruncated = lines.length > 500;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-5xl max-h-[90vh] flex flex-col shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-700 bg-slate-800/50 rounded-t-2xl">
          <div className="flex items-center gap-3">
            <span className="text-2xl">📄</span>
            <div>
              <h3 className="text-lg font-semibold text-white">{fileName}</h3>
              <p className="text-sm text-slate-400">{filePath}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="px-3 py-1 bg-slate-700 rounded-full text-xs text-slate-300">
              {lineCount.toLocaleString()} lines
            </span>
            <span className="px-3 py-1 bg-slate-700 rounded-full text-xs text-slate-300 uppercase">
              {language}
            </span>
            <button
              onClick={() => {
                navigator.clipboard.writeText(content);
              }}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg transition-colors"
              title="Copy all"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white hover:bg-red-500/20 hover:text-red-400 rounded-lg transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-auto p-0">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="flex items-center gap-3 text-slate-400">
                <div className="w-6 h-6 border-2 border-slate-600 border-t-sky-500 rounded-full animate-spin" />
                <span>Loading file...</span>
              </div>
            </div>
          ) : error ? (
            <div className="flex items-center justify-center h-64 text-red-400">
              <div className="text-center">
                <svg className="w-12 h-12 mx-auto mb-3 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <p>{error}</p>
              </div>
            </div>
          ) : (
            <div className="bg-slate-950">
              <table className="w-full">
                <tbody>
                  {displayLines.map((line, index) => (
                    <tr key={index} className="hover:bg-slate-900/50">
                      <td className="px-4 py-0.5 text-right text-slate-600 select-none w-16 text-sm font-mono border-r border-slate-800">
                        {index + 1}
                      </td>
                      <td className="px-4 py-0.5 text-sm font-mono whitespace-pre">
                        <code 
                          dangerouslySetInnerHTML={{ 
                            __html: simpleSyntaxHighlight(line, language) || '&nbsp;' 
                          }} 
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {isTruncated && (
                <div className="p-4 text-center text-slate-500 text-sm border-t border-slate-800">
                  ... and {lines.length - 500} more lines (view on GitHub for full file)
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-700 bg-slate-800/50 rounded-b-2xl flex justify-between items-center">
          <span className="text-xs text-slate-500">
            Press ESC to close
          </span>
          <a
            href={`https://github.com/${owner}/${repo}/blob/main/${filePath}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-sky-400 hover:text-sky-300 flex items-center gap-1"
          >
            View on GitHub
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
          </a>
        </div>
      </div>
    </div>
  );
}
