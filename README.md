# 🚀 Antigravity AI Assistant

> A premium, locally-hosted AI chat interface that connects to multiple AI providers with a beautiful dark glassmorphism UI.

![Antigravity Screenshot](screenshot.png)

---

## ✨ Features

- **Multi-Provider Support** — Chat with OpenAI, Anthropic Claude, Google Gemini, and local Ollama models from a single interface
- **Streaming Responses** — Real-time token-by-token output via Server-Sent Events
- **Dark Glassmorphism UI** — Premium dark theme with frosted glass effects, smooth animations, and modern typography
- **Conversation Management** — Create, rename, delete, and switch between multiple conversations
- **Markdown Rendering** — Full Markdown and syntax-highlighted code blocks in responses
- **API Key Security** — Keys are proxied through the backend server, never exposed in the browser
- **Local-First** — Runs entirely on your machine; your data never leaves your network
- **Responsive Design** — Works on desktop and mobile browsers
- **Keyboard-Driven** — Full keyboard shortcuts for power users

---

## 🚀 Quick Start

### Prerequisites

- [Node.js](https://nodejs.org/) 18 or later
- npm (comes with Node.js)
- *(Optional)* [Ollama](https://ollama.ai/) for local models

### Installation

```bash
# 1. Clone or download this project
cd antigravity-replica

# 2. Install dependencies
npm install

# 3. Copy the env template and add your API keys
cp .env.example .env

# 4. Start the server
npm start
```

Open **http://localhost:3000** in your browser — you're ready to go.

---

## ⚙️ Configuration

Copy `.env.example` to `.env` and fill in the API keys for the providers you want to use:

```env
# OpenAI (https://platform.openai.com/api-keys)
OPENAI_API_KEY=sk-...

# Anthropic (https://console.anthropic.com/)
ANTHROPIC_API_KEY=sk-ant-...

# Google Gemini (https://aistudio.google.com/apikey)
GEMINI_API_KEY=AI...

# Ollama (no key needed, just the URL)
OLLAMA_URL=http://localhost:11434

# Server port
PORT=3000
```

> **Tip:** You only need to configure the providers you want to use. Leave the others blank.

---

## 🤖 Supported AI Providers

| Provider   | Models                              | API Key Required |
|------------|-------------------------------------|:----------------:|
| **OpenAI** | GPT-4o, GPT-4o Mini, GPT-4 Turbo, GPT-3.5 Turbo, o1 | ✅ |
| **Anthropic** | Claude Sonnet 4, Claude 3.5 Sonnet, Claude 3 Opus | ✅ |
| **Google Gemini** | Gemini 2.5 Pro/Flash, Gemini 2.0 Flash, Gemini 1.5 Pro/Flash | ✅ |
| **Ollama** | Any locally installed model (Llama 3, Mistral, Phi, etc.) | ❌ |

---

## ⌨️ Keyboard Shortcuts

| Shortcut           | Action                     |
|--------------------|----------------------------|
| `Enter`            | Send message               |
| `Shift + Enter`    | New line in input          |
| `Ctrl + N`         | New conversation           |
| `Ctrl + /`         | Toggle sidebar             |
| `Ctrl + Shift + S` | Open settings              |
| `Ctrl + L`         | Clear current conversation |
| `Escape`           | Close modal / settings     |
| `↑` (empty input)  | Edit last message          |

---

## 🏗️ Tech Stack

| Layer      | Technology                                   |
|------------|----------------------------------------------|
| **Backend**  | Node.js, Express 4                         |
| **Frontend** | Vanilla HTML5, CSS3, JavaScript (ES Modules) |
| **Styling**  | Custom CSS with glassmorphism, CSS variables |
| **AI Proxy** | Native Node.js `http`/`https` modules       |
| **Streaming**| Server-Sent Events (SSE)                    |

---

## 📁 Project Structure

```
antigravity-replica/
├── server.js          # Express backend & API proxy
├── package.json       # Dependencies & scripts
├── .env.example       # Environment variable template
├── README.md          # This file
└── public/            # Frontend static files
    ├── index.html     # Main HTML
    ├── styles.css     # Styles & theme
    └── app.js         # Client-side application logic
```

---

## 🛡️ Security Notes

- API keys sent from the frontend settings panel are used per-request and **not** stored on the server.
- For production deployments, always use `.env` server-side keys and avoid passing keys from the frontend.
- The server binds to `localhost` by default. To expose externally, use a reverse proxy (nginx, Caddy) with HTTPS.

---

## 📄 License

MIT © 2025 Antigravity Project
