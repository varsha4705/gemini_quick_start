
from dotenv import load_dotenv
from langfuse import get_client

load_dotenv()

langfuse = get_client()

assert langfuse.auth_check(), "Langfuse auth failed – check your keys!"
print("Langfuse connected successfully!")
print("Auth:", langfuse.auth_check())