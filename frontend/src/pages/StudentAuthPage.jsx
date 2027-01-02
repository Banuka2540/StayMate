import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { Icon } from '../components/Icon'
import { Field, PrimaryButton } from '../components/PortalUi'

export function StudentAuthPage({ mode }) {
  const { signIn, signUp, signOut } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const isSignup = mode === 'signup'

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    const form = new FormData(event.currentTarget)
    const values = Object.fromEntries(form.entries())

    try {
      const user = isSignup
        ? await signUp(values, 'User')
        : await signIn({ email: values.email, password: values.password })
      if (user.role !== 'User') {
        await signOut()
        throw new Error('Use the sign-in page for your account role.')
      }
      navigate(location.state?.from?.pathname || '/student/bookings', { replace: true })
    } catch (submitError) {
      setError(submitError.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="mx-auto grid min-h-[70vh] w-[calc(100%-32px)] max-w-[500px] content-center py-12 sm:w-[calc(100%-72px)]">
      <Link className="mb-8 inline-flex items-center gap-2 text-lg font-extrabold text-[#173f38]" to="/">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#153f38] text-white">
          <Icon name="home" size={18} />
        </span>
        StayMate
      </Link>
      <section className="rounded-2xl border border-[#e2eae4] bg-white p-6 shadow-[0_8px_24px_rgba(28,66,55,0.045)] sm:p-8">
        <p className="text-[11px] font-extrabold uppercase tracking-[1.3px] text-[#588575]">
          Student account
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-[-1px] text-[#17483e]">
          {isSignup ? 'Create your account' : 'Welcome back'}
        </h1>
        <p className="mt-2 text-sm leading-6 text-[#78867e]">
          {isSignup ? 'Register to save your details and request a room.' : 'Sign in to manage reservations and payments.'}
        </p>
        <form className="mt-6 grid gap-4" onSubmit={submit}>
          {isSignup && (
            <>
              <Field name="name" label="Full name" autoComplete="name" required />
              <Field name="phone" label="Phone number" type="tel" autoComplete="tel" />
              <Field name="university" label="University" autoComplete="organization" />
              <Field name="studentId" label="Student ID" />
            </>
          )}
          <Field name="email" label="Email address" type="email" autoComplete="email" required />
          <Field
            name="password"
            label="Password"
            type="password"
            autoComplete={isSignup ? 'new-password' : 'current-password'}
            minLength={isSignup ? 12 : undefined}
            required
          />
          {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
          <PrimaryButton className="mt-1 w-full" type="submit" disabled={submitting}>
            {submitting ? 'Please wait…' : isSignup ? 'Create account' : 'Sign in'}
          </PrimaryButton>
        </form>
        <p className="mt-6 text-center text-xs text-[#839087]">
          {isSignup ? 'Already registered?' : 'New to StayMate?'}{' '}
          <Link className="font-bold text-[#31735b]" to={isSignup ? '/student/signin' : '/student/signup'}>
            {isSignup ? 'Sign in' : 'Create an account'}
          </Link>
        </p>
        <p className="mt-3 text-center text-xs text-[#839087]">
          Hosting a residence? <Link className="font-bold text-[#31735b]" to="/provider/signup">Create a provider account</Link>
        </p>
      </section>
    </main>
  )
}
