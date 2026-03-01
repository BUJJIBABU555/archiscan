'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import html2canvas from 'html2canvas';
import { GraphData, GraphNode } from '@/lib/gemini';

interface ForceGraphProps {
  data: GraphData;
  onNodeClick?: (node: GraphNode) => void;
  repoName?: string;
}

export default function ForceGraph({ data, onNodeClick, repoName }: ForceGraphProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const graphRef = useRef<HTMLDivElement>(null);
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 });
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    if (containerRef.current) {
      const { width, height } = containerRef.current.getBoundingClientRect();
      setDimensions({ width, height });
    }
  }, []);

  useEffect(() => {
    if (!svgRef.current || !data.nodes.length) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const { width, height } = dimensions;
    const margin = { top: 20, right: 20, bottom: 20, left: 20 };

    // Create zoom behavior
    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.1, 4])
      .on('zoom', (event) => {
        g.attr('transform', event.transform);
      });

    svg.call(zoom);

    const g = svg.append('g');

    // Color scale based on group
    const colorScale = d3.scaleOrdinal<string>()
      .domain(['0', '1', '2', '3', '4', '5', '6', '99', '100'])
      .range([
        '#0ea5e9', // Root - sky blue
        '#8b5cf6', // Group 1 - violet
        '#ec4899', // Group 2 - pink
        '#10b981', // Group 3 - emerald
        '#f59e0b', // Group 4 - amber
        '#06b6d4', // Group 5 - cyan
        '#f97316', // Group 6 - orange
        '#84cc16', // Entry points - lime
        '#6366f1'  // Config - indigo
      ]);

    // Size scale based on node size
    const sizeScale = d3.scaleLinear()
      .domain([10, 50])
      .range([20, 80]);

    // Create simulation
    const simulation = d3.forceSimulation(data.nodes as any)
      .force('link', d3.forceLink(data.links).id((d: any) => d.id).distance(100))
      .force('charge', d3.forceManyBody().strength(-300))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collision', d3.forceCollide().radius((d: any) => sizeScale(d.size) + 10));

    // Draw links
    const link = g.append('g')
      .attr('stroke', '#334155')
      .attr('stroke-opacity', 0.6)
      .selectAll('line')
      .data(data.links)
      .join('line')
      .attr('stroke-width', (d: any) => Math.sqrt(d.value) * 2);

    // Draw nodes
    const node = g.append('g')
      .selectAll('g')
      .data(data.nodes)
      .join('g')
      .attr('class', 'node')
      .style('cursor', 'pointer')
      .call(d3.drag<any, any>()
        .on('start', dragstarted)
        .on('drag', dragged)
        .on('end', dragended));

    // Add circles to nodes
    node.append('circle')
      .attr('r', (d: any) => sizeScale(d.size))
      .attr('fill', (d: any) => colorScale(String(d.group)))
      .attr('stroke', '#1e293b')
      .attr('stroke-width', 2)
      .style('filter', 'drop-shadow(0 4px 6px rgba(0, 0, 0, 0.3))');

    // Add glow effect for root and entry points
    node.filter((d: any) => d.type === 'root' || d.type === 'entry')
      .append('circle')
      .attr('r', (d: any) => sizeScale(d.size) + 8)
      .attr('fill', 'none')
      .attr('stroke', (d: any) => colorScale(String(d.group)))
      .attr('stroke-width', 2)
      .attr('opacity', 0.3)
      .style('animation', 'pulse 2s ease-in-out infinite');

    // Add labels
    node.append('text')
      .text((d: any) => d.name.length > 15 ? d.name.slice(0, 15) + '...' : d.name)
      .attr('x', 0)
      .attr('y', (d: any) => sizeScale(d.size) + 18)
      .attr('text-anchor', 'middle')
      .attr('fill', '#e2e8f0')
      .attr('font-size', '12px')
      .attr('font-weight', '500')
      .style('pointer-events', 'none');

    // Add icons based on type
    node.filter((d: any) => d.type === 'root')
      .append('text')
      .text('📦')
      .attr('text-anchor', 'middle')
      .attr('dy', '0.35em')
      .attr('font-size', (d: any) => `${sizeScale(d.size) / 2}px`)
      .style('pointer-events', 'none');

    node.filter((d: any) => d.type === 'folder')
      .append('text')
      .text('📁')
      .attr('text-anchor', 'middle')
      .attr('dy', '0.35em')
      .attr('font-size', (d: any) => `${sizeScale(d.size) / 2}px`)
      .style('pointer-events', 'none');

    node.filter((d: any) => d.type === 'entry')
      .append('text')
      .text('🚀')
      .attr('text-anchor', 'middle')
      .attr('dy', '0.35em')
      .attr('font-size', (d: any) => `${sizeScale(d.size) / 2}px`)
      .style('pointer-events', 'none');

    node.filter((d: any) => d.type === 'config')
      .append('text')
      .text('⚙️')
      .attr('text-anchor', 'middle')
      .attr('dy', '0.35em')
      .attr('font-size', (d: any) => `${sizeScale(d.size) / 2}px`)
      .style('pointer-events', 'none');

    node.filter((d: any) => d.type === 'file')
      .append('text')
      .text('📄')
      .attr('text-anchor', 'middle')
      .attr('dy', '0.35em')
      .attr('font-size', (d: any) => `${sizeScale(d.size) / 2}px`)
      .style('pointer-events', 'none');

    // Click handler
    node.on('click', (event: any, d: any) => {
      event.stopPropagation();
      setSelectedNode(d);
      if (onNodeClick) {
        onNodeClick(d);
      }
    });

    // Hover effects
    node.on('mouseenter', function(event: any, d: any) {
      d3.select(this).select('circle')
        .transition()
        .duration(200)
        .attr('stroke', '#38bdf8')
        .attr('stroke-width', 4);
      
      // Highlight connected links
      link.attr('stroke', (l: any) => 
        (l.source.id === d.id || l.target.id === d.id) ? '#38bdf8' : '#334155'
      ).attr('stroke-opacity', (l: any) => 
        (l.source.id === d.id || l.target.id === d.id) ? 1 : 0.2
      );
    });

    node.on('mouseleave', function() {
      d3.select(this).select('circle')
        .transition()
        .duration(200)
        .attr('stroke', '#1e293b')
        .attr('stroke-width', 2);
      
      link.attr('stroke', '#334155')
        .attr('stroke-opacity', 0.6);
    });

    // Update positions on tick
    simulation.on('tick', () => {
      link
        .attr('x1', (d: any) => d.source.x)
        .attr('y1', (d: any) => d.source.y)
        .attr('x2', (d: any) => d.target.x)
        .attr('y2', (d: any) => d.target.y);

      node.attr('transform', (d: any) => `translate(${d.x},${d.y})`);
    });

    // Drag functions
    function dragstarted(event: any, d: any) {
      if (!event.active) simulation.alphaTarget(0.3).restart();
      d.fx = d.x;
      d.fy = d.y;
    }

    function dragged(event: any, d: any) {
      d.fx = event.x;
      d.fy = event.y;
    }

    function dragended(event: any, d: any) {
      if (!event.active) simulation.alphaTarget(0);
      d.fx = null;
      d.fy = null;
    }

    // Cleanup
    return () => {
      simulation.stop();
    };
  }, [data, dimensions, onNodeClick]);

  const handleExport = async () => {
    if (!containerRef.current) return;
    
    setIsExporting(true);
    try {
      // Wait a moment for any animations to settle
      await new Promise(resolve => setTimeout(resolve, 500));
      
      const canvas = await html2canvas(containerRef.current, {
        backgroundColor: '#0f172a', // Match the dark background
        scale: 2, // High resolution
        logging: false,
        useCORS: true,
        allowTaint: true,
      });
      
      // Convert to PNG and download
      const link = document.createElement('a');
      const timestamp = new Date().toISOString().split('T')[0];
      const filename = repoName 
        ? `archiscan-${repoName}-${timestamp}.png`
        : `archiscan-${timestamp}.png`;
      
      link.download = filename;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (error) {
      console.error('Export failed:', error);
      alert('Failed to export image. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div ref={containerRef} className="relative w-full h-full">
      {/* Export Button */}
      <button
        onClick={handleExport}
        disabled={isExporting}
        className="absolute top-4 right-4 z-10 px-4 py-2 bg-slate-800/90 backdrop-blur-sm border border-slate-700 rounded-lg text-sm text-white hover:bg-slate-700 transition-all flex items-center gap-2 shadow-lg disabled:opacity-50"
      >
        {isExporting ? (
          <>
            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            <span>Exporting...</span>
          </>
        ) : (
          <>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            <span>Export PNG</span>
          </>
        )}
      </button>

      <svg
        ref={svgRef}
        width={dimensions.width}
        height={dimensions.height}
        className="w-full h-full"
      />
      
      {selectedNode && (
        <div className="absolute bottom-4 left-4 bg-slate-800/90 backdrop-blur-sm border border-slate-700 rounded-xl p-4 max-w-sm shadow-2xl">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-2xl">
              {selectedNode.type === 'root' && '📦'}
              {selectedNode.type === 'folder' && '📁'}
              {selectedNode.type === 'file' && '📄'}
              {selectedNode.type === 'entry' && '🚀'}
              {selectedNode.type === 'config' && '⚙️'}
            </span>
            <h3 className="text-lg font-bold text-white">{selectedNode.name}</h3>
          </div>
          {selectedNode.description && (
            <p className="text-slate-300 text-sm">{selectedNode.description}</p>
          )}
          <button
            onClick={() => setSelectedNode(null)}
            className="mt-3 text-xs text-slate-400 hover:text-white transition-colors"
          >
            Close
          </button>
        </div>
      )}
    </div>
  );
}
