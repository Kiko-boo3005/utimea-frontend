import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuthStore } from '@/stores/auth-store'
import { useQuery } from '@tanstack/react-query'
import { timetablesService } from '../timetables/timetables-service'
import { codesService } from '@/features/codes/codes-service'
import { useMemo, useEffect, useRef } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { Calendar, Loader2, Download, Printer } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'

export function StudentsSchedule() {
  const { auth } = useAuthStore()
  const navigate = useNavigate()

  // Get stored timetable_info_id from academic selection
  const academicSelection = (auth as any).academicSelection
  const timetableInfoId = academicSelection?.timetableInfoId

  // Redirect to welcome if no selection
  useEffect(() => {
    if (!timetableInfoId) {
      navigate({ to: '/students/welcome' as any })
    }
  }, [timetableInfoId, navigate])

  if (!timetableInfoId) {
    return null
  }

  // Fetch timetable info with timetables
  const { data: timetableInfoWithTimetables, isLoading: isLoadingData } = useQuery({
    queryKey: ['timetable-info-with-timetables', timetableInfoId],
    queryFn: () => timetablesService.getInfoById(Number(timetableInfoId)),
    enabled: !!timetableInfoId,
  })

  // Fetch timetable days and periods from codes
  const { data: timetableDays = [], isLoading: isLoadingDays } = useQuery({
    queryKey: ['timetableDays', 'students-schedule'],
    queryFn: () => codesService.getCodeValuesByConstantValue('TIMETABLE_DAYS'),
  })

  const { data: timetablePeriods = [], isLoading: isLoadingPeriods } = useQuery({
    queryKey: ['timetablePeriods', 'students-schedule'],
    queryFn: () => codesService.getCodeValuesByConstantValue('TIMETABLE_PERIODS'),
  })

  const allTimetables = timetableInfoWithTimetables?.timetables || []
  const timetableInfo = timetableInfoWithTimetables

  // Create timetable grid matching admin style
  const timetableGrid = useMemo(() => {
    if (!timetableDays.length || !timetablePeriods.length) {
      return null
    }

    // Create maps to match timetable data by name to code value IDs
    const dayMapByName = new Map(timetableDays.map(day => [day.codeValue.toLowerCase().trim(), day.id]))
    const periodMapByName = new Map(timetablePeriods.map(period => [period.codeValue.toLowerCase().trim(), period.id]))

    const grid: Record<string, Record<string, (typeof allTimetables)[0] | null>> = {}

    // Initialize grid with all day/period combinations
    timetableDays.forEach((day) => {
      grid[String(day.id)] = {}
      timetablePeriods.forEach((period) => {
        grid[String(day.id)][String(period.id)] = null
      })
    })

    // Populate grid with timetable entries
    if (allTimetables.length > 0) {
      allTimetables.forEach((tt) => {
        // Match by name first (more reliable than ID)
        const dayName = tt.timetableData.timetableDay.name.toLowerCase().trim()
        const periodName = tt.timetableData.timetablePeriod.name.toLowerCase().trim()
        
        const codeDayId = dayMapByName.get(dayName) ?? tt.timetableData.timetableDay.id
        const codePeriodId = periodMapByName.get(periodName) ?? tt.timetableData.timetablePeriod.id
        
        const dayIdStr = String(codeDayId)
        const periodIdStr = String(codePeriodId)
        
        if (grid[dayIdStr] && grid[dayIdStr][periodIdStr] === null) {
          grid[dayIdStr][periodIdStr] = tt
        }
      })
    }

    return grid
  }, [allTimetables, timetableDays, timetablePeriods])

  const isLoading = isLoadingData || isLoadingDays || isLoadingPeriods

  // Create a map of unique subjects with their lecturers
  const subjectLegend = useMemo(() => {
    const subjectMap = new Map<
      string,
      {
        code: string
        description: string | null
        lecturers: string[]
      }
    >()

    allTimetables.forEach((tt) => {
      const subjectCode = tt.timetableData.subject.code
      if (!subjectMap.has(subjectCode)) {
        const teacher = tt.timetableData.teacher
        const lecturerNames: string[] = []

        if (teacher?.name) {
          lecturerNames.push(teacher.name)
        }

        subjectMap.set(subjectCode, {
          code: subjectCode,
          description: tt.timetableData.subject.description,
          lecturers: lecturerNames,
        })
      } else {
        const existing = subjectMap.get(subjectCode)!
        const teacherName = tt.timetableData.teacher?.name

        if (teacherName && !existing.lecturers.includes(teacherName)) {
          existing.lecturers.push(teacherName)
        }
      }
    })

    return Array.from(subjectMap.values()).sort((a, b) => a.code.localeCompare(b.code))
  }, [allTimetables])

  const printRef = useRef<HTMLDivElement>(null)

  const handlePrint = () => {
    window.print()
  }

  const handleExportPDF = () => {
    // This changes the filename when you select "Save as PDF"
    const originalTitle = document.title
    const sectionName = timetableInfo?.majorSection?.name || 'Schedule'
    const timetableName = timetableInfo?.name || ''
    
    document.title = `Timetable_${sectionName}_${timetableName}`.replace(/\s+/g, '_')
    window.print()
    
    // Put the website title back to normal after printing
    setTimeout(() => {
      document.title = originalTitle
    }, 500)
  }

  return (
    <>
      <Header />
      <Main>
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">My Schedule</h1>
              <p className="text-muted-foreground mt-2">
                View your class timetable for the selected academic year
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                onClick={handlePrint}
                disabled={isLoading || !timetableInfo}>
                <Printer className="mr-2 h-4 w-4" />
                Print / Save as PDF
              </Button>
            </div>
          </div>

          <div ref={printRef} id="timetable-export-content" className="print:bg-white w-full">
            <Card className="print:shadow-none print:border-0">
              <CardHeader className="print:pb-4">
                <div className="flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-primary" />
                  <CardTitle>Timetable View</CardTitle>
                </div>
                <CardDescription>
                  {timetableInfo ? (
                    <>
                      <Badge variant="secondary" className="mr-2">
                        {timetableInfo.majorSection.name}
                      </Badge>
                      <span>{timetableInfo.name}</span>
                    </>
                  ) : (
                    'Loading timetable information...'
                  )}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
            {isLoading && !timetableGrid && (!timetableDays.length || !timetablePeriods.length) ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : (timetableDays.length > 0 && timetablePeriods.length > 0) ? (
              <>
                <div className="overflow-x-auto rounded-lg border">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="border-b bg-muted/50">
                        <th className="border-r p-3 text-left font-semibold">
                          DAY \ PERIOD
                        </th>
                        {timetablePeriods.map((period) => (
                          <th
                            key={period.id}
                            className="border-r p-3 text-center font-semibold last:border-r-0"
                          >
                            {period.codeValue}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {timetableDays.map((day, dayIndex) => (
                        <tr
                          key={day.id}
                          className={dayIndex < timetableDays.length - 1 ? 'border-b' : ''}
                        >
                          <td className="border-r bg-muted/30 p-3 font-medium">
                            {day.codeValue}
                          </td>
                          {timetablePeriods.map((period) => {
                            const entry = timetableGrid?.[String(day.id)]?.[String(period.id)]
                            return (
                              <td
                                key={period.id}
                                className={cn(
                                  'border-r p-3 text-center text-sm last:border-r-0 min-w-[120px]',
                                  entry ? 'bg-primary/5' : ''
                                )}
                              >
                                {isLoading && !entry ? (
                                  <div className="flex items-center justify-center">
                                    <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                                  </div>
                                ) : entry ? (
                                  <div className="space-y-1">
                                    <div className="font-semibold text-primary">
                                      {entry.timetableData.subject.description || entry.timetableData.subject.code}
                                    </div>
                                    <div className="text-xs text-muted-foreground">
                                      {entry.timetableData.room?.name ?? '-'} • {entry.timetableData.subjectType ?? '-'}
                                    </div>
                                  </div>
                                ) : (
                                  <span className="text-muted-foreground/50 text-xs">-</span>
                                )}
                              </td>
                            )
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Subject Legend */}
                {subjectLegend.length > 0 && (
                  <div className="rounded-lg border bg-card">
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="border-b bg-muted/30">
                            <th className="p-3 text-left font-semibold text-sm">Subject Code</th>
                            <th className="p-3 text-left font-semibold text-sm">Subject Description</th>
                            <th className="p-3 text-left font-semibold text-sm">Lecturer</th>
                          </tr>
                        </thead>
                        <tbody>
                          {subjectLegend.map((subject, index) => (
                            <tr
                              key={subject.code}
                              className={index < subjectLegend.length - 1 ? 'border-b' : ''}
                            >
                              <td className="p-3 font-medium text-sm">{subject.code}</td>
                              <td className="p-3 text-sm text-muted-foreground">
                                {subject.description || '-'}
                              </td>
                              <td className="p-3 text-sm text-muted-foreground">
                                {subject.lecturers.length > 0
                                  ? subject.lecturers.join(', ')
                                  : '-'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="py-12 text-center text-muted-foreground">
                {isLoading ? 'Loading timetable data...' : 'No timetable data available'}
              </div>
            )}
              </CardContent>
            </Card>
          </div>
        </div>
      </Main>

      <style>{`
  @media print {
    @page {
      size: A4 landscape; /* Forces horizontal view */
      margin: 5mm;
    }
    
    body * {
      visibility: hidden;
    }

    #timetable-export-content,
    #timetable-export-content * {
      visibility: visible;
    }

    #timetable-export-content {
      position: absolute;
      left: 0;
      top: 0;
      width: 100% !important;
      /* Adjust the zoom if the table is still too wide */
      zoom: 85%; 
    }

    table {
      width: 100% !important;
      border-collapse: collapse !important;
      /* This ensures the table stays within the page borders */
      table-layout: fixed; 
    }

    th, td {
      word-wrap: break-word;
      font-size: 10px !important; /* Smaller text to fit more columns */
      padding: 4px !important;
    }

    .print\\:shadow-none { box-shadow: none !important; }
    .print\\:border-0 { border: none !important; }
    
    /* Ensures background colors appear in the PDF */
    * {
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
  }
`}</style>
    </>
  )
}
