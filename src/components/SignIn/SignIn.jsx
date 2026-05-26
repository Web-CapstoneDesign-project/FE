import React, { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Icon } from '@iconify/react'
import * as localAuth from '../../services/localAuth'
import '../../styles/auth.scss'

export default function SignIn() {
  const navigate = useNavigate()
  const [email, setEmail]       = useState('')
  const [name, setName]         = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm]   = useState('')
  const [agree, setAgree]       = useState(false)
  const [showPw, setShowPw]     = useState(false)
  const [error, setError]       = useState('')
  const [loading, setLoading]   = useState(false)

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!email || !name || !password || !confirm) {
      setError('모든 필드를 입력해주세요.')
      return
    }
    if (!/.+@.+\..+/.test(email)) {
      setError('올바른 이메일 형식이 아닙니다.')
      return
    }
    if (password.length < 8) {
      setError('비밀번호는 8자 이상이어야 합니다.')
      return
    }
    if (password !== confirm) {
      setError('비밀번호가 일치하지 않습니다.')
      return
    }
    if (!agree) {
      setError('약관에 동의해주세요.')
      return
    }

    try {
      setLoading(true)
      const result = await localAuth.signup(email, name, password)
      if (!result.success) {
        setError(result.message || '회원가입에 실패했습니다.')
        return
      }
      navigate('/auth/login', { replace: true })
    } catch (e) {
      setError(e.message || '회원가입에 실패했습니다. 다시 시도해주세요.')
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
          <h1>시작해볼까요?</h1>
          <p>이메일과 비밀번호를 입력해 계정을 생성하세요.</p>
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
            <label className="auth-label" htmlFor="name">이름</label>
            <div className="auth-input-wrap">
              <Icon icon="lucide:user" className="auth-input-icon" width={15} height={15} />
              <input
                id="name"
                type="text"
                className="auth-input has-icon"
                placeholder="홍길동"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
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
                placeholder="8자 이상"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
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

          <div className="auth-field">
            <label className="auth-label" htmlFor="confirm">비밀번호 확인</label>
            <div className="auth-input-wrap">
              <Icon icon="lucide:lock-keyhole" className="auth-input-icon" width={15} height={15} />
              <input
                id="confirm"
                type={showPw ? 'text' : 'password'}
                className="auth-input has-icon"
                placeholder="한 번 더 입력"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                autoComplete="new-password"
                required
              />
            </div>
          </div>

          <label className="agree-row">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
            <span>서비스 약관 및 개인정보 처리방침에 동의합니다.</span>
          </label>

          <button type="submit" className="auth-submit-btn" disabled={loading}>
            {loading
              ? <><Icon icon="lucide:loader-circle" className="auth-spinner" width={16} height={16} />생성 중…</>
              : '계정 생성'
            }
          </button>
        </form>

        <div className="auth-footer">
          <span>이미 계정이 있으신가요?</span>
          <Link to="/auth/login" className="link">로그인</Link>
        </div>

        <div className="auth-secondary-actions">
          <button className="btn ghost" onClick={() => navigate('/')}>← 홈으로</button>
        </div>
      </div>
    </div>
  )
}
