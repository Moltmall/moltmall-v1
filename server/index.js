import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { initDB, findOrCreateUser, getUser, getUserById, updateAvatar, getConversation, getAllConversations, saveMessage, clearConversation } from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(express.json({ limit: '10mb' }));

const isProduction = process.env.NODE_ENV === 'production';

if (isProduction) {
  app.use(express.static(path.join(__dirname, '..', 'dist')));
}

const rateLimitMap = new Map();
const RATE_LIMIT_WINDOW = 60000;
const RATE_LIMIT_MAX = 30;

function rateLimit(req, res, next) {
  const ip = req.ip || req.connection.remoteAddress;
  const now = Date.now();
  const entry = rateLimitMap.get(ip);

  if (!entry || now - entry.start > RATE_LIMIT_WINDOW) {
    rateLimitMap.set(ip, { start: now, count: 1 });
    return next();
  }

  entry.count++;
  if (entry.count > RATE_LIMIT_MAX) {
    return res.status(429).json({ error: 'Too many requests. Please wait a moment.' });
  }
  return next();
}

const FETCH_TIMEOUT = 15000;

async function fetchWithTimeout(url, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    return res;
  } finally {
    clearTimeout(timeout);
  }
}

async function validateAnthropicKey(apiKey) {
  const res = await fetchWithTimeout('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model: 'claude-3-haiku-20240307',
      max_tokens: 1,
      messages: [{ role: 'user', content: 'hi' }],
    }),
  });
  if (res.ok) return { valid: true };
  if (res.status === 401) return { valid: false, error: 'Invalid API key' };
  if (res.status === 403) return { valid: false, error: 'API key does not have permission' };
  if (res.status === 429) return { valid: false, error: 'Rate limited by provider. Try again shortly.' };
  return { valid: false, error: 'Could not verify key. Please try again.' };
}

async function validateOpenAIKey(apiKey) {
  const res = await fetchWithTimeout('https://api.openai.com/v1/models', {
    headers: { 'Authorization': `Bearer ${apiKey}` },
  });
  if (res.ok) return { valid: true };
  if (res.status === 401) return { valid: false, error: 'Invalid API key' };
  if (res.status === 403) return { valid: false, error: 'API key does not have permission' };
  if (res.status === 429) return { valid: false, error: 'Rate limited by provider. Try again shortly.' };
  return { valid: false, error: 'Could not verify key. Please try again.' };
}

async function validateGeminiKey(apiKey) {
  const res = await fetchWithTimeout(
    `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`
  );
  if (res.ok) return { valid: true };
  if (res.status === 400 || res.status === 403) return { valid: false, error: 'Invalid API key' };
  if (res.status === 429) return { valid: false, error: 'Rate limited by provider. Try again shortly.' };
  return { valid: false, error: 'Could not verify key. Please try again.' };
}

app.post('/api/validate-key', rateLimit, async (req, res) => {
  const { provider, apiKey, username } = req.body;

  if (!provider || !apiKey) {
    return res.status(400).json({ valid: false, error: 'Provider and API key are required' });
  }

  try {
    let result;
    switch (provider) {
      case 'anthropic':
        result = await validateAnthropicKey(apiKey);
        break;
      case 'openai':
        result = await validateOpenAIKey(apiKey);
        break;
      case 'gemini':
        result = await validateGeminiKey(apiKey);
        break;
      default:
        return res.status(400).json({ valid: false, error: 'Unsupported provider' });
    }

    if (result.valid && username) {
      const user = await findOrCreateUser(username, provider, apiKey);
      return res.json({
        valid: true,
        user: {
          id: user.id,
          username: user.username,
          provider: user.provider,
          avatarUrl: user.avatar_url || '',
        }
      });
    }

    return res.json(result);
  } catch (error) {
    if (error.name === 'AbortError') {
      return res.status(504).json({ valid: false, error: 'Provider timeout. Please try again.' });
    }
    console.error('Validation error:', error);
    return res.status(500).json({ valid: false, error: 'Failed to validate key. Please try again.' });
  }
});

