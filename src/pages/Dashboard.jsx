import { useEffect, useState } from 'react'
import { Alert, Button, Container, Spinner } from 'react-bootstrap'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { listAnalyses } from '../lib/data'

export default function Dashboard() {
  const { user } = useAuth()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        const data = await listAnalyses(user.uid)
        if (alive) setItems(data)
      } catch (err) {
        if (alive) setError(err.message || 'Failed to load analyses.')
      } finally {
        if (alive) setLoading(false)
      }
    })()
    return () => {
      alive = false
    }
  }, [user.uid])

  return (
    <Container className="page-shell">
      <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
        <div>
          <h1 className="page-title mb-1">Hi, {user.name}</h1>
          <p className="page-sub mb-0">Your recent ATS analyses</p>
        </div>
        <Button as={Link} to="/analyze" className="btn-accent">
          New analysis
        </Button>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      {loading ? (
        <div className="text-center py-5">
          <Spinner animation="border" style={{ color: 'var(--accent)' }} />
        </div>
      ) : items.length === 0 ? (
        <div className="panel text-center py-5">
          <h2 className="h4">No analyses yet</h2>
          <p style={{ color: 'var(--muted)' }}>
            Upload a resume, paste a job description, and see what’s blocking your shortlist.
          </p>
          <Button as={Link} to="/analyze" className="btn-ink">
            Run your first analysis
          </Button>
        </div>
      ) : (
        items.map((item) => (
          <Link
            key={item.id}
            to={`/results/${item.id}`}
            className="analysis-row"
          >
            <div className="d-flex justify-content-between align-items-center gap-3">
              <div>
                <div className="fw-semibold">{item.resumeTitle || 'Resume analysis'}</div>
                <div className="small" style={{ color: 'var(--muted)' }}>
                  {item.createdAt
                    ? new Date(item.createdAt).toLocaleString()
                    : 'Recently'}
                </div>
              </div>
              <div
                className="brand-font"
                style={{ fontSize: '1.5rem', color: 'var(--accent-dark)' }}
              >
                {item.matchScore ?? item.result?.matchScore ?? '—'}%
              </div>
            </div>
          </Link>
        ))
      )}
    </Container>
  )
}
