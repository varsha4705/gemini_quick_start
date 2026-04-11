from google import genai
from google.genai import types
from PIL import Image
from dotenv import load_dotenv
import os

load_dotenv()

client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

prompt = ("A cute cartoon girl with big sparkling eyes, soft pastel colors, long flowing hair, wearing a casual outfit, smiling happily, in a bright and cheerful background, Pixar-style, highly detailed, 4K")
response = client.models.generate_content(
    model="nano banana 2-image-",
    contents=[prompt],
)

for part in response.parts:
    if part.text is not None:
        print(part.text)
    elif part.inline_data is not None:
        image = part.as_image()
        image.save("generated_image.png")