import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export default function Login() {
  const { session, signIn, sendPasswordReset, loading } = useAuth()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const [forgotMode, setForgotMode] = useState(false)
  const [resetEmail, setResetEmail] = useState('')
  const [resetSent, setResetSent] = useState(false)
  const [resetSubmitting, setResetSubmitting] = useState(false)

  if (!loading && session) {
    return <Navigate to="/dashboard" replace />
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await signIn(email.trim(), password)
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(err.message ?? 'Could not sign in')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleResetRequest(e) {
    e.preventDefault()
    setError('')
    setResetSubmitting(true)
    try {
      await sendPasswordReset(resetEmail.trim())
      setResetSent(true)
    } catch (err) {
      setError(err.message ?? 'Could not send reset email')
    } finally {
      setResetSubmitting(false)
    }
  }

  function backToSignIn() {
    setForgotMode(false)
    setResetSent(false)
    setResetEmail('')
    setError('')
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 px-4">
      <Card className="w-full max-w-md border-zinc-100 shadow-md">

        {forgotMode ? (
          <>
            <CardHeader className="space-y-1">
              <CardTitle className="text-xl">Reset password</CardTitle>
              <CardDescription>
                Enter your email and we'll send you a link to set a new password.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {resetSent ? (
                <div className="space-y-4">
                  <p className="rounded-md border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                    Check your email for a reset link. It may take a minute to arrive.
                  </p>
                  <button
                    type="button"
                    onClick={backToSignIn}
                    className="text-sm text-zinc-500 underline hover:text-zinc-800"
                  >
                    Back to sign in
                  </button>
                </div>
              ) : (
                <form className="space-y-4" onSubmit={handleResetRequest}>
                  <div className="space-y-2">
                    <Label htmlFor="reset-email">Email</Label>
                    <Input
                      id="reset-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      placeholder="you@example.com"
                    />
                  </div>
                  {error ? (
                    <p className="text-sm text-red-600" role="alert">{error}</p>
                  ) : null}
                  <Button type="submit" className="w-full" disabled={resetSubmitting}>
                    {resetSubmitting ? 'Sending…' : 'Send reset link'}
                  </Button>
                  <button
                    type="button"
                    onClick={backToSignIn}
                    className="w-full text-center text-sm text-zinc-500 underline hover:text-zinc-800"
                  >
                    Back to sign in
                  </button>
                </form>
              )}
            </CardContent>
          </>
        ) : (
          <>
            <CardHeader className="space-y-1">
              <CardTitle className="text-xl">Sign in</CardTitle>
              <CardDescription>
                This app does not create accounts on its own. The two workspace users
                should be added in the Supabase dashboard under{' '}
                <span className="font-medium text-zinc-700">
                  Authentication → Users → Add user
                </span>
                , then you sign in here with that email and password.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form className="space-y-4" onSubmit={handleSubmit}>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password">Password</Label>
                    <button
                      type="button"
                      onClick={() => { setForgotMode(true); setResetEmail(email); setError('') }}
                      className="text-xs text-zinc-500 underline hover:text-zinc-800"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
                {error ? (
                  <p className="text-sm text-red-600" role="alert">{error}</p>
                ) : null}
                <Button type="submit" className="w-full" disabled={submitting}>
                  {submitting ? 'Signing in…' : 'Sign in'}
                </Button>
              </form>
            </CardContent>
          </>
        )}

      </Card>
    </div>
  )
}
