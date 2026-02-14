import pg from 'pg';
const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export async function initDB() {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username TEXT UNIQUE NOT NULL,
        provider TEXT NOT NULL,
        api_key TEXT NOT NULL,
        avatar_url TEXT DEFAULT '',
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS conversations (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        skill_id TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW(),
        UNIQUE(user_id, skill_id)
      );

      CREATE TABLE IF NOT EXISTS messages (
        id SERIAL PRIMARY KEY,
        conversation_id INTEGER REFERENCES conversations(id) ON DELETE CASCADE,
        role TEXT NOT NULL,
        text TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);
    console.log('Database tables initialized');
  } finally {
    client.release();
  }
}

export async function findOrCreateUser(username, provider, apiKey) {
  const existing = await pool.query(
    'SELECT * FROM users WHERE username = $1',
    [username]
  );

  if (existing.rows.length > 0) {
    await pool.query(
      'UPDATE users SET provider = $1, api_key = $2, updated_at = NOW() WHERE username = $3',
      [provider, apiKey, username]
    );
    const updated = await pool.query('SELECT * FROM users WHERE username = $1', [username]);
    return updated.rows[0];
  }

  const result = await pool.query(
    'INSERT INTO users (username, provider, api_key) VALUES ($1, $2, $3) RETURNING *',
    [username, provider, apiKey]
  );
  return result.rows[0];
}

export async function getUser(username) {
  const result = await pool.query('SELECT * FROM users WHERE username = $1', [username]);
  return result.rows[0] || null;
}

export async function getUserById(id) {
  const result = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
  return result.rows[0] || null;
}

export async function updateAvatar(userId, avatarUrl) {
  await pool.query(
    'UPDATE users SET avatar_url = $1, updated_at = NOW() WHERE id = $2',
    [avatarUrl, userId]
  );
}

export async function getConversation(userId, skillId) {
  const conv = await pool.query(
    'SELECT * FROM conversations WHERE user_id = $1 AND skill_id = $2',
    [userId, skillId]
  );
  if (conv.rows.length === 0) return null;

  const messages = await pool.query(
    'SELECT id, role, text, created_at FROM messages WHERE conversation_id = $1 ORDER BY created_at ASC',
    [conv.rows[0].id]
  );
  return { ...conv.rows[0], messages: messages.rows };
}

export async function getAllConversations(userId) {
  const convs = await pool.query(
    'SELECT * FROM conversations WHERE user_id = $1 ORDER BY updated_at DESC',
    [userId]
  );

  const result = [];
  for (const conv of convs.rows) {
    const messages = await pool.query(
      'SELECT id, role, text, created_at FROM messages WHERE conversation_id = $1 ORDER BY created_at ASC',
      [conv.id]
    );
    result.push({ ...conv, messages: messages.rows });
  }
  return result;
}

export async function saveMessage(userId, skillId, role, text) {
  let conv = await pool.query(
    'SELECT id FROM conversations WHERE user_id = $1 AND skill_id = $2',
    [userId, skillId]
  );

  let convId;
  if (conv.rows.length === 0) {
    const newConv = await pool.query(
      'INSERT INTO conversations (user_id, skill_id) VALUES ($1, $2) RETURNING id',
      [userId, skillId]
    );
    convId = newConv.rows[0].id;
  } else {
    convId = conv.rows[0].id;
    await pool.query(
      'UPDATE conversations SET updated_at = NOW() WHERE id = $1',
      [convId]
    );
  }

  const msg = await pool.query(
    'INSERT INTO messages (conversation_id, role, text) VALUES ($1, $2, $3) RETURNING *',
    [convId, role, text]
  );
  return msg.rows[0];
}

export async function clearConversation(userId, skillId) {
  const conv = await pool.query(
    'SELECT id FROM conversations WHERE user_id = $1 AND skill_id = $2',
    [userId, skillId]
  );
  if (conv.rows.length > 0) {
    await pool.query('DELETE FROM messages WHERE conversation_id = $1', [conv.rows[0].id]);
    await pool.query('DELETE FROM conversations WHERE id = $1', [conv.rows[0].id]);
  }
}

export default pool;
