/**
 * LocalStorage-backed store that mirrors Firestore shapes.
 * Used when VITE_USE_DEMO=true or Firebase is not configured.
 */

const KEYS = {
  session: 'shortlist_demo_session',
  users: 'shortlist_demo_users',
  resumes: 'shortlist_demo_resumes',
  analyses: 'shortlist_demo_analyses',
}

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

function write(key, value) {
  localStorage.setItem(key, JSON.stringify(value))
}

function uid() {
  return `${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
}

export const demoAuth = {
  getSession() {
    return read(KEYS.session, null)
  },

  async signUp(email, password, name) {
    const users = read(KEYS.users, {})
    const key = email.toLowerCase()
    if (users[key]) {
      throw new Error('An account with this email already exists.')
    }
    const user = {
      uid: uid(),
      email: key,
      name: name || email.split('@')[0],
      password,
      createdAt: new Date().toISOString(),
    }
    users[key] = user
    write(KEYS.users, users)
    const session = { uid: user.uid, email: user.email, name: user.name }
    write(KEYS.session, session)
    return session
  },

  async signIn(email, password) {
    const users = read(KEYS.users, {})
    const user = users[email.toLowerCase()]
    if (!user || user.password !== password) {
      throw new Error('Invalid email or password.')
    }
    const session = { uid: user.uid, email: user.email, name: user.name }
    write(KEYS.session, session)
    return session
  },

  async signOut() {
    localStorage.removeItem(KEYS.session)
  },

  subscribe(callback) {
    const handler = () => callback(demoAuth.getSession())
    window.addEventListener('storage', handler)
    window.addEventListener('shortlist-auth', handler)
    return () => {
      window.removeEventListener('storage', handler)
      window.removeEventListener('shortlist-auth', handler)
    }
  },
}

export const demoDb = {
  async saveUserProfile(user) {
    const users = read(KEYS.users, {})
    const existing = Object.values(users).find((u) => u.uid === user.uid)
    if (existing) {
      existing.name = user.name
      existing.email = user.email
      write(KEYS.users, users)
    }
  },

  async saveResume(resume) {
    const resumes = read(KEYS.resumes, [])
    const id = resume.id || uid()
    const doc = {
      ...resume,
      id,
      updatedAt: new Date().toISOString(),
    }
    const idx = resumes.findIndex((r) => r.id === id)
    if (idx >= 0) resumes[idx] = doc
    else resumes.push(doc)
    write(KEYS.resumes, resumes)
    return doc
  },

  async getResume(id) {
    return read(KEYS.resumes, []).find((r) => r.id === id) || null
  },

  async saveAnalysis(analysis) {
    const analyses = read(KEYS.analyses, [])
    const id = analysis.id || uid()
    const doc = {
      ...analysis,
      id,
      createdAt: analysis.createdAt || new Date().toISOString(),
    }
    analyses.unshift(doc)
    write(KEYS.analyses, analyses)
    return doc
  },

  async getAnalysis(id) {
    return read(KEYS.analyses, []).find((a) => a.id === id) || null
  },

  async listAnalyses(userId) {
    return read(KEYS.analyses, [])
      .filter((a) => a.userId === userId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  },
}

export async function demoUploadResume(userId, file) {
  // Store as data URL metadata only (demo — no real cloud storage)
  return {
    storagePath: `demo/resumes/${userId}/${file.name}`,
    fileName: file.name,
  }
}
