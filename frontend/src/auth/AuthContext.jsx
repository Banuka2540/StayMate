import { useEffect, useMemo, useState } from 'react'
import { apiRequest, ApiError } from '../api'
import { AuthContext } from './authContext'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    let active = true
    apiRequest('/auth/me')
      .then(({ user: currentUser }) => {
        if (active) setUser(currentUser)
      })
      .catch((error) => {
        if (!active) return
        if (!(error instanceof ApiError) || error.status !== 401) {
          setLoadError(error.message)
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const value = useMemo(() => ({
    user,
    loading,
    loadError,
    async signIn(credentials) {
      const { user: signedInUser } = await apiRequest('/auth/login', {
        method: 'POST',
        body: credentials,
      })
      setUser(signedInUser)
      setLoadError('')
      return signedInUser
    },
    async bootstrapAdmin(account) {
      const { user: createdAdmin } = await apiRequest('/auth/admin/bootstrap', {
        method: 'POST',
        body: account,
      })
      setUser(createdAdmin)
      setLoadError('')
      return createdAdmin
    },
    async signUp(account, role) {
      const path = role === 'Provider' ? '/auth/providers/register' : '/auth/register'
      const { user: registeredUser } = await apiRequest(path, {
        method: 'POST',
        body: account,
      })
      setUser(registeredUser)
      return registeredUser
    },
    async signOut() {
      try {
        await apiRequest('/auth/logout', { method: 'POST' })
      } finally {
        setUser(null)
      }
    },
    async refreshUser() {
      const { user: currentUser } = await apiRequest('/auth/me')
      setUser(currentUser)
      return currentUser
    },
  }), [user, loading, loadError])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
