import dotenv from 'dotenv'
import pg from 'pg'
import bcrypt from 'bcryptjs'

dotenv.config({ path: '.env.local' })
dotenv.config()

const { Pool } = pg

async function createSuperAdmin() {
  const connectionString =
    process.env.DATABASE_URL_ADMIN || process.env.DATABASE_URL
  const email = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase()
  const password = process.env.SUPER_ADMIN_PASSWORD
  const fullName = process.env.SUPER_ADMIN_NAME?.trim() || 'Super Admin'

  if (!connectionString) {
    throw new Error(
      'DATABASE_URL_ADMIN or DATABASE_URL is required in .env.local',
    )
  }

  if (!email || !password) {
    throw new Error(
      'SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD are required in .env.local',
    )
  }

  if (password.length < 12) {
    throw new Error('SUPER_ADMIN_PASSWORD must contain at least 12 characters')
  }

  const pool = new Pool({ connectionString })

  try {
    const passwordHash = await bcrypt.hash(password, 12)

    const result = await pool.query(
      `
        INSERT INTO super_admins (
          email,
          password_hash,
          full_name,
          is_active
        )
        VALUES ($1, $2, $3, true)
        ON CONFLICT (email) DO NOTHING
        RETURNING id
      `,
      [email, passwordHash, fullName],
    )

    if (result.rowCount && result.rowCount > 0) {
      console.log(`Super administrator created: ${email}`)
    } else {
      console.log(`Super administrator already exists: ${email}`)
    }
  } finally {
    await pool.end()
  }
}

createSuperAdmin().catch((error) => {
  console.error('Failed to create super administrator:', error.message)
  process.exit(1)
})