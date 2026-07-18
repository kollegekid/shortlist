import { useEffect, useState } from 'react'
import { Alert, Button, Col, Container, Row, Spinner } from 'react-bootstrap'
import { Link, useParams } from 'react-router-dom'
import ScoreRing from '../components/ScoreRing'
import { getAnalysis, getResume } from '../lib/data'

export default function Results() {
  const { id } = useParams()
  const [analysis, setAnalysis] = useState(null)
  const [resume, setResume] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        const a = await getAnalysis(id)
        if (!a) throw new Error('Analysis not found.')
        const r = a.resumeId ? await getResume(a.resumeId) : null
        if (alive) {
          setAnalysis(a)
          setResume(r)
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
  }, [id])

  if (loading) {
    return (
      <Container className="page-shell text-center py-5">
        <Spinner animation="border" style={{ color: 'var(--accent)' }} />
      </Container>
    )
  }

  if (error || !analysis) {
    return (
      <Container className="page-shell">
        <Alert variant="danger">{error || 'Not found'}</Alert>
        <Button as={Link} to="/dashboard" className="btn-ghost">
          Back to dashboard
        </Button>
      </Container>
    )
  }

  const result = analysis.result || {}
  const score = result.matchScore ?? analysis.matchScore ?? 0

  return (
    <Container className="page-shell">
      <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-4">
        <div>
          <h1 className="page-title">ATS results</h1>
          <p className="page-sub mb-0">
            {analysis.resumeTitle || resume?.title || 'Your resume'} vs this job description
          </p>
        </div>
        <div className="d-flex gap-2">
          <Button as={Link} to={`/editor/${analysis.resumeId}?analysisId=${analysis.id}`} className="btn-accent">
            Edit resume
          </Button>
          <Button as={Link} to="/analyze" className="btn-ghost">
            New analysis
          </Button>
        </div>
      </div>

      <Row className="g-4">
        <Col md={4}>
          <div className="panel text-center h-100">
            <ScoreRing score={score} />
            <p className="mt-3 mb-0" style={{ color: 'var(--muted)' }}>
              Estimated keyword & format match. Fix gaps below to improve your odds of shortlisting.
            </p>
          </div>
        </Col>
        <Col md={8}>
          <div className="panel h-100">
            <h2 className="h5">Missing keywords</h2>
            {result.missingKeywords?.length ? (
              <div className="mb-3">
                {result.missingKeywords.map((k) => (
                  <span key={k} className="keyword-chip missing">
                    {k}
                  </span>
                ))}
              </div>
            ) : (
              <p style={{ color: 'var(--muted)' }}>No major keyword gaps detected.</p>
            )}

            <h2 className="h5 mt-4">Matched keywords</h2>
            <div>
              {(result.matchedKeywords || []).map((k) => (
                <span key={k} className="keyword-chip">
                  {k}
                </span>
              ))}
              {!result.matchedKeywords?.length && (
                <p style={{ color: 'var(--muted)' }}>None matched yet — add JD terms to your resume.</p>
              )}
            </div>
          </div>
        </Col>
      </Row>

      <Row className="g-4 mt-1">
        <Col md={6}>
          <div className="panel h-100">
            <h2 className="h5">Format & ATS risks</h2>
            {(result.formatIssues || []).map((item) => (
              <div
                key={item.issue}
                className={`issue-item ${item.severity === 'ok' ? '' : item.severity}`}
              >
                <div className="fw-semibold">{item.issue}</div>
                <div className="small" style={{ color: 'var(--muted)' }}>
                  {item.tip}
                </div>
              </div>
            ))}
          </div>
        </Col>
        <Col md={6}>
          <div className="panel h-100">
            <h2 className="h5">Typos & spelling</h2>
            {(result.typos || []).map((t) => (
              <div key={t.word} className={`issue-item ${t.illustrative ? 'warn' : 'danger'}`}>
                <div className="fw-semibold">
                  {t.illustrative ? 'Spell-check tip' : `"${t.word}"`}
                </div>
                <div className="small" style={{ color: 'var(--muted)' }}>
                  {t.illustrative ? t.suggestion : `Did you mean “${t.suggestion}”?`}
                </div>
              </div>
            ))}
          </div>
        </Col>
      </Row>

      <div className="panel mt-4">
        <h2 className="h5">ATS-friendly suggestions</h2>
        <ol className="mb-0 ps-3">
          {(result.suggestions || []).map((s) => (
            <li key={s} className="mb-2">
              {s}
            </li>
          ))}
        </ol>
      </div>
    </Container>
  )
}
