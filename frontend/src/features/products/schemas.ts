import { z } from 'zod'
import type { Product, ProductInput } from './types'

/** Mirrors the API domain rules (see `Product.Apply` and the EF precision of 18,2). */
export const NAME_MAX_LENGTH = 200
export const DESCRIPTION_MAX_LENGTH = 2000
export const STOCK_MAX = 2_147_483_647
const PRICE_MAX_INTEGER_DIGITS = 16

const NUMBER_PATTERN = /^[+-]?(\d+\.?\d*|\.\d+)$/
const INTEGER_PATTERN = /^[+-]?\d+$/

function priceIssue(value: string): string | null {
  if (!NUMBER_PATTERN.test(value)) return 'Price must be a number.'
  if (Number(value) < 0) return 'Price cannot be negative.'
  const [integerPart = '', decimals = ''] = value.replace(/^[+-]/, '').split('.')
  if (decimals.length > 2) return 'Price can have at most 2 decimal places.'
  if (integerPart.replace(/^0+/, '').length > PRICE_MAX_INTEGER_DIGITS) return 'Price is too large.'
  return null
}

function stockIssue(value: string): string | null {
  if (!INTEGER_PATTERN.test(value)) return 'Stock must be a whole number.'
  const stock = Number(value)
  if (stock < 0) return 'Stock cannot be negative.'
  if (stock > STOCK_MAX) return `Stock must be at most ${STOCK_MAX.toLocaleString('en-US')}.`
  return null
}

/** Runs `check` only on non-empty input so "required" is the single message for blanks. */
function numericField(requiredMessage: string, check: (value: string) => string | null) {
  return z
    .string()
    .trim()
    .min(1, requiredMessage)
    .superRefine((value, ctx) => {
      if (value === '') return
      const message = check(value)
      if (message) ctx.addIssue({ code: 'custom', message })
    })
    .transform(Number)
}

/** Form values are strings (as typed); the parsed output is the API request body. */
export const productFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Name is required.')
    .max(NAME_MAX_LENGTH, `Name must be at most ${NAME_MAX_LENGTH} characters.`),
  description: z
    .string()
    .trim()
    .max(
      DESCRIPTION_MAX_LENGTH,
      `Description must be at most ${DESCRIPTION_MAX_LENGTH} characters.`,
    )
    .transform((value) => (value === '' ? null : value)),
  price: numericField('Price is required.', priceIssue),
  stock: numericField('Stock is required.', stockIssue),
}) satisfies z.ZodType<ProductInput, ProductFormValues>

export interface ProductFormValues {
  name: string
  description: string
  price: string
  stock: string
}

export const EMPTY_PRODUCT_FORM: ProductFormValues = {
  name: '',
  description: '',
  price: '',
  stock: '',
}

export function toFormValues(product: Product): ProductFormValues {
  return {
    name: product.name,
    description: product.description ?? '',
    price: String(product.price),
    stock: String(product.stock),
  }
}
