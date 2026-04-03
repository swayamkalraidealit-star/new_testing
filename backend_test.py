import time
import os
from voicepilot import VoicePilotClient

def main():
    # Load API key from environment or use a placeholder
    api_key = os.getenv("VOICEPILOT_API_KEY", "sk_platform_your_key_here")
    agent_id = os.getenv("VOICEPILOT_AGENT_ID", "agent_xyz123")

    print(f"--- VoicePilot SDK v1.1 Execution Example ---")
    print(f"Connecting to Agent: {agent_id}")

    try:
        client = VoicePilotClient(api_key=api_key, base_url="https://voice.intelligens.app")
        
        # 1. Demonstrate TTS streaming (New in v1.1 internal builds)
        print("\n1. Testing TTS Stream...")
        with open("test_greeting.wav", "wb") as f:
            for chunk in client.tts.stream("Hello! I am your VoicePilot assistant. How can I help you today?"):
                f.write(chunk)
        print("TTS Stream saved to 'test_greeting.wav'")

        # 2. Demonstrate Real-Time Conversation (Full-Duplex)
        print("\n2. Connecting to Real-Time Session...")
        # Note: In a real backend, this would often be used to bridge
        # telephony (Twilio/Vonage) or for custom hardware integrations.
        with client.agents.connect(agent_id=agent_id) as session:
            print(f"Session established! Conversation ID: {session.conversation_id}")
            
            # Simulate a user message
            print("Sending user message: 'What is your name?'")
            session.send("What is your name?")
            
            # Listen for agent responses
            print("Listening for agent response...")
            for message in session.listen(timeout_seconds=10):
                if message.type == "agent.response":
                    print(f"Agent Response: {message.text}")
                    print(f"Latency: {message.latency_ms}ms")
                    break
                elif message.type == "error":
                    print(f"Error: {message.error}")
                    break
            
            print("\n3. Testing Interruption (Barge-in)...")
            # Simulate high-fidelity barge-in
            session.send("Actually, never mind about my name.")
            print("Sent barge-in message.")
            
    except Exception as e:
        print(f"Error during execution: {e}")

if __name__ == "__main__":
    main()
