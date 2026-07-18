import { useRef, useState } from 'react'
import { Alert, Button, Container, Form, Spinner } from 'react-bootstrap'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { analyzeResume } from '../lib/mockAnalyze'
import { extractTextFromFile } from '../lib/parseResume'
import {
  contentToText,
  saveAnalysis,
  saveResume,
  textToContent,
  uploadResumeFile,
} from '../lib/data'

const SAMPLE_JD = `We are hiring a Full Stack Software Engineer to join our product team.

Requirements:
- 3+ years experience with React and TypeScript
- Strong Node.js and REST API design
- Experience with CI/CD, Git, and Agile/Scrum
- Familiarity with cloud platforms (AWS or Google Cloud)
- Excellent communication and problem-solving skills

Responsibilities:
- Build and ship user-facing features
- Write unit tests and collaborate with designers
- Improve performance and accessibility
`

export default function Analyze() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const fileRef = useRef(null)
  const [fileName, setFileName] = useState('')
  const [resumeText, setResumeText] = useState('')
  const [jdText, setJdText] = useState('')
  const [dragOver, setDragOver] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleFile(file) {
    if (!file) return
    setError('')
    setFileName(file.name)
    try {
      const text = await extractTextFromFile(file)
      setResumeText(text)
    } catch (err) {
      setError(err.message)
    }
  }

  function onDrop(e) {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files?.[0]
    handleFile(file)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (!resumeText.trim()) {
      setError('Add resume text (upload a file or paste it).')
      return
    }
    if (!jdText.trim()) {
      setError('Paste the job description to compare against.')
      return
    }

    setBusy(true)
    try {
      let storagePath = null
      let uploadedName = fileName || null
      const file = fileRef.current?.files?.[0]
      if (file) {
        const uploaded = await uploadResumeFile(user.uid, file)
        storagePath = uploaded.storagePath
        uploadedName = uploaded.fileName
      }

      const content = textToContent(resumeText, uploadedName || 'My Resume')

      const resume = await saveResume(user.uid, {
        title: content.title,
        content,
        rawText: resumeText,
        storagePath,
        fileName: uploadedName,
      })

      const result = await analyzeResume(contentToText(content) || resumeText, jdText)

      const analysis = await saveAnalysis(user.uid, {
        resumeId: resume.id,
        jdText,
        result,
        resumeTitle: resume.title || content.title,
        matchScore: result.matchScore,
      })

      navigate(`/results/${analysis.id}`)
    } catch (err) {
      setError(err.message || 'Analysis failed.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Container className="page-shell" style={{ maxWidth: 820 }}>
      <h1 className="page-title">New analysis</h1>
      <p className="page-sub">
        Upload your resume and paste the job description. We’ll highlight missing keywords,
        format risks, and typos.
      </p>

      {error && <Alert variant="danger">{error}</Alert>}

      <Form onSubmit={handleSubmit} className="panel">
        <Form.Group className="mb-4">
          <Form.Label className="fw-semibold">Resume file</Form.Label>
          <div
            className={`upload-zone ${dragOver ? 'active' : ''}`}
            onClick={() => fileRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault()
              setDragOver(true)
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={onDrop}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && fileRef.current?.click()}
          >
            <div className="fw-semibold mb-1">
              {fileName || 'Drop a .pdf, .docx, or .txt here — or click to browse'}
            </div>
            <div className="small" style={{ color: 'var(--muted)' }}>
              We extract text in the browser and save it to your account (no paid Storage plan needed).
            </div>
            <input
              ref={fileRef}
              type="file"
              accept=".txt,.pdf,.docx,text/plain,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              hidden
              onChange={(e) => handleFile(e.target.files?.[0])}
            />
          </div>
        </Form.Group>

        <Form.Group className="mb-4">
          <Form.Label className="fw-semibold">Resume text</Form.Label>
          <Form.Control
            as="textarea"
            rows={8}
            value={resumeText}
            onChange={(e) => setResumeText(e.target.value)}
            placeholder="Paste your resume text here…"
          />
        </Form.Group>

        <Form.Group className="mb-4">
          <div className="d-flex justify-content-between align-items-center mb-2">
            <Form.Label className="fw-semibold mb-0">Job description</Form.Label>
            <Button
              type="button"
              size="sm"
              className="btn-ghost"
              onClick={() => setJdText(SAMPLE_JD)}
            >
              Use sample JD
            </Button>
          </div>
          <Form.Control
            as="textarea"
            rows={8}
            value={jdText}
            onChange={(e) => setJdText(e.target.value)}
            placeholder="Paste the job description…"
            required
          />
        </Form.Group>

        <Button type="submit" className="btn-accent" disabled={busy}>
          {busy ? (
            <>
              <Spinner size="sm" animation="border" className="me-2" />
              Analyzing…
            </>
          ) : (
            'Run ATS analysis'
          )}
        </Button>
      </Form>
    </Container>
  )
}
