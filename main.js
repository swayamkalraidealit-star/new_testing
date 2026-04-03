import { VoicePilotClient } from '@voicepilot/sdk';

let client = null;
let currentSession = null;
let lastAgentMessage = "";
let isAgentSpeaking = false;

const apiKeyInput = document.getElementById('apiKey');
const agentIdInput = document.getElementById('agentId');
const btnConnect = document.getElementById('btnConnect');
const btnDisconnect = document.getElementById('btnDisconnect');
const chatContainer = document.getElementById('chatContainer');
const statusDot = document.getElementById('statusDot');
const statusText = document.getElementById('statusText');
const latencyBadge = document.getElementById('latencyBadge');
const micStatusArea = document.getElementById('micStatusArea');
const manualInput = document.getElementById('manualInput');
const btnSendManual = document.getElementById('btnSendManual');

function appendMessage(text, isUser = false) {
  const welcome = chatContainer.querySelector('.welcome-message');
  if (welcome) welcome.remove();

  const el = document.createElement('div');
  el.className = `message ${isUser ? 'message-user' : 'message-agent'}`;
  el.textContent = text;

  chatContainer.appendChild(el);
  chatContainer.scrollTop = chatContainer.scrollHeight;
  return el;
}

// SDK Server-Side STT Integration
// The webkitSpeechRecognition has been removed to use VoicePilot's high-fidelity STT.

function updateStatus(status) {
  if (status === 'connected') {
    statusDot.classList.add('connected');
    statusText.textContent = 'Connected (SDK Server STT)';
    btnConnect.disabled = true;
    btnDisconnect.disabled = false;
    micStatusArea.style.display = 'flex';
  } else if (status === 'disconnected') {
    statusDot.classList.remove('connected');
    statusText.textContent = 'Disconnected';
    btnConnect.disabled = false;
    btnDisconnect.disabled = true;
    micStatusArea.style.display = 'none';
    latencyBadge.textContent = '0ms';
    manualInput.disabled = true;
    btnSendManual.disabled = true;
  } else if (status === 'connecting') {
    statusText.textContent = 'Connecting...';
    btnConnect.disabled = true;
  }
}

window.connectCall = async () => {
  const apiKey = apiKeyInput.value.trim();
  const agentId = agentIdInput.value.trim();

  if (!apiKey || !agentId) {
    alert("Please provide both API Key/Session Token and Agent ID.");
    return;
  }

  // Determine if we're using a Session Token (sess_...) or Platform Key (sk_platform_...)
  const useSessionToken = apiKey.startsWith('sess_');

  updateStatus('connecting');

  try {
    client = new VoicePilotClient({
      apiKey,
      baseUrl: 'https://voice.intelligens.app/api/v1'
    });
    currentSession = await client.agents.connect({ 
      agentId,
      useSessionToken // SDK will handle the exchange if it's a platform key and this is true, 
                      // or just use it if it's already a session token.
    });

    // Autonomous Mode: The SDK handles microphone and speaker automatically.

    // Handle User Transcripts from SDK Server side
    currentSession.on('user.speaking_start', (evt) => {
      const isSmart = evt.smart; // New in v1.1.0
      console.log(`DEBUG: User started speaking (VAD triggered${isSmart ? ', Smart Filtered' : ''})`);
      
      statusText.textContent = isSmart ? 'Connected (User Speaking...)' : 'Connected (Noise/Filler detected)';
      statusDot.classList.add('pulse');
      if (isSmart) statusDot.style.boxShadow = '0 0 15px rgba(59, 130, 246, 0.8)';

      // Dim the last agent message instantly for visual barge-in feedback if it's a smart trigger
      const messages = chatContainer.querySelectorAll('.message-agent');
      if (messages.length > 0 && isAgentSpeaking && isSmart) {
        const lastMessage = messages[messages.length - 1];
        lastMessage.style.opacity = '0.5';
        lastMessage.insertAdjacentHTML('beforeend', ' <span class="barge-in-label">(Interrupted)</span>');
      }
    });

    currentSession.on('user.speaking_stop', (evt) => {
      console.log('DEBUG: User stopped speaking (VAD completed)');
      statusText.textContent = 'Connected (SDK Server STT)';
      statusDot.classList.remove('pulse');
      statusDot.style.boxShadow = '';
    });

    currentSession.on('user.transcript', (evt) => {
      console.log('DEBUG: Transcript received:', evt.text, 'Final:', evt.is_final);
      if (evt.text && evt.is_final) {
        appendMessage(evt.text, true);
      }
    });

    currentSession.on('agent.response', (evt) => {
      if (evt.latency_ms) {
        latencyBadge.textContent = `${evt.latency_ms}ms`;
      }
      const text = evt.text || evt.message || "Agent speaking...";
      lastAgentMessage = text;
      appendMessage(text, false);
    });

    currentSession.on('agent.audio', (evt) => {
      // In Autonomous Mode, the SDK plays audio automatically.
      // We use this event only for UI state/animations.
      isAgentSpeaking = true;
    });

    currentSession.on('agent.speaking_end', (evt) => {
      isAgentSpeaking = false;
      statusText.textContent = 'Connected (SDK Server STT)';
      statusDot.classList.remove('pulse');
    });

    currentSession.on('agent.stopped', (evt) => {
      isAgentSpeaking = false;
      const messages = chatContainer.querySelectorAll('.message-agent');
      if (messages.length > 0) {
        const lastMessage = messages[messages.length - 1];
        lastMessage.style.textDecoration = 'line-through';
        lastMessage.style.opacity = '0.5';
      }
    });

    // Link UI Mute toggle to SDK
    const muteCheckbox = document.getElementById('muteWhileSpeaking');
    if (muteCheckbox) {
      currentSession.setMuteDuringPlayback(muteCheckbox.checked);
      muteCheckbox.onchange = (e) => {
        currentSession.setMuteDuringPlayback(e.target.checked);
      };
    }

    currentSession.on('error', (evt) => {
      console.error('Session error:', evt);
      const errMsg = evt.error || evt.message || JSON.stringify(evt);
      appendMessage(`Error: ${errMsg}`, false);
      window.disconnectCall();
    });

    currentSession.on('conversation.ended', () => {
      appendMessage("Conversation ended by server.");
      window.disconnectCall();
    });

    currentSession.init();
    await currentSession.startListening({ 
      debug: true,
      silenceTimeoutMs: 800,
      minSpeechDurationMs: 250, // Added for v1.1 stability
      adaptiveThresholdOffset: 6 // Re-tuned for v1.1 autonomous mode
    });
    updateStatus('connected');
    manualInput.disabled = false;
    btnSendManual.disabled = false;

  } catch (err) {
    console.error(err);
    alert(`Failed to connect: ${err.message || err}`);
    updateStatus('disconnected');
    currentSession = null;
  }
};

window.disconnectCall = () => {
  if (currentSession) {
    try {
      currentSession.close();
    } catch (e) { }
    currentSession = null;
  }
  isAgentSpeaking = false;
  updateStatus('disconnected');
  appendMessage("Session terminated.", false);
};

window.sendManualText = () => {
  if (!currentSession) return;
  const text = manualInput.value.trim();
  if (!text) return;
  
  appendMessage(text, true);
  currentSession.send(text);
  manualInput.value = '';
};

manualInput?.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') window.sendManualText();
});


