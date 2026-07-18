/**
 * Split resume plain text into editable sections while keeping rawText.
 */
const HEADER_RE =
  /^(?:professional\s+summary|summary|profile|objective|about(?:\s+me)?|experience|work\s+experience|employment|professional\s+experience|education|academic|skills|technical\s+skills|core\s+competencies|technologies|projects|personal\s+projects|certifications|certificates|awards|achievements|publications|languages|interests|hobbies|contact|references)\s*:?\s*$/i

export function parseResumeSections(rawText = '') {
  const text = String(rawText).replace(/\r\n/g, '\n').trim()
  const empty = {
    name: '',
    email: '',
    phone: '',
    summary: '',
    experience: '',
    education: '',
    skills: '',
    projects: '',
    other: '',
    title: 'My Resume',
    rawText: text,
  }

  if (!text) return empty

  const emailMatch = text.match(/[\w.+-]+@[\w-]+\.[\w.-]+/)
  const phoneMatch = text.match(
    /(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{2,5}\)?[\s-]?)?\d{3,5}[\s-]?\d{3,5}(?:[\s-]?\d{2,5})?/,
  )

  const lines = text.split('\n')
  const sections = {}
  let current = '_preamble'
  sections[current] = []

  for (const line of lines) {
    const trimmed = line.trim()
    if (HEADER_RE.test(trimmed)) {
      current = normalizeHeader(trimmed)
      if (!sections[current]) sections[current] = []
      continue
    }
    sections[current].push(line)
  }

  const preamble = (sections._preamble || []).join('\n').trim()
  const preambleLines = preamble
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)

  let name = ''
  if (preambleLines[0] && preambleLines[0].length < 60 && !preambleLines[0].includes('@')) {
    name = preambleLines[0]
  }

  const join = (key) => (sections[key] || []).join('\n').trim()

  // If no headers found, put everything in experience so download still has full body
  const hasSections = Object.keys(sections).some((k) => k !== '_preamble')

  return {
    name,
    email: emailMatch?.[0] || '',
    phone: phoneMatch?.[0] || '',
    summary: join('summary') || (!hasSections ? '' : ''),
    experience: hasSections
      ? [join('experience'), join('other')].filter(Boolean).join('\n\n')
      : text,
    education: join('education'),
    skills: join('skills'),
    projects: join('projects'),
    title: name ? `${name} Resume` : 'My Resume',
    rawText: text,
  }
}

function normalizeHeader(header) {
  const h = header.toLowerCase().replace(/:$/, '').trim()
  if (/summary|profile|objective|about/.test(h)) return 'summary'
  if (/experience|employment/.test(h)) return 'experience'
  if (/education|academic/.test(h)) return 'education'
  if (/skill|competenc|technolog/.test(h)) return 'skills'
  if (/project/.test(h)) return 'projects'
  return 'other'
}

/**
 * Rebuild a full resume body from section fields (preserves structure for PDF).
 */
export function rebuildResumeText(content) {
  const blocks = []
  if (content.name) blocks.push(content.name)

  const contact = [content.email, content.phone].filter(Boolean).join(' | ')
  if (contact) blocks.push(contact)

  const pushSection = (title, body) => {
    if (!body?.trim()) return
    blocks.push('')
    blocks.push(title.toUpperCase())
    blocks.push(body.trim())
  }

  pushSection('Summary', content.summary)
  pushSection('Experience', content.experience)
  pushSection('Projects', content.projects)
  pushSection('Education', content.education)
  pushSection('Technical Skills', content.skills)

  return blocks.join('\n').trim()
}

/**
 * Insert a JD keyword into skills with readable phrasing (not a bare token dump).
 */
export function addSkillKeyword(skillsText, keyword) {
  const skill = String(keyword || '').trim()
  if (!skill) return skillsText || ''

  const existing = skillsText || ''
  if (existing.toLowerCase().includes(skill.toLowerCase())) {
    return existing
  }

  const label = toTitleCase(skill)
  const bullet = `• ${label}`

  if (!existing.trim()) {
    return `Technical Skills\n${bullet}\n  Applied to align with the target job description.`
  }

  // If it already looks like a bullet/list block, append another bullet
  if (/^[\s]*([•\-\*]|\d+\.)/m.test(existing) || existing.includes('•')) {
    return `${existing.trim()}\n${bullet}`
  }

  // Comma / pipe separated skills line
  if (/,| \| /.test(existing) && existing.length < 400) {
    return `${existing.trim()}, ${label}`
  }

  // Prose paragraph — add a short sentence
  const sentence = `Also proficient in ${label}, matching requirements from the target role.`
  return `${existing.trim()}\n\n${sentence}`
}

function toTitleCase(value) {
  if (/^[A-Z0-9+#.\-/]+$/.test(value) && value.length <= 6) return value
  if (value.includes('.') || value === value.toUpperCase()) return value
  return value
    .split(/(\s+|\/)/)
    .map((part) => {
      if (/^\s+$/.test(part) || part === '/') return part
      if (/^(ios|aws|ci\/cd|ui|ux|api|sql|html|css|js)$/i.test(part)) {
        return part.toUpperCase()
      }
      return part.charAt(0).toUpperCase() + part.slice(1)
    })
    .join('')
}
