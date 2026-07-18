import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as fbSignOut,
  updateProfile,
} from 'firebase/auth'
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  where,
  serverTimestamp,
} from 'firebase/firestore'
import { auth, db, useDemo } from './firebase'
import { demoAuth, demoDb, demoUploadResume } from './demoStore'
import { parseResumeSections, rebuildResumeText } from './resumeSections'

export { useDemo }

export async function signUp(email, password, name) {
  if (useDemo) {
    return demoAuth.signUp(email, password, name)
  }
  const cred = await createUserWithEmailAndPassword(auth, email, password)
  await updateProfile(cred.user, { displayName: name })
  await setDoc(doc(db, 'users', cred.user.uid), {
    name,
    email,
    createdAt: serverTimestamp(),
  })
  return {
    uid: cred.user.uid,
    email: cred.user.email,
    name,
  }
}

export async function signIn(email, password) {
  if (useDemo) {
    return demoAuth.signIn(email, password)
  }
  const cred = await signInWithEmailAndPassword(auth, email, password)
  return {
    uid: cred.user.uid,
    email: cred.user.email,
    name: cred.user.displayName || email.split('@')[0],
  }
}

export async function signOut() {
  if (useDemo) {
    return demoAuth.signOut()
  }
  return fbSignOut(auth)
}

export async function saveResume(userId, resume) {
  if (useDemo) {
    return demoDb.saveResume({ ...resume, userId })
  }
  const id = resume.id || doc(collection(db, 'resumes')).id
  const payload = {
    userId,
    title: resume.title || 'My Resume',
    content: resume.content,
    rawText: resume.rawText || '',
    storagePath: resume.storagePath || null,
    fileName: resume.fileName || null,
    updatedAt: serverTimestamp(),
  }
  await setDoc(doc(db, 'resumes', id), payload, { merge: true })
  return { id, ...payload }
}

export async function getResume(id) {
  if (useDemo) {
    return demoDb.getResume(id)
  }
  const snap = await getDoc(doc(db, 'resumes', id))
  if (!snap.exists()) return null
  return { id: snap.id, ...snap.data() }
}

export async function saveAnalysis(userId, analysis) {
  if (useDemo) {
    return demoDb.saveAnalysis({ ...analysis, userId })
  }
  const id = analysis.id || doc(collection(db, 'analyses')).id
  const payload = {
    userId,
    resumeId: analysis.resumeId,
    jdText: analysis.jdText,
    result: analysis.result,
    matchScore: analysis.result?.matchScore ?? analysis.matchScore ?? 0,
    resumeTitle: analysis.resumeTitle || 'Resume',
    createdAt: serverTimestamp(),
  }
  await setDoc(doc(db, 'analyses', id), payload)
  return { id, ...payload, createdAt: new Date().toISOString() }
}

export async function getAnalysis(id) {
  if (useDemo) {
    return demoDb.getAnalysis(id)
  }
  const snap = await getDoc(doc(db, 'analyses', id))
  if (!snap.exists()) return null
  const data = snap.data()
  return {
    id: snap.id,
    ...data,
    createdAt: data.createdAt?.toDate?.()?.toISOString?.() || data.createdAt,
  }
}

export async function listAnalyses(userId) {
  if (useDemo) {
    return demoDb.listAnalyses(userId)
  }
  // Filter by userId only; sort client-side to avoid a composite index requirement
  const q = query(collection(db, 'analyses'), where('userId', '==', userId))
  const snap = await getDocs(q)
  return snap.docs
    .map((d) => {
      const data = d.data()
      return {
        id: d.id,
        ...data,
        createdAt: data.createdAt?.toDate?.()?.toISOString?.() || data.createdAt,
      }
    })
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
}

export async function uploadResumeFile(userId, file) {
  // Free Spark plan: no Firebase Storage. Keep filename only;
  // extracted resume text is stored in Firestore on saveResume().
  if (useDemo) {
    return demoUploadResume(userId, file)
  }
  return {
    storagePath: null,
    fileName: file?.name || null,
  }
}

export function contentToText(content) {
  if (!content) return ''
  return rebuildResumeText(content) || content.rawText || ''
}

export function textToContent(text, fileName = 'Resume') {
  const parsed = parseResumeSections(text)
  const titleFromFile = fileName.replace(/\.[^.]+$/, '') || 'My Resume'
  return {
    ...parsed,
    title: parsed.name ? `${parsed.name} Resume` : titleFromFile,
  }
}
