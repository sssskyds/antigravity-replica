/**
 * Antigravity AI Assistant - Backend Server
 * 
 * Express server that serves the frontend and proxies requests
 * to various AI providers (OpenAI, Anthropic, Google Gemini, Ollama).
 * 
 * Supports streaming (SSE) and non-streaming responses with
 * unified response normalization across all providers.
 */

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const http = require('http');
const https = require('https');
const path = require('path');
const { URL } = require('url');

const app = express();
const PORT = parseInt(process.env.PORT, 10) || 3000;
const VERSION = '1.0.0';

// ─── Middleware ────────────────────────────────────────────────────────────────

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Request logging
app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  const method = req.method.padEnd(6);
  console.log(`[${timestamp}]  ${method} ${req.path}`);
  next();
});

// Static file serving with proper MIME types
const mimeTypes = {
  '.html': 'text/html',
  '.css':  'text/css',
  '.js':   'application/javascript',
  '.mjs':  'application/javascript',
  '.json': 'application/json',
  '.png':  'image/png',
  '.jpg':  'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif':  'image/gif',
  '.svg':  'image/svg+xml',
  '.ico':  'image/x-icon',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2':'font/woff2',
  '.ttf':  'font/ttf',
  '.otf':  'font/otf',
  '.eot':  'application/vnd.ms-fontobject',
  '.mp3':  'audio/mpeg',
  '.wav':  'audio/wav',
  '.mp4':  'video/mp4',
  '.webm': 'video/webm',
  '.pdf':  'application/pdf',
  '.txt':  'text/plain',
  '.md':   'text/markdown',
  '.xml':  'application/xml',
  '.map':  'application/json',
};

app.use(express.static(path.join(__dirname, 'public'), {
  setHeaders: (res, filePath) => {
    const ext = path.extname(filePath).toLowerCase();
    if (mimeTypes[ext]) {
      res.setHeader('Content-Type', mimeTypes[ext]);
    }
  },
}));

// ─── Helper: Make an outbound HTTPS/HTTP request ──────────────────────────────

function proxyRequest(url, options, body) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url);
    const transport = parsed.protocol === 'https:' ? https : http;

    const reqOptions = {
      hostname: parsed.hostname,
      port: parsed.port || (parsed.protocol === 'https:' ? 443 : 80),
      path: parsed.pathname + parsed.search,
      method: options.method || 'POST',
      headers: options.headers || {},
    };

    const proxyReq = transport.request(reqOptions, (proxyRes) => {
      resolve(proxyRes);
    });

    proxyReq.on('error', (err) => reject(err));
    proxyReq.setTimeout(120_000, () => {
      proxyReq.destroy(new Error('Upstream request timed out after 120 seconds'));
    });

    if (body) {
      proxyReq.write(typeof body === 'string' ? body : JSON.stringify(body));
    }

    proxyReq.end();
  });
}

function collectBody(stream) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    stream.on('data', (c) => chunks.push(c));
    stream.on('end', () => resolve(Buffer.concat(chunks).toString('utf-8')));
    stream.on('error', reject);
  });
}

// ─── Provider: OpenAI ─────────────────────────────────────────────────────────

async function handleOpenAI(body, res) {
  const { model, messages, apiKey, temperature, maxTokens, stream, systemPrompt } = body;
  const key = apiKey || process.env.OPENAI_API_KEY;

  if (!key) {
    return res.status(400).json({ error: 'OpenAI API key is required. Set OPENAI_API_KEY in .env or pass apiKey.' });
  }

  const allMessages = [];
  if (systemPrompt) {
    allMessages.push({ role: 'system', content: systemPrompt });
  }
  allMessages.push(...(messages || []));

  const payload = {
    model: model || 'gpt-4o-mini',
    messages: allMessages,
    temperature: temperature ?? 0.7,
    ...(maxTokens && { max_tokens: maxTokens }),
    stream: !!stream,
  };

  try {
    const upstream = await proxyRequest('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${key}`,
      },
    }, payload);

    if (stream) {
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      upstream.pipe(res);
      upstream.on('error', () => res.end());
    } else {
      const raw = await collectBody(upstream);
      if (upstream.statusCode !== 200) {
        return res.status(upstream.statusCode).json({ error: `OpenAI error: ${raw}` });
      }
      const data = JSON.parse(raw);
      res.json({
        content: data.choices?.[0]?.message?.content || '',
        model: data.model,
        usage: data.usage || null,
      });
    }
  } catch (err) {
    res.status(502).json({ error: `OpenAI request failed: ${err.message}` });
  }
}

