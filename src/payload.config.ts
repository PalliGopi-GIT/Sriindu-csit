import 'dotenv/config'

import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { s3Storage } from '@payloadcms/storage-s3'
import { buildConfig } from 'payload'
import sharp from 'sharp'

import { AcademicYears } from './collections/AcademicYears'
import { Achievements } from './collections/Achievements'
import { Announcements } from './collections/Announcements'
import { AuditLogs } from './collections/AuditLogs'
import { Companies } from './collections/Companies'
import { Events } from './collections/Events'
import { Facilities } from './collections/Facilities'
import { Faculty } from './collections/Faculty'
import { GalleryAlbums } from './collections/GalleryAlbums'
import { Media } from './collections/Media'
import { Pages } from './collections/Pages'
import { PlacementReports } from './collections/PlacementReports'
import { Programs } from './collections/Programs'
import { Regulations } from './collections/Regulations'
import { Resources } from './collections/Resources'
import { Staff } from './collections/Staff'
import { Subjects } from './collections/Subjects'
import { Users } from './collections/Users'
import { SiteSettings } from './globals/SiteSettings'
import { env } from './lib/env'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const origin = process.env.SITE_ORIGIN || env.NEXT_PUBLIC_SITE_URL

const credentials =
  env.S3_ACCESS_KEY_ID && env.S3_SECRET_ACCESS_KEY
    ? { accessKeyId: env.S3_ACCESS_KEY_ID, secretAccessKey: env.S3_SECRET_ACCESS_KEY }
    : undefined

if (
  (env.S3_BUCKET || env.S3_ACCESS_KEY_ID || env.S3_SECRET_ACCESS_KEY) &&
  !(env.S3_BUCKET && credentials)
) {
  throw new Error('Configure the storage bucket and both credentials together')
}

const storage = s3Storage({
  enabled: Boolean(env.S3_BUCKET),
  alwaysInsertFields: true,
  collections: {
    media: {
      prefix: 'media',
      signedDownloads: { expiresIn: 60, shouldUseSignedURL: ({ req }) => Boolean(req.user) },
    },
  },
  bucket: env.S3_BUCKET ?? '',
  config: {
    credentials,
    region: env.S3_REGION || 'auto',
    endpoint: env.S3_ENDPOINT,
    forcePathStyle: env.S3_FORCE_PATH_STYLE === 'true',
  },
})

const migration = process.argv.some((arg) => /^migrate(?::|$)/.test(arg))
const connectionString = migration ? env.DATABASE_URL_UNPOOLED : env.DATABASE_URL
if (!connectionString) throw new Error('Direct migration URL required')

export default buildConfig({
  admin: {
    user: Users.slug,
    meta: {
      titleSuffix: ' — CSIT Administration',
    },
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections: [
    Users,
    Media,
    AcademicYears,
    Programs,
    Regulations,
    Subjects,
    Faculty,
    Staff,
    Announcements,
    Events,
    Resources,
    GalleryAlbums,
    Facilities,
    Companies,
    PlacementReports,
    Achievements,
    Pages,
    AuditLogs,
  ],
  globals: [SiteSettings],
  editor: lexicalEditor(),
  secret: env.PAYLOAD_SECRET,
  serverURL: origin,
  cors: [origin],
  csrf: [origin],
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: {
      connectionString,
    },
    migrationDir: path.resolve(dirname, '../db/migrations'),
    push: false,
  }),
  sharp,
  plugins: [storage],
  defaultDepth: 1,
})