async function chatWithAnthropic(apiKey, messages, systemInstruction) {
  const formattedMessages = messages.map(m => ({
    role: m.role === 'model' ? 'assistant' : 'user',
    content: m.text,
  }));

  const res = await fetchWithTimeout('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model: 'claude-3-haiku-20240307',
      max_tokens: 1024,
      system: systemInstruction,
      messages: formattedMessages,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Anthropic API error ${res.status}: ${errText}`);
  }

  const data = await res.json();
  return data.content?.[0]?.text || 'No response generated.';
}

async function chatWithOpenAI(apiKey, messages, systemInstruction) {
  const formattedMessages = [
    { role: 'system', content: systemInstruction },
    ...messages.map(m => ({
      role: m.role === 'model' ? 'assistant' : 'user',
      content: m.text,
    })),
  ];

  const res = await fetchWithTimeout('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: formattedMessages,
      max_tokens: 1024,
      temperature: 0.9,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`OpenAI API error ${res.status}: ${errText}`);
  }

  const data = await res.json();
  return data.choices?.[0]?.message?.content || 'No response generated.';
}

async function chatWithGemini(apiKey, messages, systemInstruction) {
  const contents = messages.map(m => ({
    role: m.role === 'model' ? 'model' : 'user',
    parts: [{ text: m.text }],
  }));

  const res = await fetchWithTimeout(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemInstruction }] },
        contents,
        generationConfig: { temperature: 0.9, maxOutputTokens: 1024 },
      }),
    }
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Gemini API error ${res.status}: ${errText}`);
  }

  const data = await res.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text || 'No response generated.';
}

app.post('/api/chat', rateLimit, async (req, res) => {
  const { userId, skillId, message, systemInstruction } = req.body;

  if (!userId || !skillId || !message) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  try {
    const user = await getUserById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    await saveMessage(userId, skillId, 'user', message);

    const conv = await getConversation(userId, skillId);
    const history = conv ? conv.messages.map(m => ({ role: m.role, text: m.text })) : [{ role: 'user', text: message }];

    let responseText;
    const instruction = systemInstruction || 'You are a helpful AI assistant.';

    switch (user.provider) {
      case 'anthropic':
        responseText = await chatWithAnthropic(user.api_key, history, instruction);
        break;
      case 'openai':
        responseText = await chatWithOpenAI(user.api_key, history, instruction);
        break;
      case 'gemini':
        responseText = await chatWithGemini(user.api_key, history, instruction);
        break;
      default:
        return res.status(400).json({ error: 'Unsupported provider' });
    }

    await saveMessage(userId, skillId, 'model', responseText);

    return res.json({ text: responseText });
  } catch (error) {
    console.error('Chat error:', error);
    if (error.name === 'AbortError') {
      return res.status(504).json({ error: 'AI provider timeout. Please try again.' });
    }
    return res.status(500).json({ error: 'Failed to get response. Please try again.' });
  }
});

app.get('/api/user/:username', async (req, res) => {
  try {
    const user = await getUser(req.params.username);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    return res.json({
      id: user.id,
      username: user.username,
      provider: user.provider,
      avatarUrl: user.avatar_url || '',
    });
  } catch (error) {
    console.error('Get user error:', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/user/:userId/avatar', rateLimit, async (req, res) => {
  const { avatarUrl } = req.body;
  const userId = parseInt(req.params.userId);

  if (!avatarUrl) {
    return res.status(400).json({ error: 'Avatar URL or data is required' });
  }

  try {
    await updateAvatar(userId, avatarUrl);
    return res.json({ success: true });
  } catch (error) {
    console.error('Avatar update error:', error);
    return res.status(500).json({ error: 'Failed to update avatar' });
  }
});

app.get('/api/user/:userId/conversations', async (req, res) => {
  const userId = parseInt(req.params.userId);
  try {
    const conversations = await getAllConversations(userId);
    return res.json(conversations);
  } catch (error) {
    console.error('Get conversations error:', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/user/:userId/conversations/:skillId', async (req, res) => {
  const userId = parseInt(req.params.userId);
  const { skillId } = req.params;
  try {
    const conversation = await getConversation(userId, skillId);
    return res.json(conversation || { messages: [] });
  } catch (error) {
    console.error('Get conversation error:', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

app.delete('/api/user/:userId/conversations/:skillId', async (req, res) => {
  const userId = parseInt(req.params.userId);
  const { skillId } = req.params;
  try {
    await clearConversation(userId, skillId);
    return res.json({ success: true });
  } catch (error) {
    console.error('Clear conversation error:', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

if (isProduction) {
  app.get('{*path}', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'dist', 'index.html'));
  });
}

await initDB();

const PORT = isProduction ? 5000 : 3001;
const HOST = isProduction ? '0.0.0.0' : '127.0.0.1';
app.listen(PORT, HOST, () => {
  console.log(`Server running on http://${HOST}:${PORT}`);
});
