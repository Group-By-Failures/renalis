import { createContext, useContext, useState, useEffect } from 'react'
import { STAFF } from '../data/mock'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('renalis_user')
    return saved ? JSON.parse(saved) : null
  })

  useEffect(() => {
    if (user) localStorage.setItem('renalis_user', JSON.stringify(user))
    else localStorage.removeItem('renalis_user')
  }, [user])

  const login = (staffId) => {
    const staff = STAFF.find((s) => s.staff_id === Number(staffId))
    if (staff) {
      setUser(staff)
      return true
    }
    return false
  }

  const logout = () => setUser(null)

  const hasRole = (...roles) => user && roles.includes(user.clinical_role)

  return (
    <AuthContext.Provider value={{ user, login, logout, hasRole, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
