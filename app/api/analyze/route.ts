import { NextRequest, NextResponse } from 'next/server';
import { 
  parseGitHubUrl, 
  fetchRepoInfo, 
  fetchRepoTree, 
  getImportantFiles,
  fetchFileContent 
} from '@/lib/github';
import { analyzeWithAI, generateGraphData } from '@/lib/gemini';

export async function POST(request: NextRequest) {
  try {
    const { url, token } = await request.json();
    
    if (!url) {
      return NextResponse.json(
        { error: 'GitHub URL is required' },
        { status: 400 }
      );
    }
    
    const parsed = parseGitHubUrl(url);
    if (!parsed) {
      return NextResponse.json(
        { error: 'Invalid GitHub URL' },
        { status: 400 }
      );
    }
    
    const { owner, repo } = parsed;
    
    try {
      // Fetch repo info and file tree in parallel (with token if provided)
      const [repoInfo, fileTree] = await Promise.all([
        fetchRepoInfo(owner, repo, token),
        fetchRepoTree(owner, repo, 'main', token)
      ]);
      
      // Get important files for analysis
      const importantFilePaths = getImportantFiles(fileTree);
      
      // Fetch content of important files (with token if provided)
      const importantFiles = await Promise.all(
        importantFilePaths.map(async (path) => {
          try {
            const content = await fetchFileContent(owner, repo, path, token);
            return { path, content };
          } catch {
            return null;
          }
        })
      );
      
      const validImportantFiles = importantFiles.filter((f): f is { path: string; content: string } => f !== null);
      
      // Analyze with AI (uses fallback API keys internally)
      const summary = await analyzeWithAI(repoInfo, fileTree, validImportantFiles);
      
      // Generate graph data
      const graphData = generateGraphData(fileTree, summary);
      
      return NextResponse.json({
        success: true,
        repoInfo,
        summary,
        graphData,
        fileTree
      });
      
    } catch (error) {
      // Check if it's a 404 error (might be private repo)
      if (error instanceof Error && error.message.includes('404')) {
        return NextResponse.json(
          { 
            error: 'Repository not found or private. For private repositories, please provide a GitHub token.',
            isPrivate: true 
          },
          { status: 404 }
        );
      }
      throw error;
    }
    
  } catch (error) {
    console.error('Analysis error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'An error occurred' },
      { status: 500 }
    );
  }
}
