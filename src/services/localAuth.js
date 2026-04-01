import { clearTokens, getRefreshToken, request, setTokens } from './apiClient'

const CURRENT_USER_KEY = 'studyapp_current_user'
const LEGACY_CURRENT_USER_KEY = 'currentUser'

function setCurrentUser(user) {
  localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user))
  localStorage.setItem(LEGACY_CURRENT_USER_KEY, JSON.stringify(user))
}

function getStoredUser() {
  const json = localStorage.getItem(CURRENT_USER_KEY) || localStorage.getItem(LEGACY_CURRENT_USER_KEY)
  if (!json) return null

  try {
    const user = JSON.parse(json)
    if (user && !localStorage.getItem(CURRENT_USER_KEY)) {
      localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user))
    }
    return user
  } catch {
    return null
  }
}

function clearCurrentUser() {
  localStorage.removeItem(CURRENT_USER_KEY)
  localStorage.removeItem(LEGACY_CURRENT_USER_KEY)
}

function isAuthError(error) {
  return error?.status === 401 || error?.status === 403
}

export async function signup(email, name, password) {
  try {
    await request('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify({
        email,
        name,
        password,
        passwordConfirm: password,
        termsAgreed: true,
      }),
    })

    return { success: true }
  } catch (error) {
    return { success: false, message: error.message || '회원가입에 실패했습니다.' }
  }
}

export async function login(email, password) {
  try {
    const tokenData = await request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })

    setTokens(tokenData)

    if (tokenData?.user) {
      setCurrentUser(tokenData.user)
    }

    return { success: true, user: tokenData?.user }
  } catch (error) {
    return {
      success: false,
      message: error.message || '이메일 또는 비밀번호가 올바르지 않습니다.',
    }
  }
}

export async function logout() {
  try {
    const refreshToken = getRefreshToken()
    if (refreshToken) {
      await request('/api/auth/logout', {
        method: 'POST',
        body: JSON.stringify({ refreshToken }),
      })
    }
  } catch {
    // ignore
  } finally {
    clearTokens()
    clearCurrentUser()
  }

  return { success: true }
}

export async function getUser() {
  try {
    const user = await request('/api/users/me', { method: 'GET' })
    if (user) {
      setCurrentUser(user)
      return { success: true, user }
    }

    const storedUser = getStoredUser()
    if (storedUser) return { success: true, user: storedUser }
    return { success: false, message: '인증 필요' }
  } catch (error) {
    if (isAuthError(error)) {
      clearTokens()
      clearCurrentUser()
      return { success: false, message: '인증이 만료되었습니다. 다시 로그인해주세요.' }
    }

    const storedUser = getStoredUser()
    if (storedUser) return { success: true, user: storedUser }
    return { success: false, message: error.message || '인증 필요' }
  }
}
