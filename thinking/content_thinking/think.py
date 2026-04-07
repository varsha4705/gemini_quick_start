from google import genai
from google.genai import types
from dotenv import load_dotenv
import os
import time
time.sleep(60)
load_dotenv()
client = genai.Client(api_key=os.getenv("GEMINI_APIKEY"))
prompt = "Explain the concept of Occam's Razor and provide a simple, everyday example."
response = client.models.generate_content(
    model="gemini-3-flash-preview",
    contents=prompt,
    config=types.GenerateContentConfig(
        thinking_config=types.ThinkingConfig(
            thinking_level="low"
        )
    )
)

print(response.text)