/**
 * ═══════════════════════════════════════════════════════════════
 * ANTIGRAVITY — AI Coding Assistant
 * A premium, feature-rich AI chat application
 * ═══════════════════════════════════════════════════════════════
 */

// ─────────────────────────────────────────────
// Utility Helpers
// ─────────────────────────────────────────────

/** Generate a short unique ID */
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/** Escape HTML to prevent XSS */
const escapeHtml = (str) => {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
};

/** Format a timestamp to a readable string */
const formatTime = (ts) => {
  const d = new Date(ts);
  const now = new Date();
  const diffDays = Math.floor((now - d) / 86400000);
  const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  if (diffDays === 0) return `Today ${time}`;
  if (diffDays === 1) return `Yesterday ${time}`;
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ` ${time}`;
};

/** Format file size in human-readable form */
const formatFileSize = (bytes) => {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
};

/** Debounce function calls */
const debounce = (fn, ms) => {
  let timer;
  return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), ms); };
};

/** Deep clone an object */
const clone = (obj) => JSON.parse(JSON.stringify(obj));


// ─────────────────────────────────────────────
// Toast Notification System
// ─────────────────────────────────────────────

class ToastManager {
  constructor(containerId = 'toastContainer') {
    this.container = document.getElementById(containerId);
  }

  /**
   * Show a toast notification
   * @param {'success'|'error'|'info'|'warning'} type
   * @param {string} title
   * @param {string} [message]
   * @param {number} [duration=3000]
   */
  show(type, title, message = '', duration = 3000) {
    const icons = {
      success: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
      error: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
      info: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
      warning: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>'
    };

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `
      <div class="toast-icon ${type}">${icons[type]}</div>
      <div class="toast-content">
        <div class="toast-title">${escapeHtml(title)}</div>
        ${message ? `<div class="toast-message">${escapeHtml(message)}</div>` : ''}
      </div>
      <button class="icon-btn toast-close" onclick="this.closest('.toast').remove()">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
      </button>
    `;

    this.container.appendChild(toast);

    // Auto-remove after duration
    setTimeout(() => {
      toast.classList.add('removing');
      setTimeout(() => toast.remove(), 300);
    }, duration);
  }
}


// ─────────────────────────────────────────────
// Settings Manager
// ─────────────────────────────────────────────

class SettingsManager {
  constructor() {
    this.defaults = {
      openaiKey: '',
      anthropicKey: '',
      googleKey: '',
      ollamaUrl: 'http://localhost:11434',
      selectedModel: 'claude-sonnet-4-20250514',
      temperature: 0.7,
      maxTokens: 4096,
      systemPrompt: 'You are Antigravity, a highly skilled AI coding assistant. You provide clear, accurate, and well-formatted responses. You use markdown formatting with code blocks, and you explain your reasoning step by step.',
      darkMode: true,
      fontSize: 14,
      streamResponses: true,
    };
    this.settings = { ...this.defaults };
    this.load();
  }

  /** Load settings from localStorage */
  load() {
    try {
      const saved = localStorage.getItem('antigravity_settings');
      if (saved) {
        this.settings = { ...this.defaults, ...JSON.parse(saved) };
      }
    } catch (e) {
      console.warn('Failed to load settings:', e);
    }
  }

  /** Save settings to localStorage */
  save() {
    try {
      localStorage.setItem('antigravity_settings', JSON.stringify(this.settings));
    } catch (e) {
      console.warn('Failed to save settings:', e);
    }
  }

  /** Get a setting value */
  get(key) {
    return this.settings[key];
  }

  /** Set a setting value and save */
  set(key, value) {
    this.settings[key] = value;
    this.save();
  }

  /** Export settings as JSON */
  exportJSON() {
    const data = { ...this.settings };
    // Mask API keys for safety indication
    return JSON.stringify(data, null, 2);
  }

  /** Import settings from JSON */
  importJSON(json) {
    try {
      const data = JSON.parse(json);
      this.settings = { ...this.defaults, ...data };
      this.save();
      return true;
    } catch (e) {
      return false;
    }
  }

  /** Reset to defaults */
  reset() {
    this.settings = { ...this.defaults };
    this.save();
  }
}


// ─────────────────────────────────────────────
// Conversation Manager
// ─────────────────────────────────────────────

class ConversationManager {
  constructor() {
    this.conversations = [];
    this.activeId = null;
    this.load();
  }

  /** Load conversations from localStorage */
  load() {
    try {
      const saved = localStorage.getItem('antigravity_conversations');
      if (saved) {
        this.conversations = JSON.parse(saved);
      }
    } catch (e) {
      console.warn('Failed to load conversations:', e);
      this.conversations = [];
    }
  }

  /** Save conversations to localStorage */
  save() {
    try {
      localStorage.setItem('antigravity_conversations', JSON.stringify(this.conversations));
    } catch (e) {
      console.warn('Failed to save conversations:', e);
    }
  }

  /** Create a new conversation */
  create(title = 'New Chat') {
    const conv = {
      id: uid(),
      title,
      messages: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    this.conversations.unshift(conv);
    this.activeId = conv.id;
    this.save();
    return conv;
  }

  /** Get the active conversation */
  getActive() {
    return this.conversations.find(c => c.id === this.activeId) || null;
  }

  /** Set active conversation by ID */
  setActive(id) {
    this.activeId = id;
  }

  /** Rename a conversation */
  rename(id, title) {
    const conv = this.conversations.find(c => c.id === id);
    if (conv) {
      conv.title = title;
      conv.updatedAt = Date.now();
      this.save();
    }
  }

  /** Delete a conversation */
  delete(id) {
    this.conversations = this.conversations.filter(c => c.id !== id);
    if (this.activeId === id) {
      this.activeId = this.conversations[0]?.id || null;
    }
    this.save();
  }

  /** Add a message to the active conversation */
  addMessage(role, content) {
    const conv = this.getActive();
    if (!conv) return null;
    const msg = { id: uid(), role, content, timestamp: Date.now() };
    conv.messages.push(msg);
    conv.updatedAt = Date.now();
    // Auto-title from first user message
    if (role === 'user' && conv.messages.filter(m => m.role === 'user').length === 1) {
      conv.title = content.slice(0, 60) + (content.length > 60 ? '...' : '');
    }
    this.save();
    return msg;
  }

  /** Update a message's content */
  updateMessage(msgId, content) {
    const conv = this.getActive();
    if (!conv) return;
    const msg = conv.messages.find(m => m.id === msgId);
    if (msg) {
      msg.content = content;
      conv.updatedAt = Date.now();
      this.save();
    }
  }

  /** Delete a message */
  deleteMessage(msgId) {
    const conv = this.getActive();
    if (!conv) return;
    conv.messages = conv.messages.filter(m => m.id !== msgId);
    conv.updatedAt = Date.now();
    this.save();
  }

  /** Search conversations by title or message content */
  search(query) {
    if (!query) return this.conversations;
    const q = query.toLowerCase();
    return this.conversations.filter(c =>
      c.title.toLowerCase().includes(q) ||
      c.messages.some(m => m.content.toLowerCase().includes(q))
    );
  }

  /** Export a single conversation as Markdown */
  exportAsMarkdown(id) {
    const conv = this.conversations.find(c => c.id === id);
    if (!conv) return '';
    let md = `# ${conv.title}\n\n`;
    md += `*Created: ${new Date(conv.createdAt).toLocaleString()}*\n\n---\n\n`;
    for (const msg of conv.messages) {
      const label = msg.role === 'user' ? '**You**' : '**Antigravity**';
      md += `### ${label}\n${msg.content}\n\n---\n\n`;
    }
    return md;
  }

  /** Export all conversations as JSON */
  exportAllAsJSON() {
    return JSON.stringify(this.conversations, null, 2);
  }
}


// ─────────────────────────────────────────────
// AI Provider Integration
// ─────────────────────────────────────────────

class AIProvider {
  constructor(settings) {
    this.settings = settings;
  }

  /**
   * Determine which provider to use based on the selected model
   * @returns {'openai'|'anthropic'|'google'|'ollama'|'built-in'}
   */
  getProvider(model) {
    if (model === 'built-in') return 'built-in';
    if (model.startsWith('gpt-')) return 'openai';
    if (model.startsWith('claude-')) return 'anthropic';
    if (model.startsWith('gemini-')) return 'google';
    if (model.startsWith('ollama/')) return 'ollama';
    return 'built-in';
  }

