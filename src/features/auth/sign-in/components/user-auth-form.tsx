import { useState } from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from '@tanstack/react-router'
import { Loader2, LogIn } from 'lucide-react'
import { toast } from 'sonner'
import { useAuthStore } from '@/stores/auth-store'
import { usersService } from '@/features/users/users-service'
import { cn } from '@/lib/utils'
import { authService } from '@/features/auth/auth-service'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/password-input'

const formSchema = z.object({
  email: z.email({
    error: (iss) => (iss.input === '' ? 'Please enter your email' : undefined),
  }),
  password: z
    .string()
    .min(1, 'Please enter your password')
    .min(6, 'Password must be at least 6 characters long'),
})

interface UserAuthFormProps extends React.HTMLAttributes<HTMLFormElement> {
  redirectTo?: string
}

export function UserAuthForm({
  className,
  redirectTo,
  ...props
}: UserAuthFormProps) {
  const [isLoading, setIsLoading] = useState(false)
  const navigate = useNavigate()
  const { auth } = useAuthStore()

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  })

  

  async function onSubmit(data: z.infer<typeof formSchema>) {
    setIsLoading(true)
    try {
      const response = await authService.login({ email: data.email, password: data.password })

      // Set access token first so subsequent API calls include auth
      auth.setAccessToken(response.token)

      // Fetch full user details (includes majorSection for students)
      let fullUser: any = null
      try {
        fullUser = await usersService.getById(response.userId)
      } catch (err) {
        fullUser = null
      }


      auth.setUser({
        email: response.email,
        role: response.role,
        userId: response.userId,
        name: fullUser?.name ?? undefined,
        majorSection: fullUser?.majorSection ?? undefined,
      })

      // Determine redirect path based on role
      let targetPath = redirectTo
      if (!targetPath) {
        const role = response.role.toLowerCase()
        if (role === 'admin') {
          targetPath = '/admin/dashboard'
        } else if (role === 'teacher') {
          targetPath = '/teachers/welcome'
        } else if (role === 'student') {
          targetPath = '/students/welcome'
        } else {
          targetPath = '/'
        }
      }

      navigate({ to: targetPath as any, replace: true })
      toast.success(`Welcome back, ${data.email}!`)
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Invalid email or password'
      toast.error(errorMessage)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className={cn('grid gap-3', className)} {...props}>
        <FormField
          control={form.control}
          name='email'
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input placeholder='name@example.com' {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name='password'
          render={({ field }) => (
            <FormItem className='relative'>
              <FormLabel>Password</FormLabel>
              <FormControl>
                <PasswordInput placeholder='********' {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button className='mt-2' disabled={isLoading}>
          {isLoading ? <Loader2 className='animate-spin' /> : <LogIn />}
          Sign in
        </Button>
      </form>
    </Form>
  )
}
