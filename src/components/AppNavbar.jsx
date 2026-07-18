import { Container, Nav, Navbar, Button } from 'react-bootstrap'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function AppNavbar() {
  const { user, logout, useDemo } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    await logout()
    navigate('/')
  }

  return (
    <>
      {useDemo && (
        <div className="demo-banner">
          Demo auth (local) — for live Firebase Auth, add keys in <code>.env</code> and set{' '}
          <code>VITE_USE_DEMO=false</code>. See README.
        </div>
      )}
      <Navbar expand="md" className="site-nav">
        <Container>
          <Navbar.Brand as={Link} to="/">
            Shortlist
          </Navbar.Brand>
          <Navbar.Toggle aria-controls="main-nav" />
          <Navbar.Collapse id="main-nav">
            <Nav className="ms-auto align-items-md-center gap-md-1">
              {user ? (
                <>
                  <Nav.Link as={NavLink} to="/dashboard">
                    Dashboard
                  </Nav.Link>
                  <Nav.Link as={NavLink} to="/analyze">
                    Analyze
                  </Nav.Link>
                  <Button
                    variant="ghost"
                    className="btn-ghost"
                    onClick={handleLogout}
                  >
                    Sign out
                  </Button>
                </>
              ) : (
                <>
                  <Nav.Link as={NavLink} to="/signin">
                    Sign in
                  </Nav.Link>
                  <Button as={Link} to="/signup" className="btn-accent">
                    Get started
                  </Button>
                </>
              )}
            </Nav>
          </Navbar.Collapse>
        </Container>
      </Navbar>
    </>
  )
}
