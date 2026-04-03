from PIL import Image
from google import genai
from dotenv import load_dotenv
import os
load_dotenv()
client = genai.Client(api_key=os.getenv("GEMINI_APIKEY"))

image = Image.open("C:\\Users\\Dell\\Desktop\\flowers.png")
response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents=[image, "Tell me about this flowers"]
)
print(response.text)