  /** Check if the required API key is set for the chosen provider */
  hasApiKey(provider) {
    switch (provider) {
      case 'openai': return !!this.settings.get('openaiKey');
      case 'anthropic': return !!this.settings.get('anthropicKey');
      case 'google': return !!this.settings.get('googleKey');
      case 'ollama': return true; // No key needed
      case 'built-in': return true;
      default: return false;
    }
  }

  /**
   * Send a chat request and stream the response
   * @param {Array} messages - Array of {role, content} objects
   * @param {string} model - Model identifier
   * @param {function} onChunk - Callback for each chunk of streamed text
   * @param {function} onDone - Callback when streaming is complete
   * @param {function} onError - Callback on error
   * @returns {AbortController} Controller to abort the request
   */
  async sendMessage(messages, model, onChunk, onDone, onError) {
    const provider = this.getProvider(model);
    const controller = new AbortController();

    // If no API key is configured, fall back to built-in
    if (!this.hasApiKey(provider)) {
      await this.builtInResponse(messages, onChunk, onDone);
      return controller;
    }

    try {
      switch (provider) {
        case 'openai':
          await this.streamOpenAI(messages, model, controller, onChunk, onDone, onError);
          break;
        case 'anthropic':
          await this.streamAnthropic(messages, model, controller, onChunk, onDone, onError);
          break;
        case 'google':
          await this.streamGoogle(messages, model, controller, onChunk, onDone, onError);
          break;
        case 'ollama':
          await this.streamOllama(messages, model, controller, onChunk, onDone, onError);
          break;
        default:
          await this.builtInResponse(messages, onChunk, onDone);
      }
    } catch (err) {
      if (err.name !== 'AbortError') {
        console.error('AI Provider Error:', err);
        onError?.(err.message || 'An error occurred');
      }
    }

    return controller;
  }