// ─── Provider: Anthropic ──────────────────────────────────────────────────────

async function handleAnthropic(body, res) {
  const { model, messages, apiKey, temperature, maxTokens, stream, systemPrompt } = body;
  const key = apiKey || process.env.ANTHROPIC_API_KEY;

  if (!key) {
    return res.status(400).json({ error: 'Anthropic API key is required. Set ANTHROPIC_API_KEY in .env or pass apiKey.' });
  }

  // Anthropic uses a top-level "system" field, not a system message in the array
  const cleanMessages = (messages || []).filter((m) => m.role !== 'system');

  const payload = {
    model: model || 'claude-sonnet-4-20250514',
    messages: cleanMessages,
    max_tokens: maxTokens || 4096,
    temperature: temperature ?? 0.7,
    stream: !!stream,
    ...(systemPrompt && { system: systemPrompt }),
  };

  try {
    const upstream = await proxyRequest('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': key,
        'anthropic-version': '2023-06-01',
      },
    }, payload);

    if (stream) {
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      upstream.pipe(res);
      upstream.on('error', () => res.end());
    } else {
      const raw = await collectBody(upstream);
      if (upstream.statusCode !== 200) {
        return res.status(upstream.statusCode).json({ error: `Anthropic error: ${raw}` });
      }
      const data = JSON.parse(raw);
      const content = (data.content || [])
        .filter((block) => block.type === 'text')
        .map((block) => block.text)
        .join('');
      res.json({
        content,
        model: data.model,
        usage: data.usage || null,
      });
    }
  } catch (err) {
    res.status(502).json({ error: `Anthropic request failed: ${err.message}` });
  }
}

// ─── Provider: Google Gemini ──────────────────────────────────────────────────

