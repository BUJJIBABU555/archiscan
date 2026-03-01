'use client';

import React, { useState } from 'react';
import ForceGraph from '@/components/ForceGraph';
import FileContentPreview from '@/components/FileContentPreview';
import AIChat from '@/components/AIChat';
import CompareInputModal from '@/components/CompareInputModal';
import ComparisonView from '@/components/ComparisonView';
import GitHubTokenInput from '@/components/GitHubTokenInput';
import { GraphData, GraphNode } from '@/lib/gemini';
import { ArchitectureSummary } from '@/lib/gemini';
import { FileNode } from '@/lib/github';

interface AnalysisResult {
  success: boolean;
  repoInfo: {
    owner: string;
    repo: string;
    description: string;
    stars: number;
    language: string;
  };
  summary: ArchitectureSummary;
  graphData: GraphData;
  fileTree: FileNode[];
}

export default function Home() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'graph' | 'summary' | 'files'>('graph');
  const [previewFile, setPreviewFile] = useState<{ path: string; name: string } | null>(null);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isCompareModalOpen, setIsCompareModalOpen] = useState(false);
  const [compareLoading, setCompareLoading] = useState(false);
  const [comparisonResult, setComparisonResult] = useState<any>(null);
  const [isTokenModalOpen, setIsTokenModalOpen] = useState(false);
  const [githubToken, setGithubToken] = useState<string>('');

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });

      const data = await response.json();

      if (!response.ok) {
        // Check if it's a private repo error
        if (data.isPrivate) {
          setIsTokenModalOpen(true);
          setLoading(false);
          return;
        }
        throw new Error(data.error || 'Failed to analyze repository');
      }

      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyzeWithToken = async (token: string) => {
    setGithubToken(token);
    setIsTokenModalOpen(false);
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, token }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to analyze repository');
      }

      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleNodeClick = (node: GraphNode) => {
    // Only open preview for file types
    if (node.type === 'file' && result) {
      // The full path is stored in the node's description field
      if (node.description) {
        setPreviewFile({ path: node.description, name: node.name });
      } else {
        // Fallback: use node name
        setPreviewFile({ path: node.name, name: node.name });
      }
    }
  };

  const getTechIcon = (tech: string) => {
    const icons: Record<string, string> = {
      'react': '⚛️',
      'next.js': '▲',
      'vue': '💚',
      'angular': '🅰️',
      'svelte': '🧡',
      'node.js': '💚',
      'python': '🐍',
      'typescript': '🔷',
      'javascript': '💛',
      'go': '🔵',
      'rust': '🦀',
      'java': '☕',
      'docker': '🐳',
      'kubernetes': '☸️',
      'aws': '☁️',
    };
    return icons[tech.toLowerCase()] || '🔧';
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-950/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {/* ArchiScan Logo */}
            <svg width="40" height="40" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="animate-pulse-slow">
              <defs>
                <linearGradient id="logoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#0ea5e9" />
                  <stop offset="100%" stopColor="#8b5cf6" />
                </linearGradient>
              </defs>
              <circle cx="50" cy="50" r="45" stroke="url(#logoGrad)" strokeWidth="4" fill="none" />
              <circle cx="50" cy="50" r="25" stroke="url(#logoGrad)" strokeWidth="3" fill="none" opacity="0.6" />
              <circle cx="50" cy="50" r="10" fill="url(#logoGrad)" />
              <line x1="50" y1="5" x2="50" y2="25" stroke="url(#logoGrad)" strokeWidth="3" />
              <line x1="50" y1="75" x2="50" y2="95" stroke="url(#logoGrad)" strokeWidth="3" />
              <line x1="5" y1="50" x2="25" y2="50" stroke="url(#logoGrad)" strokeWidth="3" />
              <line x1="75" y1="50" x2="95" y2="50" stroke="url(#logoGrad)" strokeWidth="3" />
              <circle cx="50" cy="5" r="4" fill="#0ea5e9" />
              <circle cx="50" cy="95" r="4" fill="#0ea5e9" />
              <circle cx="5" cy="50" r="4" fill="#8b5cf6" />
              <circle cx="95" cy="50" r="4" fill="#8b5cf6" />
            </svg>
            <div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-sky-400 to-violet-400 bg-clip-text text-transparent">
                ArchiScan
              </h1>
              <p className="text-xs text-slate-400">Visual Codebase Architecture</p>
            </div>
          </div>
          <a
            href="https://github.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-slate-400 hover:text-white transition-colors"
          >
            <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
              <path fillRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" clipRule="evenodd" />
            </svg>
          </a>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Input Section */}
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold text-white mb-4 animate-float">
            Understand Any Codebase in{' '}
            <span className="bg-gradient-to-r from-sky-400 to-violet-400 bg-clip-text text-transparent">
              10 Seconds
            </span>
          </h2>
          <p className="text-slate-400 max-w-2xl mx-auto mb-8">
            Paste a GitHub repository URL and get an instant visual architecture map. 
            No setup required. See tech stack, components, and where to start reading.
          </p>

          <form onSubmit={handleAnalyze} className="max-w-2xl mx-auto">
            <div className="relative">
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://github.com/facebook/react"
                className="w-full px-6 py-4 bg-slate-900/80 border border-slate-700 rounded-2xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all pr-36"
              />
              <button
                type="submit"
                disabled={loading || !url.trim()}
                className="absolute right-2 top-2 bottom-2 px-6 bg-gradient-to-r from-sky-500 to-violet-500 text-white font-semibold rounded-xl hover:from-sky-400 hover:to-violet-400 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Analyzing...</span>
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    <span>Scan</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {error && (
            <div className="mt-4 p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 max-w-2xl mx-auto">
              {error}
            </div>
          )}
        </div>

        {/* Results Section */}
        {result && (
          <div className="bg-slate-900/50 border border-slate-800 rounded-3xl overflow-hidden backdrop-blur-sm">
            {/* Repo Header */}
            <div className="p-6 border-b border-slate-800 bg-gradient-to-r from-slate-900 to-slate-800">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-2xl font-bold text-white mb-2">
                    {result.summary.projectName}
                  </h3>
                  <p className="text-slate-400 max-w-2xl">{result.summary.description}</p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1 text-slate-300 text-sm">
                      <span>⭐</span>
                      <span>{result.repoInfo.stars.toLocaleString()}</span>
                    </div>
                    <div className="px-3 py-1 bg-slate-800 rounded-full text-slate-300 text-sm">
                      {result.repoInfo.language}
                    </div>
                  </div>
                  <button
                    onClick={() => setIsCompareModalOpen(true)}
                    className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-sm font-medium rounded-full transition-all shadow-lg hover:shadow-emerald-500/25"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                    </svg>
                    Compare with another repo
                  </button>
                  <button
                    onClick={() => setIsChatOpen(true)}
                    className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white text-sm font-medium rounded-full transition-all shadow-lg hover:shadow-violet-500/25"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                    </svg>
                    Talk to Repo
                  </button>
                </div>
              </div>

              {/* Tech Stack */}
              <div className="flex flex-wrap gap-2 mt-4">
                {result.summary.techStack.map((tech, idx) => (
                  <span
                    key={idx}
                    className="px-3 py-1 bg-slate-800/80 border border-slate-700 rounded-full text-sm text-slate-300 flex items-center gap-1 hover:border-sky-500/50 transition-colors"
                  >
                    <span>{getTechIcon(tech)}</span>
                    {tech}
                  </span>
                ))}
              </div>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-slate-800">
              {(['graph', 'summary', 'files'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-6 py-3 text-sm font-medium transition-colors capitalize ${
                    activeTab === tab
                      ? 'text-sky-400 border-b-2 border-sky-400 bg-sky-500/10'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {tab === 'graph' && '🔍 Architecture Map'}
                  {tab === 'summary' && '📋 Summary'}
                  {tab === 'files' && '📁 File Tree'}
                </button>
              ))}
            </div>

            {/* Tab Content */}
            <div className="h-[600px]">
              {activeTab === 'graph' && (
                <ForceGraph data={result.graphData} onNodeClick={handleNodeClick} repoName={result.repoInfo.repo} />
              )}

              {activeTab === 'summary' && (
                <div className="h-full overflow-auto p-6">
                  <div className="grid md:grid-cols-2 gap-6">
                    {/* Architecture Pattern */}
                    <div className="bg-slate-800/50 rounded-2xl p-6 border border-slate-700">
                      <h4 className="text-lg font-semibold text-white mb-3">🏗️ Architecture Pattern</h4>
                      <p className="text-slate-300">{result.summary.architecture}</p>
                    </div>

                    {/* Entry Points */}
                    <div className="bg-slate-800/50 rounded-2xl p-6 border border-slate-700">
                      <h4 className="text-lg font-semibold text-white mb-3">🚀 Entry Points</h4>
                      <ul className="space-y-2">
                        {result.summary.entryPoints.map((entry, idx) => (
                          <li key={idx} className="text-slate-300 font-mono text-sm bg-slate-900/50 px-3 py-2 rounded-lg">
                            {entry}
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Key Components */}
                    <div className="md:col-span-2 bg-slate-800/50 rounded-2xl p-6 border border-slate-700">
                      <h4 className="text-lg font-semibold text-white mb-4">🧩 Key Components</h4>
                      <div className="grid md:grid-cols-2 gap-4">
                        {result.summary.keyComponents.map((comp, idx) => (
                          <div key={idx} className="bg-slate-900/50 rounded-xl p-4 border border-slate-800 hover:border-sky-500/30 transition-colors">
                            <h5 className="font-semibold text-sky-400 mb-2">{comp.name}</h5>
                            <p className="text-slate-400 text-sm mb-3">{comp.description}</p>
                            <div className="flex flex-wrap gap-1">
                              {comp.files.slice(0, 3).map((file, fidx) => (
                                <span key={fidx} className="text-xs text-slate-500 bg-slate-800 px-2 py-1 rounded">
                                  {file.split('/').pop()}
                                </span>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Recommendations */}
                    <div className="md:col-span-2 bg-gradient-to-r from-sky-500/10 to-violet-500/10 rounded-2xl p-6 border border-sky-500/20">
                      <h4 className="text-lg font-semibold text-white mb-3">💡 Where to Start</h4>
                      <ul className="space-y-2">
                        {result.summary.recommendations.map((rec, idx) => (
                          <li key={idx} className="text-slate-300 flex items-start gap-2">
                            <span className="text-sky-400">→</span>
                            {rec}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'files' && (
                <div className="h-full overflow-auto p-6">
                  <FileTreeViewer 
                    nodes={result.fileTree} 
                    onFileClick={(path, name) => setPreviewFile({ path, name })}
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {/* Features Grid */}
        {!result && (
          <div className="grid md:grid-cols-3 gap-6 mt-12">
            {[
              {
                icon: '⚡',
                title: 'Instant Analysis',
                desc: 'Get a complete architecture map in under 10 seconds. No local setup needed.',
              },
              {
                icon: '🎯',
                title: 'Smart Entry Points',
                desc: 'Know exactly where to start reading. AI identifies the most important files.',
              },
              {
                icon: '🔮',
                title: 'Visual Exploration',
                desc: 'Interactive force-directed graph. Click, drag, and explore your codebase.',
              },
            ].map((feature, idx) => (
              <div
                key={idx}
                className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6 hover:border-sky-500/30 transition-all group"
              >
                <div className="text-4xl mb-4 group-hover:scale-110 transition-transform">
                  {feature.icon}
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">{feature.title}</h3>
                <p className="text-slate-400 text-sm">{feature.desc}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* File Content Preview Modal */}
      {previewFile && result && (
        <FileContentPreview
          owner={result.repoInfo.owner}
          repo={result.repoInfo.repo}
          filePath={previewFile.path}
          fileName={previewFile.name}
          onClose={() => setPreviewFile(null)}
        />
      )}

      {/* AI Chat Panel */}
      {isChatOpen && result && (
        <AIChat
          isOpen={isChatOpen}
          onClose={() => setIsChatOpen(false)}
          context={{
            repoName: result.summary.projectName,
            description: result.summary.description,
            techStack: result.summary.techStack,
            architecture: result.summary.architecture,
            entryPoints: result.summary.entryPoints,
            keyComponents: result.summary.keyComponents,
          }}
        />
      )}

      {/* Compare Input Modal */}
      {result && (
        <CompareInputModal
          isOpen={isCompareModalOpen}
          onClose={() => setIsCompareModalOpen(false)}
          onSubmit={async (compareUrl) => {
            setCompareLoading(true);
            try {
              const response = await fetch('/api/compare', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ repo1Url: url, repo2Url: compareUrl }),
              });
              const data = await response.json();
              if (response.ok) {
                setComparisonResult(data);
                setIsCompareModalOpen(false);
              } else {
                alert(data.error || 'Comparison failed');
              }
            } catch (err) {
              alert('Failed to compare repositories');
            } finally {
              setCompareLoading(false);
            }
          }}
          firstRepoName={result.summary.projectName}
          isLoading={compareLoading}
        />
      )}

      {/* Comparison View */}
      {comparisonResult && (
        <ComparisonView
          repo1={comparisonResult.repo1}
          repo2={comparisonResult.repo2}
          comparisonAnalysis={comparisonResult.comparisonAnalysis}
          onClose={() => setComparisonResult(null)}
        />
      )}

      {/* GitHub Token Input Modal */}
      <GitHubTokenInput
        isOpen={isTokenModalOpen}
        onClose={() => setIsTokenModalOpen(false)}
        onSubmit={handleAnalyzeWithToken}
        repoUrl={url}
      />
    </main>
  );
}

interface FileTreeViewerProps {
  nodes: FileNode[];
  level?: number;
  parentPath?: string;
  onFileClick?: (path: string, name: string) => void;
}

function FileTreeViewer({ nodes, level = 0, parentPath = '', onFileClick }: FileTreeViewerProps) {
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const toggle = (name: string) => {
    const newExpanded = new Set(expanded);
    if (newExpanded.has(name)) {
      newExpanded.delete(name);
    } else {
      newExpanded.add(name);
    }
    setExpanded(newExpanded);
  };

  const handleClick = (node: FileNode) => {
    if (node.type === 'dir') {
      toggle(node.name);
    } else if (onFileClick) {
      const fullPath = parentPath ? `${parentPath}/${node.name}` : node.name;
      onFileClick(fullPath, node.name);
    }
  };

  return (
    <div className="font-mono text-sm">
      {nodes.map((node, idx) => (
        <div key={idx}>
          <div
            className="flex items-center gap-2 py-1 hover:bg-slate-800/50 rounded px-2 cursor-pointer"
            style={{ paddingLeft: `${level * 20 + 8}px` }}
            onClick={() => handleClick(node)}
          >
            {node.type === 'dir' ? (
              <>
                <span className="text-slate-500">
                  {expanded.has(node.name) ? '▼' : '▶'}
                </span>
                <span className="text-yellow-500">📁</span>
              </>
            ) : (
              <>
                <span className="w-4" />
                <span className="text-slate-400">📄</span>
              </>
            )}
            <span className={node.type === 'dir' ? 'text-sky-400' : 'text-slate-300'}>
              {node.name}
            </span>
            {node.size && (
              <span className="text-slate-600 text-xs ml-2">
                {(node.size / 1024).toFixed(1)} KB
              </span>
            )}
          </div>
          {node.type === 'dir' && expanded.has(node.name) && node.children && (
            <FileTreeViewer 
              nodes={node.children} 
              level={level + 1} 
              parentPath={parentPath ? `${parentPath}/${node.name}` : node.name}
              onFileClick={onFileClick}
            />
          )}
        </div>
      ))}
    </div>
  );
}