  /** Stream response from OpenAI */
  async streamOpenAI(messages, model, controller, onChunk, onDone, onError) {
    const systemPrompt = this.settings.get('systemPrompt');
    const apiMessages = [
      { role: 'system', content: systemPrompt },
      ...messages.map(m => ({ role: m.role, content: m.content }))
    ];

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.settings.get('openaiKey')}`,
      },
      body: JSON.stringify({
        model,
        messages: apiMessages,
        temperature: this.settings.get('temperature'),
        max_tokens: this.settings.get('maxTokens'),
        stream: true,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error?.message || `OpenAI API error: ${response.status}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith('data:')) continue;
        const data = trimmed.slice(5).trim();
        if (data === '[DONE]') { onDone?.(); return; }
        try {
          const json = JSON.parse(data);
          const chunk = json.choices?.[0]?.delta?.content;
          if (chunk) onChunk(chunk);
        } catch (e) { /* skip malformed JSON */ }
      }
    }
    onDone?.();
  }

  /** Stream response from Anthropic */
  async streamAnthropic(messages, model, controller, onChunk, onDone, onError) {
    const systemPrompt = this.settings.get('systemPrompt');
    const apiMessages = messages.map(m => ({ role: m.role, content: m.content }));

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.settings.get('anthropicKey'),
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model,
        system: systemPrompt,
        messages: apiMessages,
        temperature: this.settings.get('temperature'),
        max_tokens: this.settings.get('maxTokens'),
        stream: true,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error?.message || `Anthropic API error: ${response.status}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) continue;
        const data = trimmed.slice(5).trim();
        try {
          const json = JSON.parse(data);
          if (json.type === 'content_block_delta' && json.delta?.text) {
            onChunk(json.delta.text);
          }
          if (json.type === 'message_stop') { onDone?.(); return; }
        } catch (e) { /* skip */ }
      }
    }
    onDone?.();
  }

  /** Stream response from Google Gemini */
  async streamGoogle(messages, model, controller, onChunk, onDone, onError) {
    const systemPrompt = this.settings.get('systemPrompt');
    const contents = messages.map(m => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }]
    }));

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?key=${this.settings.get('googleKey')}&alt=sse`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemPrompt }] },
          contents,
          generationConfig: {
            temperature: this.settings.get('temperature'),
            maxOutputTokens: this.settings.get('maxTokens'),
          }
        }),
        signal: controller.signal,
      }
    );

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error?.message || `Google API error: ${response.status}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) continue;
        const data = trimmed.slice(5).trim();
        try {
          const json = JSON.parse(data);
          const text = json.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) onChunk(text);
        } catch (e) { /* skip */ }
      }
    }
    onDone?.();
  }

  /** Stream response from Ollama (local) */
  async streamOllama(messages, model, controller, onChunk, onDone, onError) {
    const systemPrompt = this.settings.get('systemPrompt');
    const ollamaModel = model.replace('ollama/', '');
    const apiMessages = [
      { role: 'system', content: systemPrompt },
      ...messages.map(m => ({ role: m.role, content: m.content }))
    ];

    const baseUrl = this.settings.get('ollamaUrl') || 'http://localhost:11434';

    const response = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: ollamaModel,
        messages: apiMessages,
        stream: true,
        options: {
          temperature: this.settings.get('temperature'),
          num_predict: this.settings.get('maxTokens'),
        }
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Ollama error: ${response.status}. Is Ollama running?`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (!line.trim()) continue;
        try {
          const json = JSON.parse(line);
          if (json.message?.content) onChunk(json.message.content);
          if (json.done) { onDone?.(); return; }
        } catch (e) { /* skip */ }
      }
    }
    onDone?.();
  }

  // ─────────────────────────────────────────
  // Built-in Response System (no API needed)
  // ─────────────────────────────────────────

  async builtInResponse(messages, onChunk, onDone) {
    const lastMsg = messages[messages.length - 1]?.content?.toLowerCase() || '';
    const response = this.generateBuiltInResponse(lastMsg);

    // Simulate thinking delay
    await this.sleep(600 + Math.random() * 800);

    // Stream the response character by character
    const streamEnabled = true;
    if (streamEnabled) {
      for (let i = 0; i < response.length; i++) {
        onChunk(response[i]);
        // Variable delay for natural feel
        const delay = response[i] === '\n' ? 30 : (response[i] === ' ' ? 8 : 4 + Math.random() * 8);
        await this.sleep(delay);
      }
    } else {
      onChunk(response);
    }
    onDone?.();
  }

  /** Generate a context-aware built-in response */
  generateBuiltInResponse(input) {
    // Pattern matching for common topics
    const patterns = [
      {
        match: (q) => /\b(hello|hi|hey|greetings|howdy)\b/i.test(q),
        response: () => `Hey there! 👋 I'm Antigravity, your AI coding assistant. I'm here to help with:

- **Writing code** in any language
- **Debugging** issues and errors
- **Explaining** programming concepts
- **Architecture** and design patterns
- **Best practices** and code reviews

What would you like to work on today?`
      },
      {
        match: (q) => /\basync[\s/]*await\b/i.test(q),
        response: () => `## Async/Await in JavaScript

Async/await is syntactic sugar over Promises, making asynchronous code look and behave more like synchronous code.

### Basic Example

\`\`\`javascript
// An async function always returns a Promise
async function fetchUserData(userId) {
  try {
    // 'await' pauses execution until the Promise resolves
    const response = await fetch(\`/api/users/\${userId}\`);

    if (!response.ok) {
      throw new Error(\`HTTP error! status: \${response.status}\`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Failed to fetch user:', error);
    throw error;
  }
}

// Usage
const user = await fetchUserData(42);
console.log(user.name);
\`\`\`

### Parallel Execution with \`Promise.all\`

\`\`\`javascript
async function loadDashboard() {
  // Run all requests in parallel — much faster!
  const [users, posts, stats] = await Promise.all([
    fetch('/api/users').then(r => r.json()),
    fetch('/api/posts').then(r => r.json()),
    fetch('/api/stats').then(r => r.json()),
  ]);

  return { users, posts, stats };
}
\`\`\`

### Key Points

1. **\`async\`** marks a function as asynchronous — it always returns a Promise
2. **\`await\`** can only be used inside \`async\` functions (or at the top-level of modules)
3. **Error handling** — use \`try/catch\` blocks, just like synchronous code
4. **Parallel execution** — use \`Promise.all()\` when requests don't depend on each other

> **Pro tip:** Avoid using \`await\` in loops when requests are independent. Use \`Promise.all()\` instead for significant performance gains.`
      },
      {
        match: (q) => /\b(rest\s*api|fastapi|flask|express)\b/i.test(q),
        response: () => `## Building a REST API with FastAPI

Here's a complete REST API with authentication, CRUD operations, and proper error handling:

\`\`\`python
from fastapi import FastAPI, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, EmailStr
from datetime import datetime, timedelta
import jwt
import uuid

app = FastAPI(title="Antigravity API", version="1.0.0")
security = HTTPBearer()

SECRET_KEY = "your-secret-key-change-in-production"
ALGORITHM = "HS256"

# ── Models ──────────────────────────────────
class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str

class UserResponse(BaseModel):
    id: str
    email: str
    name: str
    created_at: datetime

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"

# ── In-memory store (use a real DB in production) ──
users_db: dict[str, dict] = {}

# ── Auth helpers ────────────────────────────
def create_token(user_id: str) -> str:
    payload = {
        "sub": user_id,
        "exp": datetime.utcnow() + timedelta(hours=24)
    }
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)

def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security)
) -> dict:
    try:
        payload = jwt.decode(
            credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM]
        )
        user = users_db.get(payload["sub"])
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

# ── Routes ──────────────────────────────────
@app.post("/auth/register", response_model=UserResponse)
async def register(user: UserCreate):
    user_id = str(uuid.uuid4())
    users_db[user_id] = {
        "id": user_id,
        "email": user.email,
        "password": user.password,  # Hash this in production!
        "name": user.name,
        "created_at": datetime.utcnow()
    }
    return users_db[user_id]

@app.post("/auth/login", response_model=TokenResponse)
async def login(email: str, password: str):
    for user in users_db.values():
        if user["email"] == email and user["password"] == password:
            return {"access_token": create_token(user["id"])}
    raise HTTPException(status_code=401, detail="Invalid credentials")

@app.get("/users/me", response_model=UserResponse)
async def get_me(user: dict = Depends(get_current_user)):
    return user
\`\`\`

### Run it

\`\`\`bash
pip install fastapi uvicorn pyjwt python-multipart
uvicorn main:app --reload
\`\`\`

Then visit \`http://localhost:8000/docs\` for the interactive Swagger documentation! 🚀`
      },
      {
        match: (q) => /\b(fibonacci|debug|fix|bug|error|wrong)\b/i.test(q),
        response: () => `## 🔍 Debugging the Fibonacci Function

Let me analyze the issue:

\`\`\`javascript
// ❌ Buggy version — infinite recursion, no base case!
function fibonacci(n) {
  return fibonacci(n - 1) + fibonacci(n - 2);
}
\`\`\`

### The Problems

1. **No base case** — The recursion never stops, causing a stack overflow
2. **No input validation** — Negative numbers would also cause infinite recursion
3. **Exponential time complexity** — O(2ⁿ) even if it worked

### ✅ Fixed Version

\`\`\`javascript
// Fixed with base cases and input validation
function fibonacci(n) {
  if (n < 0) throw new Error('Input must be non-negative');
  if (n <= 1) return n;  // Base cases: fib(0) = 0, fib(1) = 1
  return fibonacci(n - 1) + fibonacci(n - 2);
}

console.log(fibonacci(10)); // 55
\`\`\`

### 🚀 Optimized with Memoization

\`\`\`javascript
function fibonacci(n, memo = {}) {
  if (n < 0) throw new Error('Input must be non-negative');
  if (n <= 1) return n;
  if (memo[n] !== undefined) return memo[n];

  memo[n] = fibonacci(n - 1, memo) + fibonacci(n - 2, memo);
  return memo[n];
}

console.log(fibonacci(50)); // 12586269025 — instant!
\`\`\`

### ⚡ Best: Iterative Approach — O(n) time, O(1) space

\`\`\`javascript
function fibonacci(n) {
  if (n < 0) throw new Error('Input must be non-negative');
  if (n <= 1) return n;

  let prev = 0, curr = 1;
  for (let i = 2; i <= n; i++) {
    [prev, curr] = [curr, prev + curr];
  }
  return curr;
}
\`\`\`

| Approach | Time | Space | fib(40) speed |
|----------|------|-------|---------------|
| Naive recursive | O(2ⁿ) | O(n) | ~1.5 seconds |
| Memoized | O(n) | O(n) | Instant |
| Iterative | O(n) | O(1) | Instant |`
      },
      {
        match: (q) => /\b(react|component|hook|useState|useEffect)\b/i.test(q),
        response: () => `## React Component Architecture Best Practices (2025)

### 1. Component Composition over Inheritance

\`\`\`tsx
// ✅ Good — small, focused components composed together
function UserProfile({ userId }: { userId: string }) {
  const user = useUser(userId);

  return (
    <Card>
      <UserAvatar user={user} />
      <UserInfo user={user} />
      <UserActions userId={userId} />
    </Card>
  );
}
\`\`\`

### 2. Custom Hooks for Logic Reuse

\`\`\`tsx
// Extract business logic into custom hooks
function useUser(userId: string) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    fetchUser(userId)
      .then(data => { if (!cancelled) setUser(data); })
      .catch(err => { if (!cancelled) setError(err); })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [userId]);

  return { user, loading, error };
}
\`\`\`

### 3. Server Components (Next.js / RSC)

\`\`\`tsx
// Server Component — runs on the server, zero JS shipped
async function BlogPost({ slug }: { slug: string }) {
  const post = await db.posts.findUnique({ where: { slug } });

  return (
    <article>
      <h1>{post.title}</h1>
      <MarkdownRenderer content={post.content} />
      {/* Client component only where interactivity is needed */}
      <CommentSection postId={post.id} />
    </article>
  );
}
\`\`\`

### Key Principles

- **Single Responsibility** — Each component does one thing
- **Colocation** — Keep related code together
- **Minimize client-side JS** — Use Server Components by default
- **Type everything** — TypeScript catches bugs before runtime
- **Avoid prop drilling** — Use Context or state management for deep trees`
      },
      {
        match: (q) => /\b(sort|algorithm|data\s*structure|binary|tree|graph|hash)\b/i.test(q),
        response: () => `## Common Data Structures & Algorithms

Here's a quick reference for the most important ones:

### Sorting Algorithms Comparison

| Algorithm | Best | Average | Worst | Space | Stable |
|-----------|------|---------|-------|-------|--------|
| Quick Sort | O(n log n) | O(n log n) | O(n²) | O(log n) | No |
| Merge Sort | O(n log n) | O(n log n) | O(n log n) | O(n) | Yes |
| Tim Sort | O(n) | O(n log n) | O(n log n) | O(n) | Yes |

### Binary Search Implementation

\`\`\`javascript
function binarySearch(arr, target) {
  let left = 0;
  let right = arr.length - 1;

  while (left <= right) {
    const mid = Math.floor((left + right) / 2);

    if (arr[mid] === target) return mid;
    if (arr[mid] < target) left = mid + 1;
    else right = mid - 1;
  }

  return -1; // Not found
}

// Usage
const sorted = [1, 3, 5, 7, 9, 11, 13];
console.log(binarySearch(sorted, 7)); // 3
\`\`\`

> **Time complexity:** O(log n) — halves the search space each iteration.`
      },
      {
        match: (q) => /\b(python|pip|virtualenv|django|pandas|numpy)\b/i.test(q),
        response: () => `## Python Quick Reference

Here are some common Python patterns and tips:

### Virtual Environment Setup

\`\`\`bash
# Create and activate a virtual environment
python -m venv .venv
source .venv/bin/activate  # Linux/Mac
# .venv\\Scripts\\activate  # Windows

pip install -r requirements.txt
\`\`\`

### Modern Python Features (3.10+)

\`\`\`python
# Pattern matching (3.10+)
match command:
    case "quit":
        sys.exit(0)
    case "hello" | "hi":
        print("Hello!")
    case str(s) if s.startswith("/"):
        handle_command(s)
    case _:
        print(f"Unknown: {command}")

# Type hints with generics (3.12+)
def first[T](items: list[T]) -> T | None:
    return items[0] if items else None
\`\`\`

### List Comprehension vs Generator

\`\`\`python
# List comprehension — creates full list in memory
squares = [x**2 for x in range(1_000_000)]

# Generator expression — lazy evaluation, memory efficient
squares_gen = (x**2 for x in range(1_000_000))
\`\`\`

Need help with something specific in Python?`
      },
      {
        match: (q) => /\b(css|style|flexbox|grid|animation|tailwind)\b/i.test(q),
        response: () => `## Modern CSS Techniques

### CSS Grid — The Ultimate Layout Tool

\`\`\`css
.dashboard {
  display: grid;
  grid-template-columns: 250px 1fr 300px;
  grid-template-rows: 60px 1fr auto;
  grid-template-areas:
    "sidebar header  panel"
    "sidebar content panel"
    "sidebar footer  panel";
  height: 100vh;
  gap: 0;
}

.sidebar { grid-area: sidebar; }
.header  { grid-area: header; }
.content { grid-area: content; overflow-y: auto; }
\`\`\`

### Container Queries (Modern CSS)

\`\`\`css
.card-container {
  container-type: inline-size;
  container-name: card;
}

@container card (min-width: 400px) {
  .card {
    display: grid;
    grid-template-columns: 200px 1fr;
  }
}
\`\`\`

### Glassmorphism Effect

\`\`\`css
.glass-card {
  background: rgba(255, 255, 255, 0.05);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 16px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
}
\`\`\`

What specific CSS topic would you like to explore further?`
      },
      {
        match: (q) => /\b(git|commit|branch|merge|rebase)\b/i.test(q),
        response: () => `## Essential Git Workflow

### Common Commands

\`\`\`bash
# Create and switch to a new branch
git switch -c feature/my-feature

# Stage and commit with a conventional commit message
git add -A
git commit -m "feat: add user authentication flow"

# Interactive rebase to clean up commits before merging
git rebase -i main

# Stash changes temporarily
git stash push -m "work in progress"
git stash pop
\`\`\`

### Conventional Commit Types

| Type | Description |
|------|-------------|
| \`feat\` | New feature |
| \`fix\` | Bug fix |
| \`docs\` | Documentation only |
| \`style\` | Formatting, no code change |
| \`refactor\` | Code restructuring |
| \`perf\` | Performance improvement |
| \`test\` | Adding tests |
| \`chore\` | Tooling, dependencies |

### Undo Mistakes

\`\`\`bash
# Undo last commit but keep changes
git reset --soft HEAD~1

# Discard all uncommitted changes (⚠️ destructive)
git checkout -- .

# Revert a specific commit (creates new commit)
git revert abc1234
\`\`\`

Need help with a specific Git scenario?`
      },
      {
        match: (q) => /\b(docker|container|kubernetes|k8s|deploy)\b/i.test(q),
        response: () => `## Docker & Deployment Guide

### Multi-stage Dockerfile (Node.js)

\`\`\`dockerfile
# Stage 1: Build
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --production=false
COPY . .
RUN npm run build

# Stage 2: Production
FROM node:20-alpine
WORKDIR /app
RUN addgroup -g 1001 appgroup && \\
    adduser -u 1001 -G appgroup -s /bin/sh -D appuser
COPY --from=builder --chown=appuser:appgroup /app/dist ./dist
COPY --from=builder --chown=appuser:appgroup /app/node_modules ./node_modules
COPY --from=builder --chown=appuser:appgroup /app/package.json ./
USER appuser
EXPOSE 3000
CMD ["node", "dist/server.js"]
\`\`\`

### Docker Compose

\`\`\`yaml
services:
  app:
    build: .
    ports: ["3000:3000"]
    environment:
      - DATABASE_URL=postgres://user:pass@db:5432/mydb
    depends_on:
      db:
        condition: service_healthy

  db:
    image: postgres:16-alpine
    volumes: ["pgdata:/var/lib/postgresql/data"]
    environment:
      POSTGRES_PASSWORD: pass
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]

volumes:
  pgdata:
\`\`\`

Would you like to see Kubernetes deployment configs too?`
      },
      {
        match: (q) => /\b(sql|database|postgres|mysql|query|join)\b/i.test(q),
        response: () => `## SQL Essentials

### Common Query Patterns

\`\`\`sql
-- Find users with their order count and total spending
SELECT
  u.name,
  u.email,
  COUNT(o.id) AS order_count,
  COALESCE(SUM(o.total), 0) AS total_spent
FROM users u
LEFT JOIN orders o ON o.user_id = u.id
WHERE u.created_at >= NOW() - INTERVAL '30 days'
GROUP BY u.id, u.name, u.email
HAVING COUNT(o.id) > 0
ORDER BY total_spent DESC
LIMIT 10;
\`\`\`

### Indexing Best Practices

\`\`\`sql
-- Composite index for common queries
CREATE INDEX idx_orders_user_date
  ON orders (user_id, created_at DESC);

-- Partial index for active records only
CREATE INDEX idx_users_active_email
  ON users (email)
  WHERE is_active = true;
\`\`\`

> **Tip:** Use \`EXPLAIN ANALYZE\` to understand query performance and identify missing indexes.`
      },
      {
        match: (q) => /\b(test|testing|jest|vitest|pytest|unit\s*test|tdd)\b/i.test(q),
        response: () => `## Testing Best Practices

### Unit Testing with Vitest

\`\`\`typescript
import { describe, it, expect, vi } from 'vitest';
import { calculateDiscount } from './pricing';

describe('calculateDiscount', () => {
  it('applies 10% discount for orders over $100', () => {
    expect(calculateDiscount(150)).toBe(135);
  });

  it('returns original price for orders under $100', () => {
    expect(calculateDiscount(50)).toBe(50);
  });

  it('throws on negative amounts', () => {
    expect(() => calculateDiscount(-10)).toThrow('Invalid amount');
  });

  it('handles edge case at exactly $100', () => {
    expect(calculateDiscount(100)).toBe(100);
  });
});
\`\`\`

### The Testing Trophy 🏆

| Layer | What to Test | Tools |
|-------|-------------|-------|
| Static | Type errors, lint | TypeScript, ESLint |
| Unit | Pure functions, utils | Vitest, Jest |
| Integration | API routes, DB queries | Supertest, Testcontainers |
| E2E | Critical user flows | Playwright, Cypress |

> **Rule of thumb:** Write mostly integration tests, fewer unit tests, and even fewer E2E tests.`
      },
    ];

    // Find matching pattern
    for (const pattern of patterns) {
      if (pattern.match(input)) {
        return pattern.response();
      }
    }

    // Default catch-all response
    return `Great question! Let me help you with that.

I can assist with a wide range of programming topics. Here are some things you can ask me about:

- **Languages**: JavaScript, TypeScript, Python, Rust, Go, and more
- **Frameworks**: React, Next.js, FastAPI, Express, Django
- **Tools**: Git, Docker, CI/CD, databases
- **Concepts**: Design patterns, algorithms, system design
- **Debugging**: Send me your code and error messages

Try asking me something specific like:
- *"Explain how async/await works"*
- *"Write a REST API with authentication"*
- *"Debug this code: ..."*
- *"What are React best practices?"*

I'll provide detailed explanations with working code examples! 🚀`;
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}


