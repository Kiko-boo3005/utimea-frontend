import { apiClient, type ApiResponse } from '@/lib/api-client'

export type StudentNotification = {
  id?: number
  title?: string
  message?: string
  createdAt?: string
  read?: boolean
  [key: string]: unknown
}

export const notificationsService = {
  getByStudentMajorSection: async (
    majorSectionId: number
  ): Promise<StudentNotification[]> => {
    try {
      const response = await apiClient.get(`/api/notifications/student/${majorSectionId}`)
      
      // Handle different response structures
      let data = response.data
      
      // If wrapped in ApiResponse format
      if (data && typeof data === 'object' && 'data' in data) {
        data = data.data
      }
      
      // If it's an array, return it
      if (Array.isArray(data)) {
        return data
      }
      
      // If it's an object with content array
      if (data && typeof data === 'object' && 'content' in data && Array.isArray(data.content)) {
        return data.content
      }
      
      // If it's an object with a data property that's an array
      if (data && typeof data === 'object' && 'data' in data && Array.isArray(data.data)) {
        return data.data
      }
      
      return []
    } catch (error: any) {
      console.error('Error fetching notifications:', error)
      // Return empty array on error instead of throwing
      return []
    }
  },
}
