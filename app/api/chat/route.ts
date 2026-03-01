import { NextRequest, NextResponse } from 'next/server';
import { callGroqWithFallback } from '@/lib/groq-fallback';

export async function POST(request: NextRequest) {
  try {
    const { messages, context } = await request.json();
    
    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json(
        { error: 'Messages array is required' },
        { status: 400 }
      );
    }

    // Build system prompt with codebase context
    const systemPrompt = buildSystemPrompt(context);

    const result = await callGroqWithFallback(
      [
        { role: 'system', content: systemPrompt },
        ...messages
      ],
      0.3,
      600
    );

    if (!result.success) {
      throw new Error(result.error);
    }

    return NextResponse.json({
      success: true,
      reply: result.content,
    });

  } catch (error) {
    console.error('Chat error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'An error occurred' },
      { status: 500 }
    );
  }
}

function buildSystemPrompt(context: {
  repoName: string;
  description: string;
  techStack: string[];
  architecture: string;
  entryPoints: string[];
  keyComponents: any[];
  importantFiles?: { path: string; content: string }[];
}): string {
  const filesContext = context.importantFiles 
    ? context.importantFiles.map(f => `\n--- ${f.path} ---\n${f.content.slice(0, 800)}`).join('\n')
    : '';

  return `You are an expert code analyst helping developers understand a GitHub repository.

Repository: ${context.repoName}
Description: ${context.description}
Tech Stack: ${context.techStack.join(', ')}
Architecture: ${context.architecture}

Key Components:
${context.keyComponents.map((c: any) => `- ${c.name}: ${c.description}`).join('\n')}

Entry Points:
${context.entryPoints.join(', ')}

Important Files:
${filesContext}

CRITICAL INSTRUCTIONS:
1. **BE CONCISE** - Maximum 3-4 sentences per answer
2. **GET TO THE POINT** - Answer immediately, no fluff
3. **USE BULLET POINTS** - Lists are better than paragraphs
4. **CITE FILES** - Always mention specific files like src/auth.js
5. **NO INTRODUCTION** - Don't say "This codebase is..." just answer
6. **NO CONCLUSION** - Don't end with "In summary..." or "I hope this helps"

Example GOOD response:
- Main entry: index.js
- Handles HTTP requests via src/routes.js
- Uses Express.js middleware in src/middleware/

Example BAD response:
"This is a comprehensive Node.js application that provides various functionality through a well-structured architecture. The project leverages modern JavaScript patterns and includes multiple modules that work together..." [TOO LONG]

Be brief. Be specific. Help them code faster.`;
}
