import { z } from 'zod'

const email = z
  .string()
  .trim()
  .min(1, 'Email is required.')
  .pipe(z.email('Enter a valid email address.'))

/** Mirrors the ASP.NET Core Identity password options configured on the API. */
export const PASSWORD_RULES = [
  {
    id: 'length',
    label: 'At least 8 characters',
    test: (v: string) => v.length >= 8,
    message: 'Password must be at least 8 characters.',
  },
  {
    id: 'digit',
    label: 'A digit (0-9)',
    test: (v: string) => /[0-9]/.test(v),
    message: "Password must contain at least one digit ('0'-'9').",
  },
  {
    id: 'lower',
    label: 'A lowercase letter (a-z)',
    test: (v: string) => /[a-z]/.test(v),
    message: "Password must contain at least one lowercase letter ('a'-'z').",
  },
  {
    id: 'upper',
    label: 'An uppercase letter (A-Z)',
    test: (v: string) => /[A-Z]/.test(v),
    message: "Password must contain at least one uppercase letter ('A'-'Z').",
  },
  {
    id: 'symbol',
    label: 'A symbol (e.g. ! @ # $)',
    test: (v: string) => /[^a-zA-Z0-9]/.test(v),
    message: 'Password must contain at least one non-alphanumeric character.',
  },
] as const

const strongPassword = PASSWORD_RULES.reduce(
  (schema, rule) => schema.refine(rule.test, rule.message),
  z.string().min(1, 'Password is required.'),
)

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Password is required.'),
})

export const registerSchema = z
  .object({
    email,
    password: strongPassword,
    confirmPassword: z.string().min(1, 'Please confirm your password.'),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ['confirmPassword'],
    error: 'Passwords do not match.',
  })

export type LoginValues = z.infer<typeof loginSchema>
export type RegisterValues = z.infer<typeof registerSchema>
