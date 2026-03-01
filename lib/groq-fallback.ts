const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const MODEL = 'llama-3.3-70b-versatile';

// Get all API keys from environment
function getApiKeys(): string[] {
  const keys = [
    process.env.GROQ_API_KEY_1,
    process.env.GROQ_API_KEY_2,
    process.env.GROQ_API_KEY_3,
  ].filter((key): key is string => !!key);
  
  return keys;
}

// Check if error is rate limit or credit related
function isRateLimitError(error: string): boolean {
  const rateLimitPatterns = [
    'rate_limit',
    'credits',
    'exceeded',
    'quota',
    'limit',
    '429',
    '403'
  ];
  return rateLimitPatterns.some(pattern => 
    error.toLowerCase().includes(pattern)
  );
}

// Make API call with fallback
export async function callGroqWithFallback(
  messages: any[],
  temperature: number = 0.3,
  maxTokens: number = 600
): Promise<{ success: true; content: string } | { success: false; error: string }> {
  const apiKeys = getApiKeys();
  
  if (apiKeys.length === 0) {
    return { success: false, error: 'No API keys configured' };
  }
  
  let lastError = '';
  
  for (let i = 0; i < apiKeys.length; i++) {
    const apiKey = apiKeys[i];
    
    try {
      const response = await fetch(GROQ_API_URL, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: MODEL,
          messages,
          temperature,
          max_tokens: maxTokens,
        })
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        
        // If rate limit or credits error, try next key
        if (isRateLimitError(errorText) && i < apiKeys.length - 1) {
          console.log(`Key ${i + 1} rate limited, trying next...`);
          lastError = errorText;
          continue;
        }
        
        throw new Error(`Groq API error: ${errorText}`);
      }
      
      const data = await response.json();
      const content = data.choices?.[0]?.message?.content;
      
      if (!content) {
        throw new Error('No content in response');
      }
      
      return { success: true, content };
      
    } catch (error) {
      lastError = error instanceof Error ? error.message : 'Unknown error';
      
      // If it's a rate limit error and we have more keys, continue
      if (isRateLimitError(lastError) && i < apiKeys.length - 1) {
        console.log(`Key ${i + 1} failed, trying next...`);
        continue;
      }
      
      // Otherwise return the error
      return { success: false, error: lastError };
    }
  }
  
  return { 
    success: false, 
    error: `All API keys exhausted. Last error: ${lastError}` 
  };
}
