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
    const { url } = await request.json();
    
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
    const apiKey = process.env.GROQ_API_KEY;
    
    if (!apiKey) {
      return NextResponse.json(
        { error: 'Groq API key not configured' },
        { status: 500 }
      );
    }
    
    // Fetch repo info and file tree in parallel
    const [repoInfo, fileTree] = await Promise.all([
      fetchRepoInfo(owner, repo),
      fetchRepoTree(owner, repo)
    ]);
    
    // Get important files for analysis
    const importantFilePaths = getImportantFiles(fileTree);
    
    // Fetch content of important files
    const importantFiles = await Promise.all(
      importantFilePaths.map(async (path) => {
        try {
          const content = await fetchFileContent(owner, repo, path);
          return { path, content };
        } catch {
          return null;
        }
      })
    );
    
    const validImportantFiles = importantFiles.filter((f): f is { path: string; content: string } => f !== null);
    
    // Analyze with AI
    const summary = await analyzeWithAI(apiKey, repoInfo, fileTree, validImportantFiles);
    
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
    console.error('Analysis error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'An error occurred' },
      { status: 500 }
    );
  }
}
