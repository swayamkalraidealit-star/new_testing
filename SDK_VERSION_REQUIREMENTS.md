# VoicePilot SDK Version Requirements

## Current Configuration

### Frontend (JavaScript/npm)
- **Package**: `@voicepilot/sdk`
- **Version**: `0.1.17`
- **Reason**: Latest stability fixes for STT WebSocket lifecycle.

### Backend (Python/pip)
- **Package**: `voicepilot-sdk`
- **Required Version**: `0.1.5`
- **Installation**: 
  ```bash
  pip install voicepilot-sdk==0.1.5
  ```

## Why These Versions?

### Benefits of Version 0.1.17 (npm) / 0.1.5 (pip)
1. ✅ **Latest Fixes (0.1.17):** Further improvements to WebSocket reconnection and STT buffering.
2. ✅ **STT Resilience (0.1.16):** Automatic STT WebSocket reconnection on drops.
3. ✅ **Zero Latency (0.1.15):** STT WebSocket opens immediately to prevent missing first words.
4. ✅ **STT Stability (0.1.13):** Fixed WebSocket re-use bug and transcript memory leaks.

## Backend Update Instructions

If you have access to the backend server, update the Python SDK:

```bash
# Uninstall current version
pip uninstall voicepilot-sdk

# Install version 1.1
pip install voicepilot-sdk==1.1

# Verify installation
pip show voicepilot-sdk
```

## Testing After Update

1. Restart backend server
2. Restart frontend dev server (`npm run dev`)
3. Test voice input - should work immediately with browser STT
4. Test manual text input - should always work
5. Check console for any WebSocket errors

## Notes

- Frontend uses browser's Web Speech API for STT (fallback)
- Backend should handle basic WebSocket messaging
- No complex VAD/barge-in logic needed
- Simpler = more reliable
