from google import genai
from google.genai import types
from dotenv import load_dotenv
import os
load_dotenv()

client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

getWeather = {
    "name": "getWeather",
    "description": "Gets the weather for a requested city.",
    "parameters": {
        "type": "object",
        "properties": {
            "city": {
                "type": "string",
                "description": "The city and state, e.g. Utqiaġvik, Alaska",
            },
        },
        "required": ["city"],
    },
}

# First call to get the function call
response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents="What is the northernmost city in the United States? What's the weather like there today?",
    config=types.GenerateContentConfig(
        tools=[
            types.Tool(
                google_search=types.GoogleSearch(),  # Built-in tool
                function_declarations=[getWeather]   # Custom tool
            ),
        ],
    ),
)

# Find the function call in the response
function_call = None
for part in response.candidates[0].content.parts:
    if part.function_call:
        function_call = part.function_call
        break

if not function_call:
    print("Error: No function call found in the model response.")
    # If no function call, maybe it just answered directly using search
    if response.text:
        print(f"Model Response: {response.text}")
    exit()

# Setup history with the tool response
history = [
    types.Content(
        role="user",
        parts=[types.Part(text="What is the northernmost city in the United States? What's the weather like there today?")]
    ),
    response.candidates[0].content,
    types.Content(
        role="tool",
        parts=[types.Part(
            function_response=types.FunctionResponse(
                name="getWeather",
                response={"response": "Very cold. 22 degrees Fahrenheit."},
                id=function_call.id if hasattr(function_call, 'id') else None
            )
        )]
    )
]

# Second call to get the final natural language answer
response_2 = client.models.generate_content(
    model="gemini-1.5-flash",
    contents=history,
    config=types.GenerateContentConfig(
        tools=[
            types.Tool(
                google_search=types.GoogleSearch(),
                function_declarations=[getWeather]
            ),
        ],
    ),
)

if response_2.text:
    print(response_2.text)
else:
    print("Final response parts:")
    for part in response_2.candidates[0].content.parts:
        print(part)