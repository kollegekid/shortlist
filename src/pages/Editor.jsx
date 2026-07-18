import { useEffect, useState } from 'react'
import { Alert, Button, Col, Container, Form, Row, Spinner } from 'react-bootstrap'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { downloadResumePdf } from '../lib/downloadPdf'
import { getAnalysis, getResume, saveResume } from '../lib/data'
import { addSkillKeyword, rebuildResumeText } from '../lib/resumeSections'
import { useAuth } from '../context/AuthContext'

const EMPTY = {
  name: '',
  email: '',
  phone: '',
  summary: '',
  experience: '',
  education: '',
  skills: '',
  projects: '',
  title: 'My Resume',
  rawText: '',
}

export default function Editor() {
  const { resumeId } = useParams()
  const [searchParams] = useSearchParams()
  const analysisId = searchParams.get('analysisId')
  const { user } = useAuth()
  const [content, setContent] = useState(EMPTY)
  const [missingKeywords, setMissingKeywords] = useState([])
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        const resume = await getResume(resumeId)
        if (!resume) {
          if (alive) setNotFound(true)
          return
        }
        if (alive) {
          setContent({
            ...EMPTY,
            ...resume.content,
            title: resume.title || resume.content?.title || EMPTY.title,
            rawText: resume.rawText || resume.content?.rawText || '',
          })
        }
        if (analysisId) {
          const analysis = await getAnalysis(analysisId)
          if (alive && analysis?.result?.missingKeywords) {
            setMissingKeywords(analysis.result.missingKeywords)
          }
        }
      } catch (err) {
        if (alive) setError(err.message)
      } finally {
        if (alive) setLoading(false)
      }
    })()
    return () => {
      alive = false
    }
  }, [resumeId, analysisId])

  function update(field, value) {
    setContent((prev) => ({ ...prev, [field]: value }))
  }

  function applyKeyword(keyword) {
    setContent((prev) => {
      const nextSkills = addSkillKeyword(prev.skills, keyword)
      // Also weave high-signal skills into summary when summary exists
      let nextSummary = prev.summary || ''
      if (
        nextSummary &&
        !nextSummary.toLowerCase().includes(keyword.toLowerCase()) &&
        nextSkills !== prev.skills
      ) {
        const label = keyword.trim()
        const addition = ` Experienced with ${label}.`
        if (!/[.!?]$/.test(nextSummary.trim())) {
          nextSummary = `${nextSummary.trim()}.`
        }
        nextSummary = `${nextSummary.trim()}${addition}`
      }
      return {
        ...prev,
        skills: nextSkills,
        summary: nextSummary,
        rawText: rebuildResumeText({ ...prev, skills: nextSkills, summary: nextSummary }),
      }
    })
    setMessage(`Added “${keyword}” as a skill bullet (and noted in summary when present).`)
  }

  async function handleSave(e) {
    e.preventDefault()
    setSaving(true)
    setError('')
    setMessage('')
    try {
      const rawText = rebuildResumeText(content)
      await saveResume(user.uid, {
        id: resumeId,
        title: content.title || content.name || 'My Resume',
        content: { ...content, rawText },
        rawText,
      })
      setContent((prev) => ({ ...prev, rawText }))
      setMessage('Resume saved.')
    } catch (err) {
      setError(err.message || 'Save failed.')
    } finally {
      setSaving(false)
    }
  }

  function handleDownload() {
    const safe = (content.name || 'resume')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
    downloadResumePdf(
      { ...content, rawText: rebuildResumeText(content) },
      `${safe || 'shortlist'}-resume.pdf`,
    )
  }

  if (loading) {
    return (
      <Container className="page-shell text-center py-5">
        <Spinner animation="border" style={{ color: 'var(--accent)' }} />
      </Container>
    )
  }

  if (notFound) {
    return (
      <Container className="page-shell">
        <Alert variant="danger">Resume not found.</Alert>
        <Button as={Link} to="/dashboard" className="btn-ghost">
          Back
        </Button>
      </Container>
    )
  }

  return (
    <Container className="page-shell">
      <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
        <div>
          <h1 className="page-title">Edit resume</h1>
          <p className="page-sub mb-0">
            Update sections from your uploaded resume, apply keywords as real skill lines, then download.
          </p>
        </div>
        <div className="d-flex gap-2">
          {analysisId && (
            <Button as={Link} to={`/results/${analysisId}`} className="btn-ghost">
              Back to results
            </Button>
          )}
          <Button type="button" className="btn-ink" onClick={handleDownload}>
            Download PDF
          </Button>
        </div>
      </div>

      {message && <Alert variant="success">{message}</Alert>}
      {error && <Alert variant="danger">{error}</Alert>}

      {missingKeywords.length > 0 && (
        <div className="panel mb-4">
          <h2 className="h6 mb-2">Add missing keywords as skill bullets</h2>
          <p className="small mb-2" style={{ color: 'var(--muted)' }}>
            Each click adds a formatted line like “• TypeScript”, not a bare comma dump.
          </p>
          <div>
            {missingKeywords.map((k) => (
              <Button
                key={k}
                size="sm"
                className="btn-ghost me-1 mb-1"
                type="button"
                onClick={() => applyKeyword(k)}
              >
                + {k}
              </Button>
            ))}
          </div>
        </div>
      )}

      <Form onSubmit={handleSave} className="panel">
        <Row className="g-3">
          <Col md={6}>
            <Form.Group>
              <Form.Label>Full name</Form.Label>
              <Form.Control
                value={content.name}
                onChange={(e) => update('name', e.target.value)}
              />
            </Form.Group>
          </Col>
          <Col md={3}>
            <Form.Group>
              <Form.Label>Email</Form.Label>
              <Form.Control
                value={content.email}
                onChange={(e) => update('email', e.target.value)}
              />
            </Form.Group>
          </Col>
          <Col md={3}>
            <Form.Group>
              <Form.Label>Phone</Form.Label>
              <Form.Control
                value={content.phone}
                onChange={(e) => update('phone', e.target.value)}
              />
            </Form.Group>
          </Col>
          <Col xs={12}>
            <Form.Group>
              <Form.Label>Summary</Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                value={content.summary}
                onChange={(e) => update('summary', e.target.value)}
              />
            </Form.Group>
          </Col>
          <Col xs={12}>
            <Form.Group>
              <Form.Label>Experience</Form.Label>
              <Form.Control
                as="textarea"
                rows={10}
                value={content.experience}
                onChange={(e) => update('experience', e.target.value)}
              />
            </Form.Group>
          </Col>
          <Col xs={12}>
            <Form.Group>
              <Form.Label>Projects</Form.Label>
              <Form.Control
                as="textarea"
                rows={5}
                value={content.projects || ''}
                onChange={(e) => update('projects', e.target.value)}
              />
            </Form.Group>
          </Col>
          <Col md={6}>
            <Form.Group>
              <Form.Label>Education</Form.Label>
              <Form.Control
                as="textarea"
                rows={4}
                value={content.education}
                onChange={(e) => update('education', e.target.value)}
              />
            </Form.Group>
          </Col>
          <Col md={6}>
            <Form.Group>
              <Form.Label>Skills</Form.Label>
              <Form.Control
                as="textarea"
                rows={4}
                value={content.skills}
                onChange={(e) => update('skills', e.target.value)}
              />
            </Form.Group>
          </Col>
        </Row>

        <div className="mt-4 d-flex flex-wrap gap-2">
          <Button type="submit" className="btn-accent" disabled={saving}>
            {saving ? 'Saving…' : 'Save changes'}
          </Button>
          <Button type="button" className="btn-ink" onClick={handleDownload}>
            Download PDF
          </Button>
        </div>
      </Form>
    </Container>
  )
}