async function handleGemini(body, res) {
  const { model, messages, apiKey, temperature, maxTokens, stream, systemPrompt } = body;
  const key = apiKey || process.env.GEMINI_API_KEY;

  if (!key) {
    return res.status(400).json({ error: 'Gemini API key is required. Set GEMINI_API_KEY in .env or pass apiKey.' });
  }

  const modelName = model || 'gemini-2.0-flash';

  // Map OpenAI-style messages to Gemini format
  const contents = (messages || [])
    .filter((m) => m.role !== 'system')
    .map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

  const payload = {
    contents,
    generationConfig: {
      temperature: temperature ?? 0.7,
      ...(maxTokens && { maxOutputTokens: maxTokens }),
    },
    ...(systemPrompt && {
      systemInstruction: { parts: [{ text: systemPrompt }] },
    }),
  };

  const action = stream ? 'streamGenerateContent' : 'generateContent';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:${action}?key=${key}`;

  try {
    const upstream = await proxyRequest(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    }, payload);

    if (stream) {
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');

      // Gemini streams JSON arrays; convert each chunk to SSE for the frontend
      let buffer = '';
      upstream.on('data', (chunk) => {
        buffer += chunk.toString();
        // Try to extract complete JSON objects
        try {
          const parsed = JSON.parse(buffer);
          // If it's an array (Gemini returns an array of candidates)
          const items = Array.isArray(parsed) ? parsed : [parsed];
          for (const item of items) {
            const text = item?.candidates?.[0]?.content?.parts?.[0]?.text || '';
            if (text) {
              const ssePayload = JSON.stringify({
                choices: [{ delta: { content: text } }],
              });
              res.write(`data: ${ssePayload}\n\n`);
            }
          }
          buffer = '';
        } catch {
          // Incomplete JSON, wait for more data
        }
      });
      upstream.on('end', () => {
        res.write('data: [DONE]\n\n');
        res.end();
      });
      upstream.on('error', () => res.end());
    } else {
      const raw = await collectBody(upstream);
      if (upstream.statusCode !== 200) {
        return res.status(upstream.statusCode).json({ error: `Gemini error: ${raw}` });
      }
      const data = JSON.parse(raw);
      const content = data.candidates?.[0]?.content?.parts
        ?.map((p) => p.text)
        .join('') || '';
      res.json({
        content,
        model: modelName,
        usage: data.usageMetadata ? {
          prompt_tokens: data.usageMetadata.promptTokenCount,
          completion_tokens: data.usageMetadata.candidatesTokenCount,
          total_tokens: data.usageMetadata.totalTokenCount,
        } : null,
      });
    }
  } catch (err) {
    res.status(502).json({ error: `Gemini request failed: ${err.message}` });
  }
}

// ─── Provider: Ollama ─────────────────────────────────────────────────────────

async function handleOllama(body, res) {
  const { model, messages, temperature, stream, systemPrompt } = body;
  const ollamaUrl = process.env.OLLAMA_URL || 'http://localhost:11434';

  const allMessages = [];
  if (systemPrompt) {
    allMessages.push({ role: 'system', content: systemPrompt });
  }
  allMessages.push(...(messages || []));

  const payload = {
    model: model || 'llama3',
    messages: allMessages,
    stream: !!stream,
    options: {
      temperature: temperature ?? 0.7,
    },
  };

  try {
    const upstream = await proxyRequest(`${ollamaUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    }, payload);

    if (stream) {
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');

      // Ollama streams newline-delimited JSON; convert to SSE
      let buffer = '';
      upstream.on('data', (chunk) => {
        buffer += chunk.toString();
        const lines = buffer.split('\n');
        buffer = lines.pop() || ''; // keep the incomplete last line
        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const obj = JSON.parse(line);
            const text = obj?.message?.content || '';
            if (text) {
              const ssePayload = JSON.stringify({
                choices: [{ delta: { content: text } }],
              });
              res.write(`data: ${ssePayload}\n\n`);
            }
            if (obj.done) {
              res.write('data: [DONE]\n\n');
            }
          } catch {
            // skip malformed lines
          }
        }
      });
      upstream.on('end', () => res.end());
      upstream.on('error', () => res.end());
    } else {
      const raw = await collectBody(upstream);
      if (upstream.statusCode !== 200) {
        return res.status(upstream.statusCode).json({ error: `Ollama error: ${raw}` });
      }
      const data = JSON.parse(raw);
      res.json({
        content: data.message?.content || '',
        model: data.model,
        usage: data.eval_count ? {
          prompt_tokens: data.prompt_eval_count || 0,
          completion_tokens: data.eval_count || 0,
          total_tokens: (data.prompt_eval_count || 0) + (data.eval_count || 0),
        } : null,
      });
    }
  } catch (err) {
    res.status(502).json({ error: `Ollama request failed: ${err.message}. Is Ollama running?` });
  }
}

// ─── Routes ───────────────────────────────────────────────────────────────────

/**
 * POST /api/chat
 * Unified chat endpoint that proxies to the selected AI provider.
 */
app.post('/api/chat', async (req, res) => {
  const { provider } = req.body;

  if (!provider) {
    return res.status(400).json({ error: 'Missing "provider" field. Use one of: openai, anthropic, gemini, ollama.' });
  }

  try {
    switch (provider.toLowerCase()) {
      case 'openai':
        return await handleOpenAI(req.body, res);
      case 'anthropic':
        return await handleAnthropic(req.body, res);
      case 'gemini':
      case 'google':
        return await handleGemini(req.body, res);
      case 'ollama':
        return await handleOllama(req.body, res);
      default:
        return res.status(400).json({
          error: `Unknown provider "${provider}". Supported: openai, anthropic, gemini, ollama.`,
        });
    }
  } catch (err) {
    console.error(`[CHAT ERROR] ${err.message}`);
    if (!res.headersSent) {
      res.status(500).json({ error: `Internal server error: ${err.message}` });
    }
  }
});

/**
 * GET /api/models
 * Returns available models for the specified provider.
 */
