export interface FileNode {
  name: string;
  path: string;
  type: 'file' | 'dir';
  size?: number;
  children?: FileNode[];
  content?: string;
}

export interface RepoInfo {
  owner: string;
  repo: string;
  defaultBranch: string;
  description: string;
  stars: number;
  language: string;
}

export function parseGitHubUrl(url: string): { owner: string; repo: string } | null {
  const patterns = [
    /github\.com\/([^\/]+)\/([^\/]+)/,
    /github\.com\/([^\/]+)\/([^\/]+)\/.*/,
  ];
  
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) {
      return { owner: match[1], repo: match[2].replace(/\.git$/, '') };
    }
  }
  return null;
}

export async function fetchRepoInfo(owner: string, repo: string): Promise<RepoInfo> {
  const response = await fetch(`https://api.github.com/repos/${owner}/${repo}`, {
    headers: {
      'Accept': 'application/vnd.github.v3+json',
      'User-Agent': 'ArchiScan'
    }
  });
  
  if (!response.ok) {
    throw new Error(`Failed to fetch repo info: ${response.statusText}`);
  }
  
  const data = await response.json();
  return {
    owner,
    repo,
    defaultBranch: data.default_branch,
    description: data.description || '',
    stars: data.stargazers_count,
    language: data.language || 'Unknown'
  };
}

export async function fetchRepoTree(owner: string, repo: string, branch: string = 'main'): Promise<FileNode[]> {
  // Try to get the default branch if main doesn't exist
  let treeSha = branch;
  
  try {
    const refResponse = await fetch(`https://api.github.com/repos/${owner}/${repo}/git/refs/heads/${branch}`, {
      headers: {
        'Accept': 'application/vnd.github.v3+json',
        'User-Agent': 'ArchiScan'
      }
    });
    
    if (!refResponse.ok) {
      // Try master branch
      const masterResponse = await fetch(`https://api.github.com/repos/${owner}/${repo}/git/refs/heads/master`, {
        headers: {
          'Accept': 'application/vnd.github.v3+json',
          'User-Agent': 'ArchiScan'
        }
      });
      
      if (masterResponse.ok) {
        const masterData = await masterResponse.json();
        treeSha = masterData.object.sha;
      } else {
        throw new Error('Could not find main or master branch');
      }
    } else {
      const refData = await refResponse.json();
      treeSha = refData.object.sha;
    }
  } catch (error) {
    console.error('Error fetching ref:', error);
  }
  
  const response = await fetch(`https://api.github.com/repos/${owner}/${repo}/git/trees/${treeSha}?recursive=1`, {
    headers: {
      'Accept': 'application/vnd.github.v3+json',
      'User-Agent': 'ArchiScan'
    }
  });
  
  if (!response.ok) {
    throw new Error(`Failed to fetch repo tree: ${response.statusText}`);
  }
  
  const data = await response.json();
  
  // Convert flat tree to hierarchical structure
  const root: FileNode[] = [];
  const map = new Map<string, FileNode>();
  
  for (const item of data.tree) {
    if (item.path.split('/').length > 4) continue; // Limit depth
    
    const node: FileNode = {
      name: item.path.split('/').pop() || item.path,
      path: item.path,
      type: item.type === 'tree' ? 'dir' : 'file',
      size: item.size
    };
    
    map.set(item.path, node);
    
    const parentPath = item.path.split('/').slice(0, -1).join('/');
    if (parentPath) {
      const parent = map.get(parentPath);
      if (parent) {
        if (!parent.children) parent.children = [];
        parent.children.push(node);
      }
    } else {
      root.push(node);
    }
  }
  
  return root;
}

export async function fetchFileContent(owner: string, repo: string, path: string): Promise<string> {
  const response = await fetch(`https://raw.githubusercontent.com/${owner}/${repo}/main/${path}`, {
    headers: {
      'User-Agent': 'ArchiScan'
    }
  });
  
  if (!response.ok) {
    // Try master branch
    const masterResponse = await fetch(`https://raw.githubusercontent.com/${owner}/${repo}/master/${path}`, {
      headers: {
        'User-Agent': 'ArchiScan'
      }
    });
    
    if (!masterResponse.ok) {
      throw new Error(`Failed to fetch file content: ${response.statusText}`);
    }
    
    return masterResponse.text();
  }
  
  return response.text();
}

export function getImportantFiles(files: FileNode[]): string[] {
  const importantPatterns = [
    'package.json',
    'README.md',
    'tsconfig.json',
    'next.config',
    'vite.config',
    'webpack.config',
    'Dockerfile',
    'docker-compose',
    'requirements.txt',
    'Cargo.toml',
    'go.mod',
    'pom.xml',
    'build.gradle',
    'Gemfile',
    'app.py',
    'main.py',
    'index.js',
    'index.ts',
    'main.js',
    'main.ts',
    'App.tsx',
    'App.jsx',
    'server.js',
    'server.ts'
  ];
  
  const important: string[] = [];
  
  function traverse(nodes: FileNode[], parentPath: string = '') {
    for (const node of nodes) {
      const fullPath = parentPath ? `${parentPath}/${node.name}` : node.name;
      
      if (node.type === 'file') {
        if (importantPatterns.some(pattern => node.name.toLowerCase().includes(pattern.toLowerCase()))) {
          important.push(fullPath);
        }
        // Also include entry point files
        if (['src', 'app', 'lib', 'components'].some(dir => fullPath.includes(dir))) {
          if (['index', 'main', 'app'].some(name => node.name.toLowerCase().startsWith(name))) {
            if (!important.includes(fullPath)) {
              important.push(fullPath);
            }
          }
        }
      }
      
      if (node.children && node.children.length > 0) {
        traverse(node.children, fullPath);
      }
    }
  }
  
  traverse(files);
  return important.slice(0, 10); // Limit to top 10 important files
}
