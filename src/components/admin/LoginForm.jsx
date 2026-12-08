import { useState } from 'react'
import { api } from '../../lib/api.js'

export default function LoginForm({ onLogin }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')

    try {
      await api('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      onLogin()
    } catch (issue) {
      setError(issue.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="admin-page login-page">
      <section className="login-card">
        <div className="website-admin-brand"><span className="tw-mark">TW<span>.</span></span><span className="admin-brand-label">WebsiteAdmin</span></div>
        <p className="eyebrow">PRIVATE PORTFOLIO PANEL</p>
        <h1>Welcome back.</h1>
        <p className="login-intro">Sign in to manage the projects on your portfolio.</p>
        <form onSubmit={handleSubmit}>
          <label>Email<input required type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} /></label>
          <label>Password<input required type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} /></label>
          {error && <p className="login-error" role="alert">{error}</p>}
          <button className="primary-button" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        </form>
        <a className="login-back" href="http://localhost:5173/">← Back to portfolio</a>
      </section>
    </main>
  )
}