// ─────────────────────────────────────────────
// Markdown Renderer
// ─────────────────────────────────────────────

class MarkdownRenderer {
  constructor() {
    // Configure marked.js
    marked.setOptions({
      breaks: true,
      gfm: true,
      highlight: (code, lang) => {
        if (lang && hljs.getLanguage(lang)) {
          try { return hljs.highlight(code, { language: lang }).value; } catch (e) {}
        }
        return hljs.highlightAuto(code).value;
      }
    });

    // Custom renderer for code blocks
    const renderer = new marked.Renderer();
    const originalCodeRenderer = renderer.code;

    renderer.code = function(code, language, escaped) {
      // Handle marked.js v12+ which passes an object
      let codeText = code;
      let lang = language;
      if (typeof code === 'object') {
        codeText = code.text;
        lang = code.lang;
      }
      lang = lang || 'plaintext';
      const langLabel = lang.charAt(0).toUpperCase() + lang.slice(1);
      const blockId = 'code-' + uid();

      let highlighted;
      try {
        highlighted = hljs.getLanguage(lang)
          ? hljs.highlight(codeText, { language: lang }).value
          : hljs.highlightAuto(codeText).value;
      } catch (e) {
        highlighted = escapeHtml(codeText);
      }

      const canRun = ['javascript', 'js'].includes(lang.toLowerCase());
      const runBtn = canRun
        ? `<button class="code-run-btn" data-block-id="${blockId}" onclick="window.app.runCode('${blockId}')" title="Run code">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>
            Run
          </button>`
        : '';

      return `<div class="code-block-wrapper" id="${blockId}">
        <div class="code-block-header">
          <span class="code-block-lang">${escapeHtml(langLabel)}</span>
          <div class="code-block-actions">
            ${runBtn}
            <button class="code-copy-btn" onclick="window.app.copyCode('${blockId}')" title="Copy code">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
              Copy
            </button>
          </div>
        </div>
        <pre><code class="hljs language-${escapeHtml(lang)}" data-raw="${btoa(encodeURIComponent(codeText))}">${highlighted}</code></pre>
      </div>`;
    };

    marked.setOptions({ renderer });
  }

