import { createFileRoute, redirect } from '@tanstack/react-router'
import { StudentsSchedule } from '@/features/students/schedule'
import { useAuthStore } from '@/stores/auth-store'

export const Route = createFileRoute('/_authenticated/students/schedule')({
  path: '/students/schedule',
  beforeLoad: () => {
    const { auth } = useAuthStore.getState()
    if (!auth.accessToken) {
      throw redirect({
        to: '/sign-in',
      })
    }
    const roleValue = auth.user?.role
    const roleName = typeof roleValue === 'string' ? roleValue : (roleValue?.name ?? '')
    if (!roleName || roleName.toLowerCase() !== 'student') {
      throw redirect({
        to: '/sign-in',
      })
    }
  },
  component: StudentsSchedule,
})
