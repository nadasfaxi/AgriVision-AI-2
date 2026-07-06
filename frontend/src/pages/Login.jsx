import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    try {
      await login(email, password)
      navigate('/')
    } catch {
      setError('Email ou mot de passe incorrect')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
      <form onSubmit={handleSubmit} className="bg-white dark:bg-gray-800 p-8 rounded-xl shadow-md w-96 space-y-4">
        <h1 className="text-2xl font-bold text-center text-primary-600">🌱 AgriVision AI</h1>
        <p className="text-center text-sm text-gray-500">Connectez-vous a votre exploitation</p>

        {error && <p className="text-red-600 text-sm text-center">{error}</p>}

        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          className="w-full border rounded-lg px-4 py-2 dark:bg-gray-700"
        />
        <input
          type="password"
          placeholder="Mot de passe"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          className="w-full border rounded-lg px-4 py-2 dark:bg-gray-700"
        />

        <button type="submit" className="w-full bg-primary-500 hover:bg-primary-600 text-white py-2 rounded-lg font-medium">
          Se connecter
        </button>

        <p className="text-sm text-center text-gray-500">
          Pas de compte ? <Link to="/register" className="text-primary-600 font-medium">S'inscrire</Link>
        </p>
      </form>
    </div>
  )
}
