import * as pdfjs from 'pdfjs-dist'
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import mammoth from 'mammoth'

pdfjs.GlobalWorkerOptions.workerSrc = pdfWorker

/**
 * Extract text from TXT, PDF (pdf.js), or DOCX (mammoth).
 * Preserves line breaks from PDFs using text item positions.
 */
export async function extractTextFromFile(file) {
  const name = (file.name || '').toLowerCase()
  const type = file.type || ''

  if (name.endsWith('.txt') || type === 'text/plain') {
    return (await file.text()).trim()
  }

  if (
    name.endsWith('.docx') ||
    type ===
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    const buffer = await file.arrayBuffer()
    const result = await mammoth.extractRawText({ arrayBuffer: buffer })
    const text = (result.value || '').replace(/\n{3,}/g, '\n\n').trim()
    if (text.length < 40) {
      throw new Error('Could not read enough text from this Word file.')
    }
    return text
  }

  if (name.endsWith('.doc')) {
    throw new Error(
      'Old .doc files are not supported. Please upload .docx, .pdf, or .txt.',
    )
  }

  if (name.endsWith('.pdf') || type === 'application/pdf') {
    return extractPdfText(file)
  }

  throw new Error(
    'Please upload a .pdf, .docx, or .txt file, or paste your resume text.',
  )
}

async function extractPdfText(file) {
  const data = new Uint8Array(await file.arrayBuffer())
  const doc = await pdfjs.getDocument({
    data,
    useSystemFonts: true,
    verbosity: 0,
  }).promise

  const pages = []
  for (let i = 1; i <= doc.numPages; i += 1) {
    const page = await doc.getPage(i)
    const content = await page.getTextContent()
    pages.push(itemsToText(content.items))
  }

  const text = pages.join('\n\n').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()

  if (text.length < 40) {
    throw new Error(
      'This PDF looks scanned or image-based. Paste the resume text below, or upload a text-based PDF / DOCX.',
    )
  }

  return text
}

function itemsToText(items) {
  if (!items?.length) return ''

  const rows = []
  let current = { y: null, parts: [] }

  for (const item of items) {
    const str = item.str || ''
    const y = item.transform?.[5]
    const hasEOL = item.hasEOL

    if (current.y === null) {
      current.y = y
    }

    // New line when Y jumps (PDF coords grow upward)
    if (y != null && current.y != null && Math.abs(y - current.y) > 3) {
      rows.push(current.parts.join('').replace(/\s+/g, ' ').trim())
      current = { y, parts: [] }
    }

    current.parts.push(str)
    if (hasEOL) {
      rows.push(current.parts.join('').replace(/\s+/g, ' ').trim())
      current = { y, parts: [] }
    } else if (str && !str.endsWith(' ') && !str.endsWith('-')) {
      // pdf.js often omits spaces between spans
      current.parts.push(' ')
    }
  }

  if (current.parts.length) {
    rows.push(current.parts.join('').replace(/\s+/g, ' ').trim())
  }

  return rows.filter(Boolean).join('\n')
}
