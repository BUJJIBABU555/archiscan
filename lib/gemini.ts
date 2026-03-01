import { FileNode } from './github';

export interface ArchitectureSummary {
  projectName: string;
  description: string;
  techStack: string[];
  architecture: string;
  entryPoints: string[];
  keyComponents: ComponentInfo[];
  recommendations: string[];
}

export interface ComponentInfo {
  name: string;
  type: 'folder' | 'file';
  description: string;
  files: string[];
  connections: string[];
}

export interface GraphNode {
  id: string;
  name: string;
  type: 'root' | 'folder' | 'file' | 'entry' | 'config';
  description?: string;
  size: number;
  group: number;
}

export interface GraphLink {
  source: string;
  target: string;
  value: number;
}

export interface GraphData {
  nodes: GraphNode[];
  links: GraphLink[];
}

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const MODEL = 'llama-3.3-70b-versatile';

export async function analyzeWithAI(
  apiKey: string,
  repoInfo: { owner: string; repo: string; description: string; language: string },
  fileTree: FileNode[],
  importantFiles: { path: string; content: string }[]
): Promise<ArchitectureSummary> {
  const prompt = buildAnalysisPrompt(repoInfo, fileTree, importantFiles);
  
  const response = await fetch(GROQ_API_URL, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [{
        role: 'user',
        content: prompt
      }],
      temperature: 0.2,
      max_tokens: 2048,
    })
  });
  
  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Groq API error: ${error}`);
  }
  
  const data = await response.json();
  const text = data.choices?.[0]?.message?.content;
  
  if (!text) {
    throw new Error('No response from Groq API');
  }
  
  return parseAnalysisResponse(text, repoInfo.repo);
}

function buildAnalysisPrompt(
  repoInfo: { owner: string; repo: string; description: string; language: string },
  fileTree: FileNode[],
  importantFiles: { path: string; content: string }[]
): string {
  // Simplify file tree to reduce tokens
  const simplifiedTree = fileTree.slice(0, 20).map(node => ({
    name: node.name,
    type: node.type,
    children: node.children?.slice(0, 10).map(c => c.name) || []
  }));
  const treeString = JSON.stringify(simplifiedTree, null, 2).slice(0, 3000);
  
  // Limit important files content to reduce tokens
  const filesString = importantFiles.slice(0, 5).map(f => 
    `\n--- ${f.path} ---\n${f.content.slice(0, 500)}${f.content.length > 500 ? '...' : ''}`
  ).join('\n').slice(0, 4000);
  
  return `Analyze this GitHub repository and provide a structured architecture summary.

Repository: ${repoInfo.owner}/${repoInfo.repo}
Description: ${repoInfo.description || 'N/A'}
Primary Language: ${repoInfo.language}

File Tree (simplified):
${treeString}

Important Files (excerpts):
${filesString}

Provide a JSON response with this exact structure:
{
  "projectName": "Human-readable project name",
  "description": "One sentence describing what this project does",
  "techStack": ["framework1", "framework2", "library1", "language"],
  "architecture": "Brief description of the architectural pattern",
  "entryPoints": ["src/main.js", "app/page.tsx"],
  "keyComponents": [
    {
      "name": "Component name",
      "type": "folder",
      "description": "What this component does",
      "files": ["file1.js", "file2.js"],
      "connections": ["Other components"]
    }
  ],
  "recommendations": ["Start reading from file X"]
}

Return ONLY valid JSON, no markdown.`;
}

function parseAnalysisResponse(text: string, defaultName: string): ArchitectureSummary {
  try {
    // Remove markdown code blocks if present
    const cleanText = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    
    // Extract JSON from response
    const jsonMatch = cleanText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return {
        projectName: parsed.projectName || defaultName,
        description: parsed.description || 'No description available',
        techStack: parsed.techStack || [],
        architecture: parsed.architecture || 'Unknown',
        entryPoints: parsed.entryPoints || [],
        keyComponents: parsed.keyComponents || [],
        recommendations: parsed.recommendations || []
      };
    }
  } catch (e) {
    console.error('Failed to parse AI response:', e);
  }
  
  // Fallback
  return {
    projectName: defaultName,
    description: 'Analysis unavailable',
    techStack: [],
    architecture: 'Unknown',
    entryPoints: [],
    keyComponents: [],
    recommendations: []
  };
}

export function generateGraphData(
  fileTree: FileNode[],
  summary: ArchitectureSummary
): GraphData {
  const nodes: GraphNode[] = [];
  const links: GraphLink[] = [];
  const nodeMap = new Map<string, GraphNode>();
  
  // Add root node
  const rootNode: GraphNode = {
    id: 'root',
    name: summary.projectName,
    type: 'root',
    description: summary.description,
    size: 50,
    group: 0
  };
  nodes.push(rootNode);
  nodeMap.set('root', rootNode);
  
  let groupCounter = 1;
  
  // Process key components first
  for (const component of summary.keyComponents) {
    const componentId = `comp-${component.name}`;
    const componentNode: GraphNode = {
      id: componentId,
      name: component.name,
      type: component.type === 'folder' ? 'folder' : 'file',
      description: component.description,
      size: 30,
      group: groupCounter
    };
    nodes.push(componentNode);
    nodeMap.set(componentId, componentNode);
    
    // Link to root
    links.push({
      source: 'root',
      target: componentId,
      value: 3
    });
    
    // Add files in component
    for (const file of component.files.slice(0, 5)) {
      const fileId = `file-${component.name}-${file}`;
      const fileNode: GraphNode = {
        id: fileId,
        name: file,
        type: 'file',
        size: 15,
        group: groupCounter
      };
      nodes.push(fileNode);
      nodeMap.set(fileId, fileNode);
      
      links.push({
        source: componentId,
        target: fileId,
        value: 1
      });
    }
    
    // Add connections between components
    for (const connection of component.connections) {
      const targetId = `comp-${connection}`;
      if (nodeMap.has(targetId)) {
        links.push({
          source: componentId,
          target: targetId,
          value: 2
        });
      }
    }
    
    groupCounter++;
  }
  
  // Add entry points
  for (const entryPoint of summary.entryPoints) {
    const entryId = `entry-${entryPoint}`;
    const entryNode: GraphNode = {
      id: entryId,
      name: entryPoint.split('/').pop() || entryPoint,
      type: 'entry',
      description: `Entry point: ${entryPoint}`,
      size: 25,
      group: 99
    };
    nodes.push(entryNode);
    
    links.push({
      source: 'root',
      target: entryId,
      value: 4
    });
  }
  
  // Add config files
  for (const tech of summary.techStack.slice(0, 3)) {
    const configId = `config-${tech}`;
    const configNode: GraphNode = {
      id: configId,
      name: tech,
      type: 'config',
      size: 20,
      group: 100
    };
    nodes.push(configNode);
    
    links.push({
      source: 'root',
      target: configId,
      value: 2
    });
  }
  
  return { nodes, links };
}
