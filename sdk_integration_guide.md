# VoicePilot SDK — 3rd Party Integration Guide

> **Published at:** https://pypi.org/project/voicepilot-sdk/0.1.0/
> **Platform:** https://voice.intelligens.app

---

## 1. Is the SDK Fully Published?

**Yes.** Both artifacts are live on PyPI:
- [voicepilot_sdk-0.1.0-py3-none-any.whl](file:///home/ideal140/Desktop/Test/interview_alternative/sdk/python/dist/voicepilot_sdk-0.1.0-py3-none-any.whl)
- [voicepilot_sdk-0.1.0.tar.gz](file:///home/ideal140/Desktop/Test/interview_alternative/sdk/python/dist/voicepilot_sdk-0.1.0.tar.gz)

Anyone can install it right now:
```bash
pip install voicepilot-sdk
# With real-time WebSocket support:
pip install voicepilot-sdk[ws]
```

---

## 2. Endpoint Compatibility Table

Cross-referenced every SDK method against the live backend ([api/routers/v1.py](file:///home/ideal140/Desktop/Test/interview_alternative/api/routers/v1.py)).

| SDK Method | Backend Route | Works? | Notes |
|---|---|---|---|
| `client.tts.create(text, voice)` | `POST /api/v1/tts` | ✅ Yes | Requires **full-scope** key |
| `client.tts.stream(text, voice)` | `POST /api/v1/tts/stream` | ✅ Yes | Returns WAV bytes; requires full-scope key |
| `client.stt.transcribe(file)` | `POST /api/v1/stt` | ✅ Yes | Requires full-scope key |
| `client.agents.list()` | `GET /api/v1/list_agents` | ✅ Yes | Works with read or full key |
| `client.agents.create(name, prompt)` | `POST /api/v1/create_agent` | ✅ Yes | Requires full-scope key |
| `client.agents.delete(agent_id)` | `DELETE /api/v1/agents/{id}` | ✅ Yes | Requires full-scope key |
| `client.agents.chat(agent_id, text, history)` | `POST /api/v1/agents/{id}/conversational` | ✅ Yes | Agent's system prompt loaded from DB automatically |
| `client.agents.connect(agent_id)` | `wss://.../ws/conversation` | ✅ Yes | Creates conv record first, then opens WS |
| `client.sessions.create(expires_in)` | `POST /api/v1/session/create` | ✅ Yes | Returns `sess_` prefixed token |
| `client.sessions.revoke(token)` | `POST /api/v1/session/revoke` | ✅ Yes | |
| `client.keys.create(scope, label)` | `POST /api/v1/keys/create` | ✅ Yes | Requires full-scope key |
| `client.keys.list()` | `GET /api/v1/keys/list` | ✅ Yes | |
| `client.keys.revoke(prefix)` | `DELETE /api/v1/keys/revoke` | ✅ Yes | Requires full-scope key |
| `client.webhooks.register(url)` | `POST /api/v1/webhook/register` | ✅ Yes | Requires full-scope key |
| `client.webhooks.get()` | `GET /api/v1/webhook` | ✅ Yes | |
| `client.webhooks.remove()` | `DELETE /api/v1/webhook` | ✅ Yes | Requires full-scope key |
| `client.conversations.create(agent_id)` | `POST /api/v1/conversations/create` | ✅ Yes | Requires full-scope key |
| `client.conversations.end(conv_id)` | `POST /api/v1/conversations/{id}/end` | ✅ Yes | Requires full-scope key |
| `client.conversations.list(limit)` | `GET /api/v1/conversations` | ✅ Yes | |
| `client.conversations.get(log_id)` | `GET /api/v1/conversations/{id}` | ✅ Yes | |
| `client.usage.get()` | `GET /api/v1/usage` | ✅ Yes | |

> [!IMPORTANT]
> **API Key Scopes:** Keys with [full](file:///home/ideal140/Desktop/Test/interview_alternative/api/routers/v1.py#48-52) scope can use all endpoints. Keys with `read` scope can only call [list_agents](file:///home/ideal140/Desktop/Test/interview_alternative/api/routers/v1.py#226-243), `conversations.list/get`, `keys.list`, `webhooks.get`, and `usage.get`. TTS, STT, write operations, and WebSockets all require a [full](file:///home/ideal140/Desktop/Test/interview_alternative/api/routers/v1.py#48-52)-scope key.

---

## 3. Complete Integration Layout for a 3rd-Party App

### Step 1 — Get an API Key

Sign in at **https://voice.intelligens.app**, go to **Profile & Logs → API Keys**, and generate a key. It will start with `sk_platform_`.

---

### Step 2 — Install & Initialize

```python
pip install voicepilot-sdk[ws]
```

```python
from voicepilot import VoicePilotClient

# The platform URL is the default — no need to pass base_url
client = VoicePilotClient(api_key="sk_platform_your_key_here")
```

---

### Step 3 — Text-to-Speech (TTS)

```python
# Standard: returns base64 WAV string
response = client.tts.create("Welcome to VoicePilot!", voice="anushka")
print(response.audio_base64)   # base64-encoded WAV

# Streaming: save raw audio bytes to disk
with open("output.wav", "wb") as f:
    for chunk in client.tts.stream("Hello from VoicePilot!"):
        f.write(chunk)
```

---

### Step 4 — Speech-to-Text (STT)

```python
result = client.stt.transcribe("path/to/recording.wav")
print(result.transcript)    # "What is the capital of France?"
print(result.confidence)    # 0.98
```

---

### Step 5 — Create & Manage Agents

```python
# Create a custom agent
agent = client.agents.create(
    name="Support Bot",
    system_prompt="You are a friendly customer support agent for Acme Corp."
)
print(agent.id)   # "agent_abc123"

# List all agents
agents = client.agents.list()

# Delete an agent
client.agents.delete(agent.id)
```

---

### Step 6 — Stateless Text Chat (No WebSockets)

```python
# Chat with a saved agent — system prompt is loaded from the platform automatically
response = client.agents.chat(
    agent_id="agent_abc123",
    text="What are your office hours?",
    history=[]  # Pass prior turns here to maintain context
)
print(response.reply_text)     # Agent's text reply
print(response.audio_base64)   # Optional TTS audio of the reply
print(response.history)        # Updated history for next turn
```

---

### Step 7 — Real-Time Voice Conversation (WebSocket)

This is the full voice call flow. The SDK handles the **create-first pattern** automatically.

```python
# pip install voicepilot-sdk[ws]
with client.agents.connect(agent_id="agent_abc123") as session:
    print(f"Conversation ID: {session.conversation_id}")

    # Send user text (from STT or typed input)
    session.send("Tell me about your return policy.")

    # Stream all events from the agent
    for message in session.listen():
        if message.type == "agent.response":
            print(f"Agent ({message.latency_ms}ms): {message.text}")
        elif message.type == "agent.audio":
            # Play message.audio_base64 through speakers
            pass
        elif message.type == "error":
            print(f"Error: {message.error}")
            break
```

#### Using a Browser-Safe Session Token (Frontend Apps)

If you're calling from a browser, never expose your `sk_platform_` key. Exchange it for a short-lived token on your server:

```python
# On your SERVER — exchange permanent key for a 5-minute session token
token = client.sessions.create(expires_in=300)
# Send token.token to your browser client
print(token.token)       # "sess_abc123..."
print(token.expires_at)  # Unix timestamp
```

Then in the browser (JavaScript SDK):
```javascript
import { VoicePilotClient } from 'voicepilot-sdk';

const client = new VoicePilotClient({ apiKey: 'sess_abc123...' });
const session = await client.agents.connect({ agentId: 'agent_abc123' });

session.on('agent.response', (evt) => console.log(evt.text));
session.on('agent.audio', (evt) => playAudio(evt.audio_base64));
session.init(); // Triggers the agent's greeting
```

---

### Step 8 — Webhooks (Post-Call Events)

Register a URL to receive `conversation.ended` events after each call completes:

```python
client.webhooks.register("https://your-app.com/api/voicepilot-events")

# Check what's registered
wh = client.webhooks.get()
print(wh["webhook_url"])

# Remove it
client.webhooks.remove()
```

---

### Step 9 — Key Management (Multi-Tenant Apps)

For multi-tenant applications, issue scoped keys per customer rather than sharing your primary key:

```python
# Create a read-only key for a dashboard integration
read_key = client.keys.create(scope="read", label="analytics-dashboard")

# Create a full-access key for a backend service
full_key = client.keys.create(scope="full", label="backend-service")

# List all keys
all_keys = client.keys.list()

# Revoke a key by prefix
client.keys.revoke("sk_platform_a1b2...")
```

---

### Step 10 — Monitor Usage

```python
stats = client.usage.get()
print(stats)
# {
#   "api_key_prefix": "sk_platform_abc...",
#   "total_requests": 142,
#   "breakdown": {"tts": 80, "stt": 30, "agents": 32},
#   "rate_limit": {"remaining": 858, "limit": 1000, "window": "1h"}
# }
```

---

## 4. Error Handling Reference

```python
from voicepilot.exceptions import (
    AuthenticationError,   # 401 — bad API key
    ValidationError,       # 422/400 — bad input
    RateLimitError,        # 429 — slow down
    APIError,              # 5xx — server error
    ConnectionError,       # Network failure
)

try:
    audio = client.tts.create("Hello!")
except AuthenticationError:
    print("Check your API key")
except RateLimitError as e:
    print(f"Retry after {e.retry_after}s")
except ValidationError as e:
    print(f"Bad input: {e}")
except APIError as e:
    print(f"Server error {e.status_code}")
```

---

## 5. Architecture Diagram

```mermaid
flowchart TD
    A["3rd Party App\n(Your Server)"] -- "sk_platform_ key" --> B["VoicePilotClient"]
    B --> C["client.tts / client.stt"]
    B --> D["client.agents"]
    B --> E["client.sessions.create()"]
    E -- "sess_ token (5 min TTL)" --> F["Browser / Mobile App"]
    F --> G["JS SDK VoicePilotClient\n(sess_ token)"]
    G -- "WebSocket" --> H["wss://openclaw.intelligens.app\n/ws/conversation"]
    D -- "agents.connect()" --> H
    C --> I["https://voice.intelligens.app\n/api/v1/tts | /stt"]
    B --> J["client.webhooks"]
    H -- "conversation.ended" --> J
```
