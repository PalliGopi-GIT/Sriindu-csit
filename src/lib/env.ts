import { z } from 'zod'

const optionalString = z.preprocess(
  (value) => (value === '' ? undefined : value),
  z.string().trim().min(1).optional(),
)

const envSchema = z.object({
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  DATABASE_URL_UNPOOLED: optionalString,
  PAYLOAD_SECRET: z.string().min(32, 'PAYLOAD_SECRET must be at least 32 characters'),
  NEXT_PUBLIC_SITE_URL: z
    .string()
    .url()
    .refine(
      (value) => {
        try {
          const url = new URL(value)
          return (
            (url.protocol === 'http:' || url.protocol === 'https:') &&
            !url.username &&
            !url.password &&
            !url.search &&
            !url.hash
          )
        } catch {
          return false
        }
      },
      {
        message:
          'NEXT_PUBLIC_SITE_URL must be an absolute http(s) URL without credentials, query or hash.',
      },
    )
    .default('http://localhost:3000'),
  SEED_PASSWORD: optionalString,
  S3_BUCKET: optionalString,
  S3_REGION: optionalString,
  S3_ENDPOINT: optionalString,
  S3_ACCESS_KEY_ID: optionalString,
  S3_SECRET_ACCESS_KEY: optionalString,
  S3_FORCE_PATH_STYLE: z.enum(['true', 'false']).optional(),
  // Neon Object Storage injects AWS-standard variables. The S3_* names remain
  // supported for other providers and for explicit overrides.
  AWS_ACCESS_KEY_ID: optionalString,
  AWS_SECRET_ACCESS_KEY: optionalString,
  AWS_ENDPOINT_URL_S3: optionalString,
  AWS_REGION: optionalString,
})

const parsed = envSchema.safeParse(process.env)

if (!parsed.success) {
  const names = [...new Set(parsed.error.issues.map((issue) => issue.path.join('.')))]
  throw new Error(`Invalid environment configuration. Check: ${names.join(', ')}`)
}

export const env = parsed.data
