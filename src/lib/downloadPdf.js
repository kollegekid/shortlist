import { jsPDF } from 'jspdf'
import { rebuildResumeText } from './resumeSections'

/**
 * Download an ATS-friendly PDF that mirrors the edited resume body
 * (same section order/content as the editor), not a generic template dump.
 */
export function downloadResumePdf(content, fileName = 'shortlist-resume.pdf') {
  const doc = new jsPDF({ unit: 'pt', format: 'letter' })
  const marginX = 54
  const marginY = 50
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const maxWidth = pageWidth - marginX * 2
  let y = marginY

  const ink = [15, 42, 46]
  const muted = [92, 107, 110]
  const accent = [42, 157, 143]

  const ensureSpace = (needed) => {
    if (y + needed > pageHeight - marginY) {
      doc.addPage()
      y = marginY
    }
  }

  const writeLines = (text, { size = 10.5, style = 'normal', color = ink, gap = 2, lineHeight } = {}) => {
    if (!text) return
    doc.setFont('helvetica', style)
    doc.setFontSize(size)
    doc.setTextColor(...color)
    const lh = lineHeight ?? size + 3
    const paragraphs = String(text).split('\n')

    paragraphs.forEach((para, idx) => {
      const trimmed = para.trimEnd()
      if (!trimmed) {
        y += size * 0.45
        return
      }

      const isHeader =
        /^(SUMMARY|EXPERIENCE|EDUCATION|TECHNICAL SKILLS|SKILLS|PROJECTS|CERTIFICATIONS|WORK EXPERIENCE)$/i.test(
          trimmed,
        ) && trimmed === trimmed.toUpperCase()

      if (isHeader) {
        y += 8
        ensureSpace(size + 14)
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(11)
        doc.setTextColor(...accent)
        doc.text(trimmed.toUpperCase(), marginX, y)
        y += 4
        doc.setDrawColor(...accent)
        doc.setLineWidth(1)
        doc.line(marginX, y, marginX + 72, y)
        y += 12
        doc.setFont('helvetica', style)
        doc.setFontSize(size)
        doc.setTextColor(...color)
        return
      }

      const isBullet = /^\s*[•\-\*]\s+/.test(trimmed)
      const body = isBullet ? trimmed.replace(/^\s*[•\-\*]\s+/, '') : trimmed
      const prefix = isBullet ? '•  ' : ''
      const wrapWidth = isBullet ? maxWidth - 14 : maxWidth
      const lines = doc.splitTextToSize(body, wrapWidth)

      lines.forEach((line, lineIdx) => {
        ensureSpace(lh)
        const x = isBullet ? marginX + (lineIdx === 0 ? 0 : 14) : marginX
        const out = lineIdx === 0 && isBullet ? `${prefix}${line}` : line
        doc.text(out, isBullet && lineIdx === 0 ? marginX : x, y)
        y += lh
      })

      if (idx < paragraphs.length - 1) y += gap
    })
  }

  // Prefer rebuilt structured body so Skills edits appear in the PDF
  const body = rebuildResumeText(content) || content.rawText || ''
  const lines = body.split('\n')
  const first = lines[0]?.trim() || content.name || 'Resume'

  // Name header
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(18)
  doc.setTextColor(...ink)
  ensureSpace(24)
  doc.text(first, marginX, y)
  y += 18

  // If first line was the name, skip it in the body walk
  let startIdx = 0
  if (content.name && first.toLowerCase() === content.name.trim().toLowerCase()) {
    startIdx = 1
  } else if (lines[0] && lines[0].trim() === first) {
    startIdx = 1
  }

  // Contact line directly under name when present
  const contact = [content.email, content.phone].filter(Boolean).join('  |  ')
  const nextLine = lines[startIdx]?.trim() || ''
  if (contact && (!nextLine.includes('@') || nextLine === contact)) {
    writeLines(contact, { size: 9.5, color: muted, gap: 8 })
    if (nextLine.includes('@') || nextLine.includes('|') || /\+?\d/.test(nextLine)) {
      startIdx += 1
    }
  }

  const rest = lines.slice(startIdx).join('\n').trim()
  writeLines(rest, { size: 10.5, gap: 1 })

  doc.save(fileName)
}
