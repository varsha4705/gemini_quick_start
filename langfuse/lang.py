import os
from dotenv import load_dotenv

# Load env first
load_dotenv()

# Instrument BEFORE Gemini usage
from openinference.instrumentation.google_genai import GoogleGenAIInstrumentor
GoogleGenAIInstrumentor().instrument()

# Imports
from langfuse import observe, propagate_attributes, get_client
from google import genai
import time
time.sleep(30)

# Initialize Langfuse (FIXED)
from langfuse import Langfuse
langfuse = Langfuse(
    public_key=os.getenv("LANGFUSE_PUBLIC_KEY"),
    secret_key=os.getenv("LANGFUSE_SECRET_KEY"),
    host=os.getenv("LANGFUSE_BASE_URL")
)

# Initialize Gemini (FIXED)
client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

# Chat memory
chat_history = []

@observe()
def chat(user_message: str, user_id: str, session_id: str):
    with propagate_attributes(
        user_id=user_id,
        session_id=session_id,
        tags=["chat", "gemini"],
        metadata={"model": "gemini-2.5-flash"}
    ):
        chat_history.append({"role": "user", "parts": [{"text": user_message}]})

        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=chat_history,
        )

        reply = response.text
        chat_history.append({"role": "model", "parts": [{"text": reply}]})

        return reply

# Run
print(chat("Hello! What can you help me with?", user_id="user_123", session_id="sess_abc"))
print(chat("Tell me about LLM observability", user_id="user_123", session_id="sess_abc"))

# Flush traces
langfuse.flush()