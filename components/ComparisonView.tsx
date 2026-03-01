'use client';

import React, { useState, useRef } from 'react';
import ForceGraph from '@/components/ForceGraph';
import { GraphData } from '@/lib/gemini';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
interface AnalysisResult {
  success: boolean;
  repoInfo: {
    owner: string;
    repo: string;
    description: string;
    stars: number;
    language: string;
  };
  summary: {
    projectName: string;
    description: string;
    techStack: string[];
    architecture: string;
    entryPoints: string[];
    keyComponents: Array<{
      name: string;
      type: string;
      description: string;
      files: string[];
      connections: string[];
    }>;
  };
  graphData: GraphData;
}

interface ComparisonViewProps {
  repo1: AnalysisResult;
  repo2: AnalysisResult;
  comparisonAnalysis: string;
  onClose: () => void;
}

export default function ComparisonView({
  repo1,
  repo2,
  comparisonAnalysis,
  onClose
}: ComparisonViewProps) {
  const [activeSide, setActiveSide] = useState<'left' | 'right' | 'both'>('both');
  const [isExporting, setIsExporting] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);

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
    };
    return icons[tech.toLowerCase()] || '🔧';
  };

  // Find differences
  const commonTech = repo1.summary.techStack.filter(t => 
    repo2.summary.techStack.some(t2 => t2.toLowerCase() === t.toLowerCase())
  );
  const uniqueToRepo1 = repo1.summary.techStack.filter(t => 
    !repo2.summary.techStack.some(t2 => t2.toLowerCase() === t.toLowerCase())
  );
  const uniqueToRepo2 = repo2.summary.techStack.filter(t =>
    !repo1.summary.techStack.some(t2 => t2.toLowerCase() === t.toLowerCase())
  );

  const handleExportPDF = async () => {
    if (!contentRef.current) return;

    setIsExporting(true);
    try {
      const canvas = await html2canvas(contentRef.current, {
        scale: 2,
        backgroundColor: '#0f172a',
        logging: false,
        useCORS: true,
        allowTaint: true,
        windowWidth: contentRef.current.scrollWidth,
        windowHeight: contentRef.current.scrollHeight,
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');

      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      const imgWidth = canvas.width;
      const imgHeight = canvas.height;
      const ratio = Math.min(pdfWidth / imgWidth, pdfHeight / imgHeight);

      const imgX = (pdfWidth - imgWidth * ratio) / 2;
      let imgY = 10;

      pdf.setFillColor(15, 23, 42);
      pdf.rect(0, 0, pdfWidth, pdfHeight, 'F');

      pdf.setTextColor(255, 255, 255);
      pdf.setFontSize(16);
      pdf.text(`Comparison: ${repo1.summary.projectName} vs ${repo2.summary.projectName}`, 10, 10);

      pdf.addImage(imgData, 'PNG', imgX, imgY + 10, imgWidth * ratio, imgHeight * ratio);

      const timestamp = new Date().toISOString().split('T')[0];
      pdf.save(`archiscan-comparison-${timestamp}.pdf`);
    } catch (error) {
      console.error('PDF export failed:', error);
      alert('Failed to export PDF. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950 overflow-auto">
      {/* Header */}
      <div className="sticky top-0 z-50 bg-slate-900/95 backdrop-blur-xl border-b border-slate-800 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
            <div>
              <h2 className="text-xl font-bold text-white">Comparing Repositories</h2>
              <p className="text-sm text-slate-400">
                {repo1.summary.projectName} vs {repo2.summary.projectName}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleExportPDF}
              disabled={isExporting}
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-orange-600 to-red-600 hover:from-orange-500 hover:to-red-500 text-white text-sm font-medium rounded-lg transition-all disabled:opacity-50"
            >
              {isExporting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Exporting...</span>
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  Download PDF
                </>
              )}
            </button>
            <div className="flex items-center gap-2 bg-slate-800 rounded-lg p-1">
              <button
                onClick={() => setActiveSide('left')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  activeSide === 'left' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {repo1.summary.projectName}
              </button>
              <button
                onClick={() => setActiveSide('both')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  activeSide === 'both' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Both
              </button>
              <button
                onClick={() => setActiveSide('right')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  activeSide === 'right' ? 'bg-pink-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {repo2.summary.projectName}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div ref={contentRef} className="max-w-7xl mx-auto px-6 py-6">
        {/* Comparison Summary */}
        <div className="bg-gradient-to-r from-sky-500/10 via-violet-500/10 to-pink-500/10 rounded-2xl p-6 border border-slate-700 mb-6">
          <h3 className="text-lg font-semibold text-white mb-4">🤖 AI Analysis</h3>
          <div 
            className="text-slate-300 leading-relaxed whitespace-pre-wrap"
            dangerouslySetInnerHTML={{ 
              __html: comparisonAnalysis
              .replace(/\*\*(.*?)\*\*/g, '<strong class="text-white">$1</strong>')
              .replace(/`([^`]+)`/g, '<code class="bg-slate-800 px-1.5 py-0.5 rounded text-sky-300">$1</code>')
              .replace(/\n/g, '<br />')
            }}
          />
        </div>

        {/* Tech Stack Comparison */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="bg-slate-900/50 rounded-xl p-4 border border-slate-800">
            <h4 className="text-sm font-medium text-sky-400 mb-3">Common Technologies</h4>
            <div className="flex flex-wrap gap-2">
              {commonTech.length > 0 ? commonTech.map((tech, i) => (
                <span key={i} className="px-2 py-1 bg-slate-800 rounded text-xs text-slate-300">
                  {getTechIcon(tech)} {tech}
                </span>
              )) : (
                <span className="text-xs text-slate-500">No common technologies</span>
              )}
            </div>
          </div>
          <div className="bg-slate-900/50 rounded-xl p-4 border border-slate-800">
            <h4 className="text-sm font-medium text-emerald-400 mb-3">Unique to {repo1.summary.projectName}</h4>
            <div className="flex flex-wrap gap-2">
              {uniqueToRepo1.length > 0 ? uniqueToRepo1.map((tech, i) => (
                <span key={i} className="px-2 py-1 bg-slate-800 rounded text-xs text-slate-300">
                  {getTechIcon(tech)} {tech}
                </span>
              )) : (
                <span className="text-xs text-slate-500">No unique technologies</span>
              )}
            </div>
          </div>
          <div className="bg-slate-900/50 rounded-xl p-4 border border-slate-800">
            <h4 className="text-sm font-medium text-pink-400 mb-3">Unique to {repo2.summary.projectName}</h4>
            <div className="flex flex-wrap gap-2">
              {uniqueToRepo2.length > 0 ? uniqueToRepo2.map((tech, i) => (
                <span key={i} className="px-2 py-1 bg-slate-800 rounded text-xs text-slate-300">
                  {getTechIcon(tech)} {tech}
                </span>
              )) : (
                <span className="text-xs text-slate-500">No unique technologies</span>
              )}
            </div>
          </div>
        </div>

        {/* Architecture Graphs */}
        <div className={`grid gap-6 ${activeSide === 'both' ? 'grid-cols-2' : 'grid-cols-1'}`}>
          {(activeSide === 'left' || activeSide === 'both') && (
            <div className="bg-slate-900/50 rounded-2xl border border-slate-800 overflow-hidden">
              <div className="p-4 border-b border-slate-800 bg-gradient-to-r from-sky-500/10 to-transparent">
                <h3 className="font-semibold text-white">{repo1.summary.projectName}</h3>
                <p className="text-sm text-slate-400">{repo1.summary.description}</p>
              </div>
              <div className="h-[500px]">
                <ForceGraph data={repo1.graphData} repoName={repo1.repoInfo.repo} />
              </div>
            </div>
          )}
          {(activeSide === 'right' || activeSide === 'both') && (
            <div className="bg-slate-900/50 rounded-2xl border border-slate-800 overflow-hidden">
              <div className="p-4 border-b border-slate-800 bg-gradient-to-r from-pink-500/10 to-transparent">
                <h3 className="font-semibold text-white">{repo2.summary.projectName}</h3>
                <p className="text-sm text-slate-400">{repo2.summary.description}</p>
              </div>
              <div className="h-[500px]">
                <ForceGraph data={repo2.graphData} repoName={repo2.repoInfo.repo} />
              </div>
            </div>
          )}
        </div>

        {/* Architecture Comparison */}
        <div className="grid grid-cols-2 gap-6 mt-6">
          <div className="bg-slate-900/50 rounded-xl p-5 border border-slate-800">
            <h4 className="text-sm font-medium text-slate-400 mb-2">{repo1.summary.projectName} Architecture</h4>
            <p className="text-white">{repo1.summary.architecture}</p>
            <div className="mt-3">
              <p className="text-xs text-slate-500 mb-2">Entry Points:</p>
              <ul className="space-y-1">
                {repo1.summary.entryPoints.slice(0, 3).map((entry, i) => (
                  <li key={i} className="text-xs text-slate-300 font-mono">{entry}</li>
                ))}
              </ul>
            </div>
          </div>
          <div className="bg-slate-900/50 rounded-xl p-5 border border-slate-800">
            <h4 className="text-sm font-medium text-slate-400 mb-2">{repo2.summary.projectName} Architecture</h4>
            <p className="text-white">{repo2.summary.architecture}</p>
            <div className="mt-3">
              <p className="text-xs text-slate-500 mb-2">Entry Points:</p>
              <ul className="space-y-1">
                {repo2.summary.entryPoints.slice(0, 3).map((entry, i) => (
                  <li key={i} className="text-xs text-slate-300 font-mono">{entry}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
