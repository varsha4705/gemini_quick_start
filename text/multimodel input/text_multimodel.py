from PIL import Image
from google import genai
from dotenv  import load_dotenv
import os  
import requests
from io import BytesIO

load_dotenv()
client = genai.Client()

url = "https://images.unsplash.com/photo-1530092285049-1c42085fd395?fm=jpg&q=60&w=3000&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8c3VtbWVyJTIwZmxvd2Vyc3xlbnwwfHwwfHx8MA%3D%3D.jpg"
image_response = requests.get(url)
image = Image.open(BytesIO(image_response.content))
response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents=[image, "what is that  image "]
)
print(response.text)