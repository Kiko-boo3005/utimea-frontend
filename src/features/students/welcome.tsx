import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuthStore } from '@/stores/auth-store'
import { useQuery } from '@tanstack/react-query'
import { timetablesService } from '../timetables/timetables-service'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { Loader2, Calendar } from 'lucide-react'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'

export function StudentsWelcome() {
  const { auth } = useAuthStore()
  const navigate = useNavigate()

  const [timetableInfoId, setTimetableInfoId] = useState<string>('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Fetch all timetable infos from timetable_info table
  const { data: timetableInfosPage, isLoading: isLoadingTimetableInfos, error: timetableInfosError } = useQuery({
    queryKey: ['timetableInfos', 'students-welcome'],
    queryFn: async () => {
      try {
        const result = await timetablesService.getAllInfo({
          page: 0,
          size: 1000, // Get all timetable infos
        })
        console.log('Timetable infos loaded:', result)
        return result
      } catch (error) {
        console.error('Error fetching timetable infos:', error)
        throw error
      }
    },
  })

  const timetableInfos = timetableInfosPage?.content || []

  const handleConfirm = async () => {
    if (!timetableInfoId) {
      return
    }

    setIsSubmitting(true)
    try {
      // Store the selected timetable_info_id
      auth.setAcademicSelection?.({
        timetableInfoId: Number(timetableInfoId),
      })

      // Navigate to My Schedule
      navigate({ to: '/students/schedule' as any, replace: true })
    } catch (error) {
      console.error('Error saving selection:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <>
      <Header />
      <Main>
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Welcome</h1>
            <p className="text-muted-foreground mt-2">
              Select your academic year to view your class schedule
            </p>
          </div>

          <div className="flex justify-center">
            <Card className="w-full max-w-lg">
              <CardHeader>
                <div className="flex items-center justify-center gap-2">
                  <Calendar className="h-5 w-5 text-primary" />
                  <CardTitle className="text-center">Select Academic Year</CardTitle>
                </div>
                <CardDescription className="text-center">
                  Choose the academic year and semester from the list below.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium leading-none text-center block">
                    Academic Year
                  </label>
                  <Select
                    value={timetableInfoId}
                    onValueChange={setTimetableInfoId}
                    disabled={isLoadingTimetableInfos}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select academic year" />
                    </SelectTrigger>
                    <SelectContent 
                      position="popper" 
                      side="bottom" 
                      sideOffset={4}
                      className="z-50"
                    >
                      {isLoadingTimetableInfos ? (
                        <div className="px-2 py-1.5 text-sm text-muted-foreground">Loading...</div>
                      ) : timetableInfosError ? (
                        <div className="px-2 py-1.5 text-sm text-destructive">
                          Error loading timetable information
                        </div>
                      ) : timetableInfos.length === 0 ? (
                        <div className="px-2 py-1.5 text-sm text-muted-foreground">
                          No timetable information available
                        </div>
                      ) : (
                        timetableInfos.map((info) => (
                          <SelectItem key={info.id} value={String(info.id)}>
                            {info.name}
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex justify-center">
                  <Button
                    onClick={handleConfirm}
                    disabled={!timetableInfoId || isSubmitting}
                    className="w-auto min-w-[200px]"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      'View Schedule'
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </Main>
    </>
  )
}
