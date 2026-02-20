import { create } from 'zustand'
import { getCookie, setCookie, removeCookie } from '@/lib/cookies'

const ACCESS_TOKEN = 'thisisjustarandomstring'
const USER_DATA = 'user_data'

interface AuthUser {
  email: string
  role: string
  userId: number
  // Add these lines below
  name?: string 
  majorSection?: {
    id: number
    name: string
  }
}

interface AuthState {
  auth: {
    user: AuthUser | null
    academicSelection?: { timetableInfoId?: number | null; academicYearId?: number | null; semester?: string | null; majorSectionYearId?: number | null; majorSectionId?: number | null } | null
    setAcademicSelection?: (selection: { timetableInfoId?: number | null; academicYearId?: number | null; semester?: string | null; majorSectionYearId?: number | null; majorSectionId?: number | null } | null) => void
    setUser: (user: AuthUser | null) => void
    accessToken: string
    setAccessToken: (accessToken: string) => void
    resetAccessToken: () => void
    reset: () => void
  }
}

export const useAuthStore = create<AuthState>()((set) => {
  const cookieState = getCookie(ACCESS_TOKEN)
  const userDataState = getCookie(USER_DATA)
  const initToken = cookieState ? JSON.parse(cookieState) : ''
  const initUser = userDataState ? JSON.parse(userDataState) : null
  
  return {
    auth: {
      user: initUser,
      // persisted academic selection for students
      academicSelection: initUser?.academicSelection ?? null,
      setUser: (user) => {
        if (user) {
          setCookie(USER_DATA, JSON.stringify(user))
        } else {
          removeCookie(USER_DATA)
        }
        set((state) => ({ ...state, auth: { ...state.auth, user } }))
      },
      setAcademicSelection: (selection) =>
        set((state) => {
          // persist selection alongside user cookie
          try {
            const currentUser = state.auth.user
            if (currentUser) {
              const userWithSelection = { ...currentUser, academicSelection: selection }
              setCookie(USER_DATA, JSON.stringify(userWithSelection))
              return { ...state, auth: { ...state.auth, user: userWithSelection, academicSelection: selection } }
            }
          } catch (e) {
            // ignore
          }
          return { ...state, auth: { ...state.auth, academicSelection: selection } }
        }),
      accessToken: initToken,
      setAccessToken: (accessToken) =>
        set((state) => {
          setCookie(ACCESS_TOKEN, JSON.stringify(accessToken))
          return { ...state, auth: { ...state.auth, accessToken } }
        }),
      resetAccessToken: () =>
        set((state) => {
          removeCookie(ACCESS_TOKEN)
          return { ...state, auth: { ...state.auth, accessToken: '' } }
        }),
      reset: () =>
        set((state) => {
          removeCookie(ACCESS_TOKEN)
          removeCookie(USER_DATA)
          return {
            ...state,
            auth: { ...state.auth, user: null, accessToken: '', academicSelection: null },
          }
        }),
    },
  }
})
