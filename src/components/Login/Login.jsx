import React, { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Icon } from '@iconify/react'
import * as localAuth from '../../services/localAuth'
import '../../styles/auth.scss'

export default function Login() {
  const navigate = useNavigate()
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw]     = useState(false)
  const [error, setError]       = useState('')
  const [loading, setLoading]   = useState(false)

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!email || !password) {
      setError('이메일과 비밀번호를 입력해주세요.')
      return
    }
    if (!/.+@.+\..+/.test(email)) {
      setError('올바른 이메일 형식이 아닙니다.')
      return
    }

    try {
      setLoading(true)
      const result = await localAuth.login(email, password)
      if (!result.success) {
        setError(result.message || '로그인에 실패했습니다.')
        return
      }
      navigate('/home', { replace: true })
    } catch (e) {
      setError(e.message || '로그인에 실패했습니다. 다시 시도해주세요.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-root">
      <div className="auth-card page-enter">
        <div className="auth-brand">
          <span className="auth-brand-icon"><Icon icon="lucide:book-open" width={20} height={20} /></span>
          <span className="auth-brand-name">CSTime</span>
        </div>

        <div className="auth-header">
          <h1>다시 만나서 반가워요</h1>
          <p>이메일과 비밀번호로 로그인하세요.</p>
        </div>

        {error && (
          <div className="auth-alert error" role="alert">
            <Icon icon="lucide:alert-circle" width={15} height={15} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={onSubmit} className="auth-form">
          <div className="auth-field">
            <label className="auth-label" htmlFor="email">이메일</label>
            <div className="auth-input-wrap">
              <Icon icon="lucide:mail" className="auth-input-icon" width={15} height={15} />
              <input
                id="email"
                type="email"
                className="auth-input has-icon"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>
          </div>

          <div className="auth-field">
            <label className="auth-label" htmlFor="password">비밀번호</label>
            <div className="auth-input-wrap">
              <Icon icon="lucide:lock" className="auth-input-icon" width={15} height={15} />
              <input
                id="password"
                type={showPw ? 'text' : 'password'}
                className="auth-input has-icon has-suffix"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="auth-eye-btn"
                onClick={() => setShowPw(!showPw)}
                aria-label={showPw ? '비밀번호 숨기기' : '비밀번호 보기'}
              >
                <Icon icon={showPw ? 'lucide:eye-off' : 'lucide:eye'} width={16} height={16} />
              </button>
            </div>
          </div>

          <button type="submit" className="auth-submit-btn" disabled={loading}>
            {loading
              ? <><Icon icon="lucide:loader-circle" className="auth-spinner" width={16} height={16} />로그인 중…</>
              : '로그인'
            }
          </button>
        </form>

        <div className="auth-footer">
          <span>계정이 없으신가요?</span>
          <Link to="/auth/signIn" className="link">회원가입</Link>
        </div>

        <div className="auth-secondary-actions">
          <button className="btn ghost" onClick={() => navigate('/')}>← 홈으로</button>
        </div>
      </div>
    </div>
  )
}
