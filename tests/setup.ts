import 'dotenv/config'

// Unit and integration tests use the local media directory. Keep them from
// writing fixtures into the shared object store configured for development.
process.env.S3_BUCKET = ''
