import { isDemo, isMockAuth } from '../../shared/demo'
import type { UserInfo } from './types/user-info'
import Keycloak, { type KeycloakTokenParsed } from 'keycloak-js'
import { defineStore } from 'pinia'
import { onMounted, ref } from 'vue'
 
export const useAuthStore = defineStore('auth', () => {
  const disableAuth = false//import.meta.env.VITE_DISABLE_AUTH == 'true'
  const kcCred = {
    url: import.meta.env.VITE_AUTH_URL,
    clientId: import.meta.env.VITE_AUTH_CLIENT,
    realm: import.meta.env.VITE_AUTH_REALM
  }
 // console.log(kcCred)
  const keycloakInstance = isMockAuth ? null : new Keycloak(kcCred)
 // console.log(keycloakInstance)
  if (keycloakInstance) keycloakInstance.onTokenExpired = async () => {
    const updateResult = await keycloakInstance!.updateToken(20)
    if (updateResult) {
      token.value = keycloakInstance!.token
    }
  }
  const isAuthenticated = ref(disableAuth ?? true)
  const user = ref<UserInfo>()
  const theme = ref<'theme-light' | 'theme-dark'>()
  const token = ref()
  const tokenParsed = ref<KeycloakTokenParsed>()
 

 
  if (disableAuth) {
    user.value = {
      id: '',
      username: 'anon',
      email: 'anonymous@nissin.com',
      firstName: 'anonymous',
      lastName: 'user',
      job_title: 'tester',
      monogram: 'UA',
      name: 'User Anonymous'
    }
  }
 
  const demoUrl = new URL('demo/session', (import.meta.env.VITE_API_URL || 'http://127.0.0.1:3000').replace(/\/?$/, '/'))
  const demoKey = 'guestregister-demo-token'
  const clearDemo = () => {
    sessionStorage.removeItem(demoKey)
    token.value = undefined
    tokenParsed.value = undefined
    user.value = undefined
    isAuthenticated.value = false
  }
  const applyDemo = (session: any) => {
    user.value = session.user
    token.value = session.accessToken
    tokenParsed.value = session.payload
    sessionStorage.setItem(demoKey, session.accessToken)
    isAuthenticated.value = true
  }
  const loginDemo = async (role: 'porta' | 'admin') => {
    const response = await fetch(demoUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ role }) })
    if (!response.ok) throw new Error('Demo login failed')
    applyDemo(await response.json())
  }
  const initDemo = async () => {
    const saved = sessionStorage.getItem(demoKey)
    if (!saved) { clearDemo(); return }
    try {
      const response = await fetch(demoUrl, { headers: { Authorization: 'Bearer ' + saved }, cache: 'no-store' })
      if (!response.ok) { clearDemo(); return }
      applyDemo(await response.json())
    } catch { clearDemo() }
  }

  const init = async () => {
    if (isMockAuth) return initDemo()
    if (isAuthenticated.value === true) return
 
    try {
      isAuthenticated.value = await keycloakInstance!.init({
        onLoad: 'login-required',
        responseMode: 'query',
        pkceMethod: 'S256',
        checkLoginIframe: false
      })
    } catch (error) {
      console.error(error)
    }
 
    token.value = keycloakInstance!.token
    tokenParsed.value = keycloakInstance!.tokenParsed
 
    await getUser()
  }
 
  const getUser = async () => {
    if (isMockAuth) return initDemo()
    if (!isAuthenticated.value) {
      console.error('Cannot get the user info. The user is not authenticated')
 
      keycloakInstance!.login()
      return
    }
 
    try {
      if (isDemo) {
        // OIDC profile claims are already available after the validated login.
        const claims = keycloakInstance!.tokenParsed!;
        user.value = {
          id: claims.sub!, username: claims.preferred_username,
          email: claims.email, firstName: claims.given_name,
          lastName: claims.family_name,
        } as UserInfo;
      } else user.value = (await keycloakInstance!.loadUserProfile()) as any
    } catch (error) {
      console.error(error)
      return
    }
 
    if (user.value) {
      user.value.monogram = `${user.value.firstName?.[0]}${user.value.lastName?.[0]}`
      user.value.name = `${user.value.firstName} ${user.value.lastName}`
      user.value.roles =
        tokenParsed.value?.resource_access?.[import.meta.env.VITE_AUTH_CLIENT]?.roles
    }
  }
 
  const getAccessToken = async (): Promise<string> => {
    if (isMockAuth) {
      await initDemo()
      if (!token.value) { location.assign('/login'); throw new Error('Demo session expired') }
      return token.value
    }
    await keycloakInstance!.updateToken(30)
    token.value = keycloakInstance!.token
    if (!keycloakInstance!.token) throw new Error('Not authenticated')
    return keycloakInstance!.token
  }

  const logout = async () => {
    if (isMockAuth) {
      try { await fetch(demoUrl, { method: 'DELETE', headers: { Authorization: 'Bearer ' + token.value } }) }
      finally { clearDemo(); location.assign('/login') }
      return
    }
    await keycloakInstance!.logout({
      redirectUri: `${location.protocol}//${location.host}${location.pathname}`
    })
  }
  const adjustTheme = async (value: typeof theme.value) => {
    theme.value = value
    localStorage.setItem('theme', theme.value as string)
  }
 
  onMounted(() => {
    
    const storedTheme = localStorage.getItem('theme')
    
    if (['theme-light', 'theme-dark'].includes(storedTheme as string)) {
      theme.value = storedTheme as typeof theme.value
    }
  })

  return {
    init,
    loginDemo,
    getAccessToken,
    isAuthenticated,
    user,
    logout,
    token,
    tokenParsed,
    disableAuth,
    theme,
    adjustTheme
  }
})