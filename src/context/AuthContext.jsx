import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { onAuthStateChanged } from 'firebase/auth'
import { auth, useDemo } from '../lib/firebase'
import { demoAuth } from '../lib/demoStore'
import { signIn, signOut, signUp } from '../lib/data'

const AuthContext = createContext(null)

function mapAuthError(err) {
  const code = err?.code || ''
  const message = err?.message || 'Something went wrong.'

  if (code.includes('email-already-in-use') || /already exists/i.test(message)) {
    return 'An account with this email already exists. Try signing in.'
  }
  if (code.includes('invalid-email')) return 'Please enter a valid email address.'
  if (code.includes('weak-password')) return 'Password should be at least 6 characters.'
  if (
    code.includes('user-not-found') ||
    code.includes('wrong-password') ||
    code.includes('invalid-credential') ||
    /invalid email or password/i.test(message)
  ) {
    return 'Invalid email or password.'
  }
  if (code.includes('too-many-requests')) {
    return 'Too many attempts. Please wait a minute and try again.'
  }
  if (code.includes('network-request-failed')) {
    return 'Network error. Check your connection and Firebase config.'
  }
  return message
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (useDemo) {
      setUser(demoAuth.getSession())
      setLoading(false)

      // Keep auth in sync across tabs (local “realtime”)
      const sync = () => setUser(demoAuth.getSession())
      window.addEventListener('storage', sync)
      window.addEventListener('shortlist-auth', sync)
      return () => {
        window.removeEventListener('storage', sync)
        window.removeEventListener('shortlist-auth', sync)
      }
    }

    // Firebase realtime auth state
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      if (fbUser) {
        setUser({
          uid: fbUser.uid,
          email: fbUser.email,
          name: fbUser.displayName || fbUser.email?.split('@')[0],
        })
      } else {
        setUser(null)
      }
      setLoading(false)
    })
    return unsub
  }, [])

  const value = useMemo(
    () => ({
      user,
      loading,
      useDemo,
      async register(email, password, name) {
        try {
          const session = await signUp(email, password, name)
          if (useDemo) {
            setUser(session)
            window.dispatchEvent(new Event('shortlist-auth'))
          }
          // Firebase: onAuthStateChanged updates user in realtime
          return session
        } catch (err) {
          throw new Error(mapAuthError(err))
        }
      },
      async login(email, password) {
        try {
          const session = await signIn(email, password)
          if (useDemo) {
            setUser(session)
            window.dispatchEvent(new Event('shortlist-auth'))
          }
          return session
        } catch (err) {
          throw new Error(mapAuthError(err))
        }
      },
      async logout() {
        await signOut()
        if (useDemo) {
          setUser(null)
          window.dispatchEvent(new Event('shortlist-auth'))
        }
      },
    }),
    [user, loading],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
