import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuthStore } from '@/stores/auth-store'
import { Bell, Loader2 } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { notificationsService } from '@/features/notifications/notifications-service'

export function StudentsNotifications() {
  const { auth } = useAuthStore()
  const majorSectionId = auth.user?.majorSection?.id

  const { data: notifications = [], isLoading } = useQuery({
    queryKey: ['notifications', 'student', majorSectionId],
    queryFn: () =>
      notificationsService.getByStudentMajorSection(Number(majorSectionId)),
    enabled: !!majorSectionId,
  })

  if (!majorSectionId) {
    return (
      <div className="container mx-auto p-4 bg-[#020617] min-h-screen text-slate-200">
        <p className="text-slate-400">Your major section is not set. Notifications will appear here once assigned.</p>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-4 space-y-4 bg-[#020617] min-h-screen text-slate-200">
      <div className="max-w-3xl mx-auto space-y-4">
        <div className="flex items-center gap-2 px-1">
          <Bell className="h-5 w-5 text-blue-400" />
          <h1 className="text-lg font-bold text-white tracking-tight">Notifications</h1>
        </div>
        <p className="text-blue-400 text-[11px] font-medium px-1">
          {auth.user?.majorSection?.name ?? 'Student'} — updates and announcements
        </p>

        <Card className="bg-[#0f172a] border-slate-800 shadow-xl overflow-hidden">
          <CardHeader className="border-b border-slate-800">
            <CardTitle className="text-sm font-bold text-slate-200">All Notifications</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-blue-400" />
              </div>
            ) : notifications.length === 0 ? (
              <div className="py-12 text-center text-slate-500 text-sm">
                No notifications yet.
              </div>
            ) : (
              <ul className="divide-y divide-slate-800">
                {notifications.map((n, i) => (
                  <li
                    key={(n as { id?: number }).id ?? i}
                    className="px-4 py-3 hover:bg-slate-800/20 transition-colors"
                  >
                    <div className="text-[11px] text-slate-500 uppercase tracking-wider">
                      {(n as { createdAt?: string }).createdAt
                        ? new Date((n as { createdAt: string }).createdAt).toLocaleString()
                        : ''}
                    </div>
                    <div className="font-semibold text-slate-200 mt-0.5">
                      {(n as { title?: string }).title ?? 'Notification'}
                    </div>
                    <div className="text-sm text-slate-400 mt-1">
                      {(n as { message?: string }).message ?? '-'}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
