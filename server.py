#!/usr/bin/env python3
"""
Antigravity AI Assistant — Python Server
Simple HTTP server with API proxy support for AI providers.
"""

import http.server
import json
import os
import sys
import urllib.request
import urllib.error
import ssl
import mimetypes
from pathlib import Path

PORT = int(os.environ.get('PORT', 3000))
PUBLIC_DIR = Path(__file__).parent / 'public'

# Models catalog
MODELS = {
    'openai': [
        {'id': 'gpt-4o', 'name': 'GPT-4o'},
        {'id': 'gpt-4o-mini', 'name': 'GPT-4o Mini'},
        {'id': 'gpt-4-turbo', 'name': 'GPT-4 Turbo'},
        {'id': 'gpt-3.5-turbo', 'name': 'GPT-3.5 Turbo'},
    ],
    'anthropic': [
        {'id': 'claude-sonnet-4-20250514', 'name': 'Claude Sonnet 4'},
        {'id': 'claude-opus-4-20250514', 'name': 'Claude Opus 4'},
        {'id': 'claude-3-5-sonnet-20241022', 'name': 'Claude 3.5 Sonnet'},
    ],
    'gemini': [
        {'id': 'gemini-2.5-pro', 'name': 'Gemini 2.5 Pro'},
        {'id': 'gemini-2.5-flash', 'name': 'Gemini 2.5 Flash'},
        {'id': 'gemini-2.0-flash', 'name': 'Gemini 2.0 Flash'},
    ],
}

# Create unverified SSL context for proxy requests
ssl_ctx = ssl.create_default_context()
ssl_ctx.check_hostname = False
ssl_ctx.verify_mode = ssl.CERT_NONE


