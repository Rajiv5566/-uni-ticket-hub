import React, { useState } from 'react'
import { useAuthActions } from '@convex-dev/auth/react'
import { useMutation } from 'convex/react'
import { api } from '../../convex/_generated/api'

const Auth = () => {
    const { signIn } = useAuthActions()
    const createProfile = useMutation(api.users.createProfile)

    const [loading, setLoading] = useState(false)
    const [isSignUp, setIsSignUp] = useState(false)
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [fullName, setFullName] = useState('')
    const [role, setRole] = useState('student')
    const [message, setMessage] = useState({ type: '', text: '' })

    const handleAuth = async (e) => {
        e.preventDefault()
        setLoading(true)
        setMessage({ type: '', text: '' })

        try {
            if (isSignUp) {
                if (!fullName) {
                    setMessage({ type: 'error', text: 'Full name is required' })
                    setLoading(false)
                    return
                }

                // Sign up with Convex Auth (Password provider)
                await signIn('password', {
                    email,
                    password,
                    flow: 'signUp',
                })

                // After sign-up, create profile with role
                // Small delay to ensure auth is ready
                setTimeout(async () => {
                    try {
                        await createProfile({ fullName, role })
                    } catch (err) {
                        console.error('Profile creation error:', err)
                    }
                }, 1000)
            } else {
                // Sign in
                await signIn('password', {
                    email,
                    password,
                    flow: 'signIn',
                })
            }
        } catch (err) {
            setMessage({
                type: 'error',
                text: err.message || 'Authentication failed. Please check your credentials.',
            })
            setLoading(false)
        }
    }

    return (
        <div className="auth-container glass premium-card">
            <div className="auth-header">
                <h1>{isSignUp ? 'Create Account' : 'Welcome to Campuseyes'}</h1>
                <p className="text-muted">
                    {isSignUp ? 'Join the community' : 'Sign in to manage tickets'}
                </p>
            </div>

            <form className="auth-form" onSubmit={handleAuth}>
                {isSignUp && (
                    <div className="form-group">
                        <label>Full Name</label>
                        <input
                            type="text"
                            className="glass-input"
                            placeholder="e.g. Rajiv Singh"
                            required
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                        />
                    </div>
                )}

                <div className="form-group">
                    <label>Email Address</label>
                    <input
                        type="email"
                        className="glass-input"
                        placeholder="university@email.com"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                    />
                </div>

                <div className="form-group">
                    <label>Password</label>
                    <input
                        type="password"
                        className="glass-input"
                        placeholder="••••••••"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                    />
                </div>

                {isSignUp && (
                    <div className="form-group">
                        <label>I am a...</label>
                        <div className="role-selector">
                            <button
                                type="button"
                                className={`role-btn ${role === 'student' ? 'active' : ''}`}
                                onClick={() => setRole('student')}
                            >
                                Student
                            </button>
                            <button
                                type="button"
                                className={`role-btn ${role === 'authority' ? 'active' : ''}`}
                                onClick={() => setRole('authority')}
                            >
                                Authority
                            </button>
                        </div>
                    </div>
                )}

                {message.text && (
                    <div className={`auth-message ${message.type}`}>
                        {message.text}
                    </div>
                )}

                <button type="submit" className="btn btn-primary full-width" disabled={loading}>
                    {loading ? 'Processing...' : (isSignUp ? 'Sign Up' : 'Log In')}
                </button>
            </form>

            <div className="auth-footer">
                <p>
                    {isSignUp ? 'Already have an account?' : 'Need an account?'}
                    <button className="text-btn" onClick={() => setIsSignUp(!isSignUp)}>
                        {isSignUp ? 'Log In' : 'Sign Up'}
                    </button>
                </p>
            </div>
        </div>
    )
}

export default Auth
