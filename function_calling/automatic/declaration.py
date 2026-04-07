from google import genai
from google.genai import types
from dotenv import load_dotenv
import os
load_dotenv()

def multiply(a: float, b: float):
    """Returns a * b."""
    return a * b

client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))
fn_decl = types.FunctionDeclaration.from_callable(callable=multiply, client=client)

# to_json_dict() provides a clean JSON representation.
print(fn_decl.to_json_dict())