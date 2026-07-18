import { Container, Row, Col, Button } from 'react-bootstrap'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Home() {
  const { user } = useAuth()

  return (
    <>
      <section className="hero">
        <Container>
          <Row className="align-items-center g-5">
            <Col lg={6}>
              <p className="fade-up text-uppercase fw-semibold mb-2" style={{ letterSpacing: '0.12em', color: 'var(--accent-dark)', fontSize: '0.8rem' }}>
                ATS resume coach
              </p>
              <h1 className="hero-brand fade-up">Shortlist</h1>
              <p className="hero-lead fade-up-delay">
                Stop guessing why your resume never makes the cut. Match it to the job
                description, fix keyword gaps, and download an ATS-friendlier version.
              </p>
              <div className="d-flex flex-wrap gap-2 fade-up-delay-2">
                <Button
                  as={Link}
                  to={user ? '/analyze' : '/signup'}
                  className="btn-accent"
                  size="lg"
                >
                  {user ? 'Analyze a resume' : 'Create free account'}
                </Button>
                {!user && (
                  <Button as={Link} to="/signin" className="btn-ghost" size="lg">
                    Sign in
                  </Button>
                )}
              </div>
            </Col>
            <Col lg={6}>
              <div className="hero-visual">
                <div className="match-label">Sample ATS match</div>
                <div className="d-flex align-items-end justify-content-between gap-3 mb-3">
                  <div className="match-value">72%</div>
                  <div className="small opacity-75 text-end" style={{ maxWidth: 160 }}>
                    After adding 6 missing keywords from the JD
                  </div>
                </div>
                <div className="mb-2 small opacity-75">Missing from resume</div>
                <div>
                  <span className="keyword-chip missing">TypeScript</span>
                  <span className="keyword-chip missing">CI/CD</span>
                  <span className="keyword-chip missing">Agile</span>
                </div>
                <div className="mt-3 mb-2 small opacity-75">Already matched</div>
                <div>
                  <span className="keyword-chip" style={{ background: 'rgba(42,157,143,0.25)', color: '#9fe8dc' }}>
                    React
                  </span>
                  <span className="keyword-chip" style={{ background: 'rgba(42,157,143,0.25)', color: '#9fe8dc' }}>
                    Node.js
                  </span>
                </div>
              </div>
            </Col>
          </Row>
        </Container>
      </section>

      <section className="pb-5">
        <Container>
          <Row className="g-4">
            {[
              {
                title: 'Keyword gaps',
                body: 'See which JD terms your resume is missing so recruiters’ filters stop skipping you.',
              },
              {
                title: 'Format & typos',
                body: 'Catch ATS-hostile layouts and common spelling issues before you hit apply.',
              },
              {
                title: 'Edit & download',
                body: 'Update your resume in place, apply suggestions, and export a clean PDF.',
              },
            ].map((item) => (
              <Col md={4} key={item.title}>
                <div className="panel h-100">
                  <h3 className="h5 mb-2">{item.title}</h3>
                  <p className="mb-0" style={{ color: 'var(--muted)' }}>
                    {item.body}
                  </p>
                </div>
              </Col>
            ))}
          </Row>
        </Container>
      </section>

      <footer className="footer-bar">
        <Container className="d-flex justify-content-between flex-wrap gap-2">
          <span>Shortlist</span>
          <span>Built for applicants who deserve a fair shortlist.</span>
        </Container>
      </footer>
    </>
  )
}
