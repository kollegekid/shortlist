/**
 * Mock ATS analysis — same shape a real ChatGPT/OpenAI call would return.
 * Swap the body of analyzeResume() later to call your API.
 */

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of',
  'with', 'by', 'from', 'as', 'is', 'are', 'was', 'were', 'be', 'been', 'been',
  'that', 'this', 'these', 'those', 'it', 'its', 'you', 'your', 'we', 'our',
  'they', 'their', 'will', 'can', 'may', 'should', 'must', 'have', 'has', 'had',
  'do', 'does', 'did', 'not', 'no', 'yes', 'if', 'then', 'than', 'into', 'over',
  'under', 'about', 'after', 'before', 'between', 'through', 'during', 'including',
  'against', 'among', 'such', 'other', 'more', 'most', 'some', 'any', 'all',
  'each', 'every', 'both', 'few', 'many', 'much', 'own', 'same', 'so', 'too',
  'very', 'just', 'also', 'only', 'even', 'new', 'year', 'years', 'work',
  'role', 'job', 'position', 'team', 'company', 'experience', 'required',
  'requirements', 'responsibilities', 'preferred', 'looking', 'ability',
  'strong', 'good', 'great', 'using', 'use', 'used', 'across', 'within',
])

const SAMPLE_TYPOS = [
  { word: 'recieve', suggestion: 'receive' },
  { word: 'managment', suggestion: 'management' },
  { word: 'responible', suggestion: 'responsible' },
  { word: 'acheived', suggestion: 'achieved' },
  { word: 'enviroment', suggestion: 'environment' },
  { word: 'sucessfully', suggestion: 'successfully' },
  { word: 'profesional', suggestion: 'professional' },
  { word: 'seperate', suggestion: 'separate' },
]

const FORMAT_CHECKS = [
  {
    id: 'tables',
    test: (text) => /\t{2,}|\|/.test(text),
    issue: 'Complex table-like layout detected',
    tip: 'ATS parsers often skip tables. Use simple left-aligned sections instead.',
    severity: 'warn',
  },
  {
    id: 'columns',
    test: (text) => text.split('\n').filter((l) => l.length > 100).length > 3,
    issue: 'Very long lines may indicate multi-column layout',
    tip: 'Stick to a single-column layout for better ATS parsing.',
    severity: 'warn',
  },
  {
    id: 'special',
    test: (text) => /[★●◆▶►✓✔]/.test(text),
    issue: 'Special symbols or decorative bullets found',
    tip: 'Replace symbols with plain hyphens (-) or standard bullets.',
    severity: 'warn',
  },
  {
    id: 'headers',
    test: (text) => {
      const lower = text.toLowerCase()
      const needed = ['experience', 'education', 'skills']
      return needed.filter((h) => !lower.includes(h)).length >= 2
    },
    issue: 'Missing common section headers',
    tip: 'Include clear headers like Experience, Education, and Skills.',
    severity: 'danger',
  },
  {
    id: 'contact',
    test: (text) => !/@/.test(text) && !/\d{3}[-.\s]?\d{3}[-.\s]?\d{4}/.test(text),
    issue: 'Contact details may be missing or hard to parse',
    tip: 'Put email and phone as plain text near the top of the resume.',
    severity: 'warn',
  },
  {
    id: 'length',
    test: (text) => text.trim().split(/\s+/).length < 120,
    issue: 'Resume text looks very short',
    tip: 'Add quantified achievements and relevant skills for better matching.',
    severity: 'warn',
  },
]

function extractKeywords(jd) {
  const raw = jd
    .toLowerCase()
    .replace(/[^a-z0-9+#.\-\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)

  const phrases = []
  const multiWord = jd.match(
    /\b(?:machine learning|data science|react native|node\.?js|type.?script|ci\/cd|rest apis?|unit testing|agile|scrum|product management|customer success|full[- ]?stack|front[- ]?end|back[- ]?end|cloud computing|amazon web services|google cloud|software engineer(?:ing)?|project management)\b/gi,
  )
  if (multiWord) {
    multiWord.forEach((p) => phrases.push(p.toLowerCase()))
  }

  const counts = {}
  for (const word of raw) {
    if (word.length < 3 || STOP_WORDS.has(word)) continue
    if (/^\d+$/.test(word)) continue
    counts[word] = (counts[word] || 0) + 1
  }

  const singles = Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 25)
    .map(([w]) => w)

  return [...new Set([...phrases, ...singles])].slice(0, 20)
}

function findTypos(resumeText) {
  const lower = resumeText.toLowerCase()
  const found = SAMPLE_TYPOS.filter((t) => lower.includes(t.word))
  if (found.length > 0) return found

  // Demo-friendly: surface a couple of illustrative typos when none match
  return [
    {
      word: '(none detected in sample)',
      suggestion: 'Still run a spell-check before submitting — ATS won’t catch tone, but recruiters will.',
      illustrative: true,
    },
  ]
}

function buildSuggestions(missingKeywords, formatIssues) {
  const suggestions = []

  if (missingKeywords.length > 0) {
    suggestions.push(
      `Add these JD keywords naturally into Skills and Experience: ${missingKeywords.slice(0, 6).join(', ')}.`,
    )
    suggestions.push(
      `Mirror the job title language in your summary (e.g. include "${missingKeywords[0]}" if accurate).`,
    )
  }

  if (formatIssues.length > 0) {
    suggestions.push(formatIssues[0].tip)
  }

  suggestions.push(
    'Start bullets with strong action verbs and add numbers (%, $, time saved) where possible.',
  )
  suggestions.push(
    'Save and submit as a standard .docx or text-based PDF — avoid image-only scans.',
  )

  return suggestions.slice(0, 5)
}

/**
 * @param {string} resumeText
 * @param {string} jdText
 * @returns {Promise<{
 *   matchScore: number,
 *   missingKeywords: string[],
 *   matchedKeywords: string[],
 *   formatIssues: Array<{issue: string, tip: string, severity: string}>,
 *   typos: Array<{word: string, suggestion: string, illustrative?: boolean}>,
 *   suggestions: string[],
 * }>}
 */
export async function analyzeResume(resumeText, jdText) {
  // Simulate network latency so the UI feels like a real API
  await new Promise((r) => setTimeout(r, 700 + Math.random() * 500))

  const keywords = extractKeywords(jdText || '')
  const resumeLower = (resumeText || '').toLowerCase()

  const matchedKeywords = keywords.filter((k) => resumeLower.includes(k.toLowerCase()))
  const missingKeywords = keywords.filter((k) => !resumeLower.includes(k.toLowerCase()))

  const formatIssues = FORMAT_CHECKS.filter((c) => c.test(resumeText || '')).map(
    ({ issue, tip, severity }) => ({ issue, tip, severity }),
  )

  // Always show at least one format tip in demos with clean text
  if (formatIssues.length === 0) {
    formatIssues.push({
      issue: 'No major format blockers found',
      tip: 'Keep using standard section headers and a single-column layout.',
      severity: 'ok',
    })
  }

  const typos = findTypos(resumeText || '')
  const keywordScore =
    keywords.length === 0
      ? 50
      : Math.round((matchedKeywords.length / keywords.length) * 100)
  const formatPenalty = formatIssues.filter((i) => i.severity !== 'ok').length * 6
  const typoPenalty = typos.filter((t) => !t.illustrative).length * 4
  const matchScore = Math.max(12, Math.min(98, keywordScore - formatPenalty - typoPenalty))

  return {
    matchScore,
    missingKeywords,
    matchedKeywords,
    formatIssues,
    typos,
    suggestions: buildSuggestions(missingKeywords, formatIssues),
  }
}