  /** Render markdown string to HTML */
  render(markdown) {
    return marked.parse(markdown);
  }
}


// ─────────────────────────────────────────────
// Main Application
// ─────────────────────────────────────────────

class AntigravityApp {
  constructor() {
    // Core modules
    this.toast = new ToastManager();
    this.settings = new SettingsManager();
    this.conversations = new ConversationManager();
    this.ai = new AIProvider(this.settings);
    this.md = new MarkdownRenderer();

    // State
    this.isStreaming = false;
    this.activeController = null;
    this.attachedFiles = [];
    this.contextMenuTarget = null;

    // DOM references (cached for performance)
    this.dom = {};
    this.cacheDom();

    // Initialize
    this.bindEvents();
    this.applySettings();
    this.renderConversationList();

    // Load active conversation or show welcome
    if (this.conversations.conversations.length > 0) {
      if (!this.conversations.activeId) {
        this.conversations.setActive(this.conversations.conversations[0].id);
      }
      this.renderMessages();
    }

    // Expose globally for inline event handlers
    window.app = this;
  }

  /** Cache DOM element references */
  cacheDom() {
    const $ = (id) => document.getElementById(id);
    this.dom = {
      sidebar: $('sidebar'),
      sidebarOverlay: $('sidebarOverlay'),
      conversationList: $('conversationList'),
      searchInput: $('searchInput'),
      chatTitle: $('chatTitle'),
      modelSelector: $('modelSelector'),
      messagesContainer: $('messagesContainer'),
      welcomeScreen: $('welcomeScreen'),
      typingIndicator: $('typingIndicator'),
      messageInput: $('messageInput'),
      sendBtn: $('sendBtn'),
      charCount: $('charCount'),
      fileInput: $('fileInput'),
      filePreview: $('filePreview'),
      codePanel: $('codePanel'),
      terminalOutput: $('terminalOutput'),
      terminalInput: $('terminalInput'),
      settingsModal: $('settingsModal'),
      contextMenu: $('contextMenu'),
      toastContainer: $('toastContainer'),
      // Settings inputs
      openaiKey: $('openaiKey'),
      anthropicKey: $('anthropicKey'),
      googleKey: $('googleKey'),
      ollamaUrl: $('ollamaUrl'),
      temperatureSlider: $('temperatureSlider'),
      temperatureValue: $('temperatureValue'),
      maxTokensInput: $('maxTokensInput'),
      systemPromptInput: $('systemPromptInput'),
      darkModeToggle: $('darkModeToggle'),
      fontSizeSelect: $('fontSizeSelect'),
      streamToggle: $('streamToggle'),
    };
  }

  // ─────────────────────────────────────────
  // Event Binding
  // ─────────────────────────────────────────

