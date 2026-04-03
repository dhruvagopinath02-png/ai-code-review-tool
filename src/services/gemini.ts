const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`;

export interface ReviewResult {
  overallRating: string;
  ratingScore: number;
  summary: string;
  bugs: { title: string; severity: 'critical' | 'warning' | 'info'; description: string; fix: string }[];
  improvements: { title: string; description: string; suggestion: string }[];
  documentation: string;
}

async function callGemini(prompt: string): Promise<string> {
  const response = await fetch(GEMINI_API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.4,
        maxOutputTokens: 8192,
      },
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Gemini API error: ${response.status} - ${err}`);
  }

  const data = await response.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
}

export async function fetchGitHubRepoCode(repoUrl: string): Promise<string> {
  // Extract owner/repo from URL
  const match = repoUrl.match(/github\.com\/([^/]+)\/([^/]+)/);
  if (!match) throw new Error('Invalid GitHub URL. Please use format: https://github.com/owner/repo');

  const [, owner, repo] = match;
  const cleanRepo = repo.replace(/\.git$/, '');
  
  // Fetch repository tree
  const treeRes = await fetch(`https://api.github.com/repos/${owner}/${cleanRepo}/git/trees/main?recursive=1`);
  
  if (!treeRes.ok) {
    // Try master branch
    const masterRes = await fetch(`https://api.github.com/repos/${owner}/${cleanRepo}/git/trees/master?recursive=1`);
    if (!masterRes.ok) throw new Error('Could not fetch repository. Make sure it is public and the URL is correct.');
    const masterData = await masterRes.json();
    return await fetchFilesFromTree(owner, cleanRepo, masterData.tree);
  }

  const data = await treeRes.json();
  return await fetchFilesFromTree(owner, cleanRepo, data.tree);
}

async function fetchFilesFromTree(owner: string, repo: string, tree: any[]): Promise<string> {
  const codeExtensions = ['.ts', '.tsx', '.js', '.jsx', '.py', '.java', '.go', '.rs', '.cpp', '.c', '.h', '.css', '.html', '.json', '.yaml', '.yml', '.md'];
  const ignorePaths = ['node_modules', 'dist', 'build', '.git', 'vendor', '__pycache__', '.next'];
  
  const codeFiles = tree.filter((item: any) => {
    if (item.type !== 'blob') return false;
    if (ignorePaths.some(p => item.path.includes(p))) return false;
    return codeExtensions.some(ext => item.path.endsWith(ext));
  }).slice(0, 15); // Limit to 15 files to stay within token limits

  let combinedCode = '';
  for (const file of codeFiles) {
    try {
      const res = await fetch(`https://api.github.com/repos/${owner}/${repo}/contents/${file.path}`);
      if (!res.ok) continue;
      const fileData = await res.json();
      const content = atob(fileData.content);
      combinedCode += `\n// ===== FILE: ${file.path} =====\n${content}\n`;
    } catch {
      continue;
    }
  }

  if (!combinedCode) throw new Error('Could not fetch any code files from the repository.');
  return combinedCode;
}

export async function analyzeCode(code: string): Promise<ReviewResult> {
  const prompt = `You are a senior software engineer performing a thorough code review. Analyze the following code and return your review in STRICT JSON format only (no markdown, no backticks, no extra text).

The JSON must follow this exact schema:
{
  "overallRating": "A letter grade (A+, A, A-, B+, B, B-, C+, C, C-, D, F)",
  "ratingScore": <number from 0-100>,
  "summary": "A 2-3 sentence summary of the code quality",
  "bugs": [
    {
      "title": "Short bug title",
      "severity": "critical" | "warning" | "info",
      "description": "What the bug is",
      "fix": "How to fix it with code example"
    }
  ],
  "improvements": [
    {
      "title": "Improvement title",
      "description": "What can be improved",
      "suggestion": "Suggested code or approach"
    }
  ],
  "documentation": "Auto-generated markdown documentation for this code including: overview, functions/classes, parameters, return types, usage examples"
}

If there are no bugs, return an empty array for bugs. Same for improvements.
Be thorough, specific, and provide real actionable code fixes.

CODE TO REVIEW:
${code}`;

  const raw = await callGemini(prompt);

  // Try to find JSON in the response
  let jsonStr = raw;
  const jsonMatch = raw.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    jsonStr = jsonMatch[0];
  }

  try {
    const parsed = JSON.parse(jsonStr);
    return {
      overallRating: parsed.overallRating || 'N/A',
      ratingScore: parsed.ratingScore || 0,
      summary: parsed.summary || '',
      bugs: parsed.bugs || [],
      improvements: parsed.improvements || [],
      documentation: parsed.documentation || '',
    };
  } catch {
    // If parsing fails, create structured result from raw text
    return {
      overallRating: 'B',
      ratingScore: 70,
      summary: 'Analysis completed. The AI response could not be structured perfectly, but here is the raw analysis.',
      bugs: [],
      improvements: [{ title: 'Raw Analysis', description: raw, suggestion: '' }],
      documentation: 'Documentation generation encountered an issue. Please try again.',
    };
  }
}