app.get('/api/models', async (req, res) => {
  const provider = (req.query.provider || '').toLowerCase();

  const hardcodedModels = {
    openai: [
      { id: 'gpt-4o',            name: 'GPT-4o' },
      { id: 'gpt-4o-mini',       name: 'GPT-4o Mini' },
      { id: 'gpt-4-turbo',       name: 'GPT-4 Turbo' },
      { id: 'gpt-4',             name: 'GPT-4' },
      { id: 'gpt-3.5-turbo',     name: 'GPT-3.5 Turbo' },
      { id: 'o1-preview',        name: 'o1 Preview' },
      { id: 'o1-mini',           name: 'o1 Mini' },
    ],
    anthropic: [
      { id: 'claude-sonnet-4-20250514',     name: 'Claude Sonnet 4' },
      { id: 'claude-3-5-sonnet-20241022',   name: 'Claude 3.5 Sonnet' },
      { id: 'claude-3-5-haiku-20241022',    name: 'Claude 3.5 Haiku' },
      { id: 'claude-3-opus-20240229',       name: 'Claude 3 Opus' },
    ],
    gemini: [
      { id: 'gemini-2.5-pro',     name: 'Gemini 2.5 Pro' },
      { id: 'gemini-2.5-flash',   name: 'Gemini 2.5 Flash' },
      { id: 'gemini-2.0-flash',   name: 'Gemini 2.0 Flash' },
      { id: 'gemini-1.5-pro',     name: 'Gemini 1.5 Pro' },
      { id: 'gemini-1.5-flash',   name: 'Gemini 1.5 Flash' },
    ],
  };

  if (provider === 'ollama') {
    const ollamaUrl = process.env.OLLAMA_URL || 'http://localhost:11434';
    try {
      const upstream = await proxyRequest(`${ollamaUrl}/api/tags`, {
        method: 'GET',
        headers: {},
      }, null);
      const raw = await collectBody(upstream);
      if (upstream.statusCode !== 200) {
        return res.status(502).json({ error: `Ollama error: ${raw}` });
      }
      const data = JSON.parse(raw);
      const models = (data.models || []).map((m) => ({
        id: m.name,
        name: m.name,
        size: m.size,
        modified: m.modified_at,
      }));
      return res.json({ provider: 'ollama', models });
    } catch (err) {
      return res.status(502).json({
        error: `Could not reach Ollama at ${ollamaUrl}. Is it running?`,
        models: [],
      });
    }
  }

  if (hardcodedModels[provider]) {
    return res.json({ provider, models: hardcodedModels[provider] });
  }

  // No specific provider — return all
  return res.json({
    providers: Object.keys(hardcodedModels).concat('ollama'),
    models: hardcodedModels,
  });
});

/**
 * GET /api/health
 * Health check endpoint.
 */
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    version: VERSION,
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

// ─── Fallback: serve index.html for SPA routes ───────────────────────────────

app.get('*', (_req, res) => {
  const indexPath = path.join(__dirname, 'public', 'index.html');
  res.sendFile(indexPath, (err) => {
    if (err) {
      res.status(404).json({ error: 'Frontend not found. Make sure public/index.html exists.' });
    }
  });
});

// ─── Global error handler ─────────────────────────────────────────────────────

app.use((err, _req, res, _next) => {
  console.error(`[SERVER ERROR] ${err.stack || err.message}`);
  if (!res.headersSent) {
    res.status(500).json({ error: 'Internal server error.' });
  }
});

// ─── Start ────────────────────────────────────────────────────────────────────

app.listen(PORT, () => {
  console.log('');
  console.log('╔══════════════════════════════════════════╗');
  console.log('║   🚀 Antigravity AI Assistant v' + VERSION + '    ║');
  console.log(`║   Running on http://localhost:${PORT}       ║`);
  console.log('╚══════════════════════════════════════════╝');
  console.log('');
  console.log(`  Static files : ./public`);
  console.log(`  API proxy    : /api/chat`);
  console.log(`  Models       : /api/models`);
  console.log(`  Health       : /api/health`);
  console.log('');
});