class AntigravityHandler(http.server.SimpleHTTPRequestHandler):
    """Custom HTTP handler with API proxy endpoints."""

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(PUBLIC_DIR), **kwargs)

    def do_GET(self):
        if self.path == '/api/health':
            self.json_response({'status': 'ok', 'version': '1.0.0', 'server': 'python'})
        elif self.path.startswith('/api/models'):
            self.handle_models()
        elif self.path.startswith('/api/'):
            self.json_response({'error': 'Not found'}, 404)
        else:
            # Serve static files; default to index.html
            if self.path == '/' or not (PUBLIC_DIR / self.path.lstrip('/')).exists():
                self.path = '/index.html'
            super().do_GET()

    def do_POST(self):
        if self.path == '/api/chat':
            self.handle_chat()
        else:
            self.json_response({'error': 'Not found'}, 404)

    def handle_models(self):
        from urllib.parse import urlparse, parse_qs
        params = parse_qs(urlparse(self.path).query)
        provider = params.get('provider', [''])[0]

        if provider and provider in MODELS:
            self.json_response({'provider': provider, 'models': MODELS[provider]})
        else:
            self.json_response({'providers': list(MODELS.keys()) + ['ollama'], 'models': MODELS})

    def handle_chat(self):
        try:
            content_length = int(self.headers.get('Content-Length', 0))
            body = json.loads(self.rfile.read(content_length))
        except Exception as e:
            self.json_response({'error': f'Invalid request: {e}'}, 400)
            return

        provider = body.get('provider', 'builtin')
        api_key = body.get('apiKey', '')
        model = body.get('model', '')
        messages = body.get('messages', [])
        temperature = body.get('temperature', 0.7)
        max_tokens = body.get('maxTokens', 4096)
        system_prompt = body.get('systemPrompt', '')

        if provider == 'builtin':
            self.json_response({'error': 'Built-in mode runs client-side. No server call needed.'}, 400)
            return

        # Get API key from env as fallback
        env_keys = {
            'openai': os.environ.get('OPENAI_API_KEY', ''),
            'anthropic': os.environ.get('ANTHROPIC_API_KEY', ''),
            'gemini': os.environ.get('GEMINI_API_KEY', ''),
        }
        key = api_key or env_keys.get(provider, '')

        if not key and provider != 'ollama':
            self.json_response({'error': f'No API key for {provider}. Configure in Settings.'}, 400)
            return

        try:
            if provider == 'openai':
                result = self.proxy_openai(key, model, messages, system_prompt, temperature, max_tokens)
            elif provider == 'anthropic':
                result = self.proxy_anthropic(key, model, messages, system_prompt, temperature, max_tokens)
            elif provider == 'gemini':
                result = self.proxy_gemini(key, model, messages, system_prompt, temperature, max_tokens)
            elif provider == 'ollama':
                result = self.proxy_ollama(model, messages, system_prompt, temperature)
            else:
                self.json_response({'error': f'Unknown provider: {provider}'}, 400)
                return

            self.json_response(result)

        except Exception as e:
            self.json_response({'error': f'{provider} error: {str(e)}'}, 502)

    def proxy_openai(self, key, model, messages, system_prompt, temp, max_tokens):
        all_messages = []
        if system_prompt:
            all_messages.append({'role': 'system', 'content': system_prompt})
        all_messages.extend(messages)

        payload = json.dumps({
            'model': model or 'gpt-4o-mini',
            'messages': all_messages,
            'temperature': temp,
            'max_tokens': max_tokens,
        }).encode()

        req = urllib.request.Request(
            'https://api.openai.com/v1/chat/completions',
            data=payload,
            headers={
                'Content-Type': 'application/json',
                'Authorization': f'Bearer {key}',
            }
        )
        data = json.loads(urllib.request.urlopen(req, context=ssl_ctx, timeout=120).read())
        return {
            'content': data['choices'][0]['message']['content'],
            'model': data.get('model', model),
            'usage': data.get('usage'),
        }

    def proxy_anthropic(self, key, model, messages, system_prompt, temp, max_tokens):
        clean = [m for m in messages if m.get('role') != 'system']
        payload = {
            'model': model or 'claude-sonnet-4-20250514',
            'messages': clean,
            'max_tokens': max_tokens,
            'temperature': temp,
        }
        if system_prompt:
            payload['system'] = system_prompt

        req = urllib.request.Request(
            'https://api.anthropic.com/v1/messages',
            data=json.dumps(payload).encode(),
            headers={
                'Content-Type': 'application/json',
                'x-api-key': key,
                'anthropic-version': '2023-06-01',
            }
        )
        data = json.loads(urllib.request.urlopen(req, context=ssl_ctx, timeout=120).read())
        content = ''.join(b['text'] for b in data.get('content', []) if b.get('type') == 'text')
        return {
            'content': content,
            'model': data.get('model', model),
            'usage': data.get('usage'),
        }

    def proxy_gemini(self, key, model, messages, system_prompt, temp, max_tokens):
        m = model or 'gemini-2.0-flash'
        contents = [{
            'role': 'model' if msg['role'] == 'assistant' else 'user',
            'parts': [{'text': msg['content']}]
        } for msg in messages if msg.get('role') != 'system']

        payload = {
            'contents': contents,
            'generationConfig': {'temperature': temp, 'maxOutputTokens': max_tokens},
        }
        if system_prompt:
            payload['systemInstruction'] = {'parts': [{'text': system_prompt}]}

        url = f'https://generativelanguage.googleapis.com/v1beta/models/{m}:generateContent?key={key}'
        req = urllib.request.Request(url, data=json.dumps(payload).encode(),
                                    headers={'Content-Type': 'application/json'})
        data = json.loads(urllib.request.urlopen(req, context=ssl_ctx, timeout=120).read())
        text = data.get('candidates', [{}])[0].get('content', {}).get('parts', [{}])[0].get('text', '')
        return {'content': text, 'model': m, 'usage': data.get('usageMetadata')}

    def proxy_ollama(self, model, messages, system_prompt, temp):
        ollama_url = os.environ.get('OLLAMA_URL', 'http://localhost:11434')
        all_messages = []
        if system_prompt:
            all_messages.append({'role': 'system', 'content': system_prompt})
        all_messages.extend(messages)

        payload = json.dumps({
            'model': model or 'llama3',
            'messages': all_messages,
            'stream': False,
            'options': {'temperature': temp},
        }).encode()

        req = urllib.request.Request(f'{ollama_url}/api/chat', data=payload,
                                    headers={'Content-Type': 'application/json'})
        data = json.loads(urllib.request.urlopen(req, timeout=120).read())
        return {
            'content': data.get('message', {}).get('content', ''),
            'model': data.get('model', model),
            'usage': None,
        }

    def json_response(self, data, status=200):
        body = json.dumps(data).encode()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()

    def log_message(self, format, *args):
        print(f"[{self.log_date_time_string()}] {args[0]}")


def main():
    print()
    print('╔══════════════════════════════════════════╗')
    print('║   🚀 Antigravity AI Assistant v1.0.0    ║')
    print(f'║   Running on http://localhost:{PORT}       ║')
    print('╚══════════════════════════════════════════╝')
    print()
    print(f'  Static files : {PUBLIC_DIR}')
    print(f'  API proxy    : /api/chat')
    print(f'  Models       : /api/models')
    print(f'  Health       : /api/health')
    print()
    print('  Press Ctrl+C to stop')
    print()

    server = http.server.HTTPServer(('0.0.0.0', PORT), AntigravityHandler)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print('\n  Server stopped.')
        server.server_close()


if __name__ == '__main__':
    main()