  bindEvents() {
    const { dom } = this;

    // ── Navigation / Sidebar ──
    document.getElementById('hamburgerBtn').addEventListener('click', () => this.toggleSidebar());
    document.getElementById('closeSidebarBtn').addEventListener('click', () => this.toggleSidebar(false));
    dom.sidebarOverlay.addEventListener('click', () => this.toggleSidebar(false));
    document.getElementById('newChatBtn').addEventListener('click', () => this.newChat());

    // ── Search ──
    dom.searchInput.addEventListener('input', debounce(() => this.renderConversationList(), 200));

    // ── Chat Title ──
    document.getElementById('editTitleBtn').addEventListener('click', () => this.editChatTitle());

    // ── Model Selector ──
    dom.modelSelector.addEventListener('change', (e) => {
      this.settings.set('selectedModel', e.target.value);
    });
    // Set initial value from settings
    dom.modelSelector.value = this.settings.get('selectedModel');

    // ── Message Input ──
    dom.messageInput.addEventListener('input', () => {
      this.autoResizeTextarea();
      this.updateSendButton();
      this.updateCharCount();
    });
    dom.messageInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        this.sendMessage();
      }
    });

    // ── Send Button ──
    dom.sendBtn.addEventListener('click', () => this.sendMessage());

    // ── File Attachment ──
    document.getElementById('attachBtn').addEventListener('click', () => dom.fileInput.click());
    dom.fileInput.addEventListener('change', (e) => this.handleFileSelect(e));

    // ── Drag and Drop ──
    document.addEventListener('dragover', (e) => { e.preventDefault(); this.showDragOverlay(); });
    document.addEventListener('dragleave', (e) => {
      if (!e.relatedTarget) this.hideDragOverlay();
    });
    document.addEventListener('drop', (e) => { e.preventDefault(); this.hideDragOverlay(); this.handleDrop(e); });

    // ── Code Panel ──
    document.getElementById('toggleCodePanelBtn').addEventListener('click', () => this.toggleCodePanel());
    document.getElementById('closeCodePanelBtn').addEventListener('click', () => this.toggleCodePanel(false));
    dom.terminalInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { this.runTerminalCommand(e.target.value); e.target.value = ''; }
    });
    // Tab switching
    document.querySelectorAll('.code-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.code-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
      });
    });

    // ── Settings Modal ──
    document.getElementById('settingsBtn').addEventListener('click', () => this.openSettings());
    document.getElementById('closeSettingsBtn').addEventListener('click', () => this.closeSettings());
    dom.settingsModal.addEventListener('click', (e) => {
      if (e.target === dom.settingsModal) this.closeSettings();
    });

    // Settings inputs
    dom.temperatureSlider.addEventListener('input', (e) => {
      dom.temperatureValue.textContent = e.target.value;
      this.settings.set('temperature', parseFloat(e.target.value));
    });
    dom.maxTokensInput.addEventListener('change', (e) => {
      this.settings.set('maxTokens', parseInt(e.target.value) || 4096);
    });
    dom.systemPromptInput.addEventListener('change', (e) => {
      this.settings.set('systemPrompt', e.target.value);
    });
    dom.openaiKey.addEventListener('change', (e) => this.settings.set('openaiKey', e.target.value));
    dom.anthropicKey.addEventListener('change', (e) => this.settings.set('anthropicKey', e.target.value));
    dom.googleKey.addEventListener('change', (e) => this.settings.set('googleKey', e.target.value));
    dom.ollamaUrl.addEventListener('change', (e) => this.settings.set('ollamaUrl', e.target.value));
    dom.darkModeToggle.addEventListener('change', (e) => {
      this.settings.set('darkMode', e.target.checked);
      // Future: toggle light/dark theme
    });
    dom.fontSizeSelect.addEventListener('change', (e) => {
      this.settings.set('fontSize', parseInt(e.target.value));
      this.applySettings();
    });
    dom.streamToggle.addEventListener('change', (e) => {
      this.settings.set('streamResponses', e.target.checked);
    });

    // API key visibility toggles
    document.querySelectorAll('.toggle-visibility-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const input = document.getElementById(btn.dataset.target);
        input.type = input.type === 'password' ? 'text' : 'password';
      });
    });

    // Settings data actions
    document.getElementById('exportSettingsBtn').addEventListener('click', () => this.exportSettings());
    document.getElementById('importSettingsBtn').addEventListener('click', () => {
      document.getElementById('importSettingsFile').click();
    });
    document.getElementById('importSettingsFile').addEventListener('change', (e) => this.importSettings(e));
    document.getElementById('clearDataBtn').addEventListener('click', () => this.clearAllData());
    document.getElementById('exportAllBtn').addEventListener('click', () => this.exportAllChats());

    // ── Context Menu ──
    document.addEventListener('click', () => this.hideContextMenu());
    dom.contextMenu.querySelectorAll('.context-menu-item').forEach(item => {
      item.addEventListener('click', (e) => {
        e.stopPropagation();
        this.handleContextAction(item.dataset.action);
      });
    });

    // ── Suggestion Chips ──
    document.querySelectorAll('.suggestion-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        dom.messageInput.value = chip.dataset.prompt;
        this.autoResizeTextarea();
        this.updateSendButton();
        this.sendMessage();
      });
    });

    // ── Global Keyboard Shortcuts ──
    document.addEventListener('keydown', (e) => {
      // Ctrl+N or Cmd+N — New chat
      if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
        e.preventDefault();
        this.newChat();
      }
      // Ctrl+/ or Cmd+/ — Toggle sidebar
      if ((e.ctrlKey || e.metaKey) && e.key === '/') {
        e.preventDefault();
        this.toggleSidebar();
      }
      // Escape — Close modals
      if (e.key === 'Escape') {
        this.closeSettings();
        this.hideContextMenu();
      }
    });
  }

  // ─────────────────────────────────────────
  // Sidebar
  // ─────────────────────────────────────────

  toggleSidebar(open) {
    const sidebar = this.dom.sidebar;
    const overlay = this.dom.sidebarOverlay;
    const isMobile = window.innerWidth <= 768;

    if (isMobile) {
      const shouldOpen = open ?? !sidebar.classList.contains('open');
      sidebar.classList.toggle('open', shouldOpen);
      overlay.classList.toggle('hidden', !shouldOpen);
    } else {
      sidebar.classList.toggle('collapsed');
    }
  }

  /** Render the conversation list in the sidebar */
  renderConversationList() {
    const query = this.dom.searchInput.value;
    const convs = this.conversations.search(query);
    const container = this.dom.conversationList;

    if (convs.length === 0) {
      container.innerHTML = `<div style="padding: 16px; color: var(--text-tertiary); font-size: 13px; text-align: center;">
        ${query ? 'No matching conversations' : 'No conversations yet'}
      </div>`;
      return;
    }

    container.innerHTML = convs.map(conv => `
      <div class="conversation-item ${conv.id === this.conversations.activeId ? 'active' : ''}"
           data-id="${conv.id}" onclick="window.app.switchConversation('${conv.id}')">
        <svg class="conv-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
        </svg>
        <div class="conv-info">
          <div class="conv-title">${escapeHtml(conv.title)}</div>
          <div class="conv-date">${formatTime(conv.updatedAt)}</div>
        </div>
        <div class="conv-actions">
          <button class="icon-btn" onclick="event.stopPropagation(); window.app.deleteConversation('${conv.id}')" title="Delete">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
            </svg>
          </button>
        </div>
      </div>
    `).join('');
  }

  switchConversation(id) {
    this.conversations.setActive(id);
    this.renderConversationList();
    this.renderMessages();
    // Close sidebar on mobile
    if (window.innerWidth <= 768) this.toggleSidebar(false);
  }

  // ─────────────────────────────────────────
  // Chat Operations
  // ─────────────────────────────────────────

  /** Create a new chat */
  newChat() {
    this.conversations.create();
    this.renderConversationList();
    this.renderMessages();
    this.dom.messageInput.focus();
    this.toast.show('info', 'New chat created');
    if (window.innerWidth <= 768) this.toggleSidebar(false);
  }

  /** Edit the current chat title */
  editChatTitle() {
    const conv = this.conversations.getActive();
    if (!conv) return;
    const newTitle = prompt('Rename chat:', conv.title);
    if (newTitle && newTitle.trim()) {
      this.conversations.rename(conv.id, newTitle.trim());
      this.dom.chatTitle.textContent = newTitle.trim();
      this.renderConversationList();
    }
  }

  /** Delete a conversation */
  deleteConversation(id) {
    if (!confirm('Delete this conversation? This cannot be undone.')) return;
    this.conversations.delete(id);
    this.renderConversationList();
    if (this.conversations.getActive()) {
      this.renderMessages();
    } else {
      this.renderMessages(); // Will show welcome screen
    }
    this.toast.show('success', 'Conversation deleted');
  }

  // ─────────────────────────────────────────
  // Message Rendering
  // ─────────────────────────────────────────

  /** Render all messages for the active conversation */
  renderMessages() {
    const conv = this.conversations.getActive();
    const container = this.dom.messagesContainer;

    // Clear everything except the welcome screen
    container.querySelectorAll('.message').forEach(el => el.remove());

    if (!conv || conv.messages.length === 0) {
      this.dom.welcomeScreen.classList.remove('hidden');
      this.dom.chatTitle.textContent = conv?.title || 'New Chat';
      return;
    }

    this.dom.welcomeScreen.classList.add('hidden');
    this.dom.chatTitle.textContent = conv.title;

    for (const msg of conv.messages) {
      this.appendMessageElement(msg, false);
    }

    this.scrollToBottom();
  }

  /**
   * Create and append a message DOM element
   * @param {object} msg - Message object {id, role, content, timestamp}
   * @param {boolean} animate - Whether to apply entrance animation
   * @returns {HTMLElement} The created message element
   */
  appendMessageElement(msg, animate = true) {
    const container = this.dom.messagesContainer;
    this.dom.welcomeScreen.classList.add('hidden');

    const el = document.createElement('div');
    el.className = `message ${msg.role}`;
    el.dataset.messageId = msg.id;
    if (!animate) el.style.animation = 'none';

    const avatarSvg = msg.role === 'user'
      ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>'
      : '<svg width="18" height="18" viewBox="0 0 28 28" fill="none"><path d="M14 2L2 8v12l12 6 12-6V8L14 2z" fill="url(#msgGrad)"/><defs><linearGradient id="msgGrad" x1="0" y1="0" x2="28" y2="28"><stop offset="0%" stop-color="#7c3aed"/><stop offset="100%" stop-color="#06b6d4"/></linearGradient></defs></svg>';

    const renderedContent = msg.role === 'user'
      ? `<p>${escapeHtml(msg.content)}</p>`
      : this.md.render(msg.content);

    el.innerHTML = `
      <div class="message-avatar">${avatarSvg}</div>
      <div class="message-content-wrapper">
        <div class="message-bubble">
          <div class="message-body">${renderedContent}</div>
        </div>
        <div class="message-meta">
          <span class="message-timestamp">${formatTime(msg.timestamp)}</span>
          <div class="message-actions">
            <button class="icon-btn" onclick="window.app.copyMessageText('${msg.id}')" title="Copy">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
            </button>
            ${msg.role === 'assistant' ? `
              <button class="icon-btn" onclick="window.app.regenerateMessage('${msg.id}')" title="Regenerate">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
              </button>
            ` : ''}
            <button class="icon-btn" onclick="window.app.deleteMessage('${msg.id}')" title="Delete">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
            </button>
          </div>
        </div>
      </div>
    `;

    // Add context menu listener
    el.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      this.showContextMenu(e, msg.id);
    });

    container.appendChild(el);
    return el;
  }

  // ─────────────────────────────────────────
  // Send & Receive Messages
  // ─────────────────────────────────────────

  /** Send the current input as a user message */
  async sendMessage() {
    const input = this.dom.messageInput.value.trim();
    if (!input || this.isStreaming) return;

    // Ensure there's an active conversation
    if (!this.conversations.getActive()) {
      this.conversations.create();
      this.renderConversationList();
    }

    // Add user message
    const userMsg = this.conversations.addMessage('user', input);
    this.appendMessageElement(userMsg);
    this.dom.messageInput.value = '';
    this.autoResizeTextarea();
    this.updateSendButton();
    this.updateCharCount();
    this.renderConversationList();
    this.scrollToBottom();

    // Show typing indicator
    this.setStatus('busy', 'Thinking...');
    this.dom.typingIndicator.classList.remove('hidden');
    this.isStreaming = true;

    // Prepare conversation history for the AI
    const conv = this.conversations.getActive();
    const history = conv.messages.map(m => ({ role: m.role, content: m.content }));

    // Create a placeholder assistant message
    const assistantMsg = this.conversations.addMessage('assistant', '');
    const msgEl = this.appendMessageElement(assistantMsg);
    const bodyEl = msgEl.querySelector('.message-body');
    bodyEl.innerHTML = '';
    bodyEl.classList.add('cursor-blink');

    // Hide typing dots once first chunk arrives
    let firstChunk = true;
    let fullContent = '';

    const model = this.dom.modelSelector.value;

    try {
      this.activeController = await this.ai.sendMessage(
        history.slice(0, -1), // Exclude the empty assistant message
        model,
        // onChunk
        (chunk) => {
          if (firstChunk) {
            this.dom.typingIndicator.classList.add('hidden');
            firstChunk = false;
          }
          fullContent += chunk;
          // Re-render markdown as content streams in
          bodyEl.innerHTML = this.md.render(fullContent);
          this.scrollToBottom();
        },
        // onDone
        () => {
          bodyEl.classList.remove('cursor-blink');
          // Final render
          bodyEl.innerHTML = this.md.render(fullContent);
          // Save the complete content
          this.conversations.updateMessage(assistantMsg.id, fullContent);
          this.isStreaming = false;
          this.activeController = null;
          this.setStatus('online', 'Ready');
          this.scrollToBottom();
        },
        // onError
        (error) => {
          bodyEl.classList.remove('cursor-blink');
          fullContent = `⚠️ **Error:** ${error}\n\nPlease check your API key in Settings, or switch to the **Built-in Assistant** model.`;
          bodyEl.innerHTML = this.md.render(fullContent);
          this.conversations.updateMessage(assistantMsg.id, fullContent);
          this.isStreaming = false;
          this.activeController = null;
          this.dom.typingIndicator.classList.add('hidden');
          this.setStatus('error', 'Error');
          this.toast.show('error', 'Request failed', error);
        }
      );
    } catch (e) {
      this.isStreaming = false;
      this.dom.typingIndicator.classList.add('hidden');
      this.setStatus('error', 'Error');
      this.toast.show('error', 'An error occurred', e.message);
    }
  }

  // ─────────────────────────────────────────
  // Message Actions
  // ─────────────────────────────────────────

  /** Copy message text to clipboard */
  copyMessageText(msgId) {
    const conv = this.conversations.getActive();
    if (!conv) return;
    const msg = conv.messages.find(m => m.id === msgId);
    if (msg) {
      navigator.clipboard.writeText(msg.content).then(() => {
        this.toast.show('success', 'Copied to clipboard');
      });
    }
  }

  /** Delete a single message */
  deleteMessage(msgId) {
    this.conversations.deleteMessage(msgId);
    const el = document.querySelector(`[data-message-id="${msgId}"]`);
    if (el) {
      el.style.transition = 'opacity 0.2s, transform 0.2s';
      el.style.opacity = '0';
      el.style.transform = 'translateX(-20px)';
      setTimeout(() => el.remove(), 200);
    }
    this.toast.show('success', 'Message deleted');
  }

  /** Regenerate the last assistant response */
  async regenerateMessage(msgId) {
    if (this.isStreaming) return;
    const conv = this.conversations.getActive();
    if (!conv) return;

    // Find the message index and remove it and everything after
    const idx = conv.messages.findIndex(m => m.id === msgId);
    if (idx === -1) return;

    // Remove from DOM
    const removed = conv.messages.splice(idx);
    removed.forEach(m => {
      const el = document.querySelector(`[data-message-id="${m.id}"]`);
      if (el) el.remove();
    });
    this.conversations.save();

    // Re-send the last user message
    const lastUserMsg = conv.messages.filter(m => m.role === 'user').pop();
    if (!lastUserMsg) return;

    // Trigger a new AI response
    this.setStatus('busy', 'Regenerating...');
    this.dom.typingIndicator.classList.remove('hidden');
    this.isStreaming = true;

    const history = conv.messages.map(m => ({ role: m.role, content: m.content }));
    const assistantMsg = this.conversations.addMessage('assistant', '');
    const msgEl = this.appendMessageElement(assistantMsg);
    const bodyEl = msgEl.querySelector('.message-body');
    bodyEl.innerHTML = '';
    bodyEl.classList.add('cursor-blink');

    let firstChunk = true;
    let fullContent = '';
    const model = this.dom.modelSelector.value;

    this.activeController = await this.ai.sendMessage(
      history,
      model,
      (chunk) => {
        if (firstChunk) { this.dom.typingIndicator.classList.add('hidden'); firstChunk = false; }
        fullContent += chunk;
        bodyEl.innerHTML = this.md.render(fullContent);
        this.scrollToBottom();
      },
      () => {
        bodyEl.classList.remove('cursor-blink');
        bodyEl.innerHTML = this.md.render(fullContent);
        this.conversations.updateMessage(assistantMsg.id, fullContent);
        this.isStreaming = false;
        this.activeController = null;
        this.setStatus('online', 'Ready');
      },
      (error) => {
        bodyEl.classList.remove('cursor-blink');
        bodyEl.innerHTML = `<p>⚠️ Error: ${escapeHtml(error)}</p>`;
        this.isStreaming = false;
        this.setStatus('error', 'Error');
      }
    );
  }

  // ─────────────────────────────────────────
  // Code Execution
  // ─────────────────────────────────────────

  /** Copy code from a code block */
  copyCode(blockId) {
    const block = document.getElementById(blockId);
    if (!block) return;
    const codeEl = block.querySelector('code[data-raw]');
    const raw = decodeURIComponent(atob(codeEl.dataset.raw));
    navigator.clipboard.writeText(raw).then(() => {
      const btn = block.querySelector('.code-copy-btn');
      btn.classList.add('copied');
      btn.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg> Copied!`;
      setTimeout(() => {
        btn.classList.remove('copied');
        btn.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg> Copy`;
      }, 2000);
    });
  }

  /** Run JavaScript code from a code block */
  runCode(blockId) {
    const block = document.getElementById(blockId);
    if (!block) return;
    const codeEl = block.querySelector('code[data-raw]');
    const code = decodeURIComponent(atob(codeEl.dataset.raw));

    // Open code panel if not visible
    this.toggleCodePanel(true);

    // Add execution entry to terminal
    this.addTerminalLine('$', `Running code block...`, 'dim');

    try {
      // Capture console.log output
      const logs = [];
      const originalLog = console.log;
      const originalError = console.error;
      const originalWarn = console.warn;

      console.log = (...args) => logs.push({ type: 'log', text: args.map(a => typeof a === 'object' ? JSON.stringify(a, null, 2) : String(a)).join(' ') });
      console.error = (...args) => logs.push({ type: 'error', text: args.map(a => String(a)).join(' ') });
      console.warn = (...args) => logs.push({ type: 'warn', text: args.map(a => String(a)).join(' ') });

      // Execute the code
      const result = new Function(code)();

      // Restore console
      console.log = originalLog;
      console.error = originalError;
      console.warn = originalWarn;

      // Display output
      if (logs.length > 0) {
        logs.forEach(log => {
          const cls = log.type === 'error' ? 'error' : (log.type === 'warn' ? 'warning' : '');
          this.addTerminalLine('→', log.text, cls);
        });
      }

      if (result !== undefined) {
        this.addTerminalLine('←', typeof result === 'object' ? JSON.stringify(result, null, 2) : String(result), 'success');
      }

      if (logs.length === 0 && result === undefined) {
        this.addTerminalLine('✓', 'Code executed successfully (no output)', 'success');
      }

      this.toast.show('success', 'Code executed');
    } catch (err) {
      this.addTerminalLine('✗', `${err.name}: ${err.message}`, 'error');
      this.toast.show('error', 'Execution error', err.message);
    }
  }

  /** Add a line to the terminal output */
  addTerminalLine(prompt, text, className = '') {
    const line = document.createElement('div');
    line.className = 'terminal-line';
    line.innerHTML = `
      <span class="terminal-prompt">${escapeHtml(prompt)}</span>
      <span class="terminal-text ${className}">${escapeHtml(text)}</span>
    `;
    this.dom.terminalOutput.appendChild(line);
    this.dom.terminalOutput.scrollTop = this.dom.terminalOutput.scrollHeight;
  }

  /** Run a command typed in the terminal input */
  runTerminalCommand(cmd) {
    if (!cmd.trim()) return;
    this.addTerminalLine('$', cmd);

    // Simple built-in commands
    const lowerCmd = cmd.trim().toLowerCase();
    if (lowerCmd === 'clear') {
      this.dom.terminalOutput.innerHTML = '';
      return;
    }
    if (lowerCmd === 'help') {
      this.addTerminalLine('', 'Available commands: clear, help, date, echo <text>, eval <js>', 'dim');
      return;
    }
    if (lowerCmd === 'date') {
      this.addTerminalLine('→', new Date().toString(), 'success');
      return;
    }
    if (lowerCmd.startsWith('echo ')) {
      this.addTerminalLine('→', cmd.slice(5));
      return;
    }
    if (lowerCmd.startsWith('eval ')) {
      try {
        const result = eval(cmd.slice(5));
        this.addTerminalLine('←', String(result), 'success');
      } catch (e) {
        this.addTerminalLine('✗', e.message, 'error');
      }
      return;
    }
    this.addTerminalLine('✗', `Command not found: ${cmd}. Type 'help' for available commands.`, 'error');
  }

  // ─────────────────────────────────────────
  // File Handling
  // ─────────────────────────────────────────

  handleFileSelect(event) {
    const files = Array.from(event.target.files);
    files.forEach(file => this.addFile(file));
    event.target.value = ''; // Reset
  }

  handleDrop(event) {
    const files = Array.from(event.dataTransfer.files);
    files.forEach(file => this.addFile(file));
  }

  addFile(file) {
    this.attachedFiles.push(file);
    this.renderFilePreview();
  }

  removeFile(index) {
    this.attachedFiles.splice(index, 1);
    this.renderFilePreview();
  }

  renderFilePreview() {
    const preview = this.dom.filePreview;
    if (this.attachedFiles.length === 0) {
      preview.classList.add('hidden');
      preview.innerHTML = '';
      return;
    }

    preview.classList.remove('hidden');
    preview.innerHTML = this.attachedFiles.map((file, idx) => {
      const isImage = file.type.startsWith('image/');
      return `<div class="file-preview-item">
        <svg class="file-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
          <polyline points="14 2 14 8 20 8"/>
        </svg>
        <div class="file-info">
          <div class="file-name">${escapeHtml(file.name)}</div>
          <div class="file-size">${formatFileSize(file.size)}</div>
        </div>
        <button class="icon-btn file-remove" onclick="window.app.removeFile(${idx})" title="Remove">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>`;
    }).join('');
  }

  showDragOverlay() {
    if (document.querySelector('.drag-overlay')) return;
    const overlay = document.createElement('div');
    overlay.className = 'drag-overlay';
    overlay.innerHTML = `<div class="drag-overlay-content">
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
        <polyline points="17 8 12 3 7 8"/>
        <line x1="12" y1="3" x2="12" y2="15"/>
      </svg>
      <p>Drop files here</p>
      <span>Images, text files, code files</span>
    </div>`;
    document.body.appendChild(overlay);
  }

  hideDragOverlay() {
    document.querySelector('.drag-overlay')?.remove();
  }

  // ─────────────────────────────────────────
  // Context Menu
  // ─────────────────────────────────────────

  showContextMenu(event, msgId) {
    this.contextMenuTarget = msgId;
    const menu = this.dom.contextMenu;
    menu.classList.remove('hidden');
    menu.style.left = `${Math.min(event.clientX, window.innerWidth - 200)}px`;
    menu.style.top = `${Math.min(event.clientY, window.innerHeight - 200)}px`;
  }

  hideContextMenu() {
    this.dom.contextMenu.classList.add('hidden');
    this.contextMenuTarget = null;
  }

  handleContextAction(action) {
    const msgId = this.contextMenuTarget;
    if (!msgId) return;
    this.hideContextMenu();

    switch (action) {
      case 'copy': this.copyMessageText(msgId); break;
      case 'edit':
        const conv = this.conversations.getActive();
        const msg = conv?.messages.find(m => m.id === msgId);
        if (msg && msg.role === 'user') {
          const newContent = prompt('Edit message:', msg.content);
          if (newContent !== null) {
            this.conversations.updateMessage(msgId, newContent);
            this.renderMessages();
          }
        } else {
          this.toast.show('info', 'Can only edit user messages');
        }
        break;
      case 'regenerate': this.regenerateMessage(msgId); break;
      case 'delete': this.deleteMessage(msgId); break;
    }
  }

  // ─────────────────────────────────────────
  // Settings
  // ─────────────────────────────────────────

  openSettings() {
    const { dom, settings } = this;
    // Populate fields
    dom.openaiKey.value = settings.get('openaiKey');
    dom.anthropicKey.value = settings.get('anthropicKey');
    dom.googleKey.value = settings.get('googleKey');
    dom.ollamaUrl.value = settings.get('ollamaUrl');
    dom.temperatureSlider.value = settings.get('temperature');
    dom.temperatureValue.textContent = settings.get('temperature');
    dom.maxTokensInput.value = settings.get('maxTokens');
    dom.systemPromptInput.value = settings.get('systemPrompt');
    dom.darkModeToggle.checked = settings.get('darkMode');
    dom.fontSizeSelect.value = settings.get('fontSize');
    dom.streamToggle.checked = settings.get('streamResponses');
    dom.settingsModal.classList.remove('hidden');
  }

  closeSettings() {
    this.dom.settingsModal.classList.add('hidden');
  }

  applySettings() {
    const fontSize = this.settings.get('fontSize');
    document.documentElement.style.setProperty('--font-size-base', `${fontSize}px`);
  }

  exportSettings() {
    const json = this.settings.exportJSON();
    this.downloadFile('antigravity-settings.json', json, 'application/json');
    this.toast.show('success', 'Settings exported');
  }

  importSettings(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      if (this.settings.importJSON(e.target.result)) {
        this.applySettings();
        this.toast.show('success', 'Settings imported');
        this.closeSettings();
        this.openSettings(); // Refresh fields
      } else {
        this.toast.show('error', 'Invalid settings file');
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  }

  clearAllData() {
    if (!confirm('This will permanently delete ALL conversations and settings. Continue?')) return;
    localStorage.removeItem('antigravity_conversations');
    localStorage.removeItem('antigravity_settings');
    this.conversations = new ConversationManager();
    this.settings = new SettingsManager();
    this.ai = new AIProvider(this.settings);
    this.renderConversationList();
    this.renderMessages();
    this.closeSettings();
    this.toast.show('success', 'All data cleared');
  }

  // ─────────────────────────────────────────
  // Export
  // ─────────────────────────────────────────

  exportAllChats() {
    const json = this.conversations.exportAllAsJSON();
    this.downloadFile('antigravity-chats.json', json, 'application/json');
    this.toast.show('success', 'All chats exported');
  }

  downloadFile(filename, content, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  // ─────────────────────────────────────────
  // UI Helpers
  // ─────────────────────────────────────────

  /** Toggle the code panel visibility */
  toggleCodePanel(open) {
    const panel = this.dom.codePanel;
    const shouldOpen = open ?? panel.classList.contains('hidden');
    panel.classList.toggle('hidden', !shouldOpen);
  }

  /** Update the status indicator */
  setStatus(state, text) {
    const dot = document.querySelector('.status-dot');
    const label = document.querySelector('.status-text');
    dot.className = `status-dot ${state}`;
    label.textContent = text;
  }

  /** Auto-resize the textarea to fit content */
  autoResizeTextarea() {
    const el = this.dom.messageInput;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 200) + 'px';
  }

  /** Enable/disable the send button based on input */
  updateSendButton() {
    this.dom.sendBtn.disabled = !this.dom.messageInput.value.trim() || this.isStreaming;
  }

  /** Update the character count display */
  updateCharCount() {
    const len = this.dom.messageInput.value.length;
    this.dom.charCount.textContent = len > 0 ? `${len}` : '';
  }

  /** Scroll the messages container to the bottom */
  scrollToBottom() {
    requestAnimationFrame(() => {
      const container = this.dom.messagesContainer;
      container.scrollTop = container.scrollHeight;
    });
  }
}


// ─────────────────────────────────────────────
// Initialize the app when DOM is ready
// ─────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  new AntigravityApp();
});
