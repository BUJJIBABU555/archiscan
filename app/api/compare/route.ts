import { NextRequest, NextResponse } from 'next/server';
import { 
  parseGitHubUrl, 
  fetchRepoInfo, 
  fetchRepoTree, 
  getImportantFiles,
  fetchFileContent 
} from '@/lib/github';
import { analyzeWithAI, generateGraphData } from '@/lib/gemini';
import { callGroqWithFallback } from '@/lib/groq-fallback';

export async function POST(request: NextRequest) {
  try {
    const { repo1Url, repo2Url } = await request.json();
    
    if (!repo1Url || !repo2Url) {
      return NextResponse.json(
        { error: 'Both repository URLs are required' },
        { status: 400 }
      );
    }

    // Parse both URLs
    const parsed1 = parseGitHubUrl(repo1Url);
    const parsed2 = parseGitHubUrl(repo2Url);
    
    if (!parsed1 || !parsed2) {
      return NextResponse.json(
        { error: 'Invalid GitHub URL(s)' },
        { status: 400 }
      );
    }

    // Analyze both repos in parallel
    const [result1, result2] = await Promise.all([
      analyzeRepo(parsed1.owner, parsed1.repo),
      analyzeRepo(parsed2.owner, parsed2.repo)
    ]);

    // Generate AI comparison
    const comparisonAnalysis = await generateComparison(
      result1.summary,
      result2.summary
    );

    return NextResponse.json({
      success: true,
      repo1: result1,
      repo2: result2,
      comparisonAnalysis
    });

  } catch (error) {
    console.error('Comparison error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'An error occurred' },
      { status: 500 }
    );
  }
}

async function analyzeRepo(owner: string, repo: string) {
  const [repoInfo, fileTree] = await Promise.all([
    fetchRepoInfo(owner, repo),
    fetchRepoTree(owner, repo)
  ]);

  const importantFilePaths = getImportantFiles(fileTree);
  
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
  
  const summary = await analyzeWithAI(repoInfo, fileTree, validImportantFiles);
  const graphData = generateGraphData(fileTree, summary);

  return {
    success: true,
    repoInfo,
    summary,
    graphData,
    fileTree
  };
}

async function generateComparison(
  summary1: any,
  summary2: any
): Promise<string> {
  const prompt = `Compare these two codebases and provide a concise analysis:

REPO 1: ${summary1.projectName}
- Description: ${summary1.description}
- Tech Stack: ${summary1.techStack.join(', ')}
- Architecture: ${summary1.architecture}
- Key Components: ${summary1.keyComponents.map((c: any) => c.name).join(', ')}

REPO 2: ${summary2.projectName}
- Description: ${summary2.description}
- Tech Stack: ${summary2.techStack.join(', ')}
- Architecture: ${summary2.architecture}
- Key Components: ${summary2.keyComponents.map((c: any) => c.name).join(', ')}

Provide a brief comparison covering:
1. Main differences in architecture/approach
2. Tech stack differences and similarities
3. Which one might be better for what use cases
4. Key distinguishing features

Be concise - max 4-5 bullet points. Focus on practical differences developers care about.`;

  const result = await callGroqWithFallback(
    [{ role: 'user', content: prompt }],
    0.3,
    600
  );

  if (!result.success) {
    throw new Error(result.error);
  }

  return result.content;
}
