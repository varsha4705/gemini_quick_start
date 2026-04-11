import os
import time
from dotenv import load_dotenv
from langfuse import Langfuse
from google import genai
from google.genai.errors import ServerError

# Load env
load_dotenv()

# Gemini client
client = genai.Client(
    api_key=os.getenv("GEMINI_API_KEY")
)

# Langfuse
langfuse = Langfuse(
    public_key=os.getenv("LANGFUSE_PUBLIC_KEY"),
    secret_key=os.getenv("LANGFUSE_SECRET_KEY"),
    host="https://cloud.langfuse.com"
)


# 🔹 SAFE GENERATION FUNCTION
def generate_with_retry(prompt):
    models_to_try = [
    "gemini-3-flash-preview"      # fallback
    ]

    for model_name in models_to_try:
        for attempt in range(3):  # retry 3 times
            try:
                response = client.models.generate_content(
                    model=model_name,
                    contents=prompt
                )
                return response.text

            except ServerError as e:
                print(f"⚠️ {model_name} failed (attempt {attempt+1}):", e)
                time.sleep(2)

    return "❌ Failed: All models unavailable. Try again later."


# 🔹 MAIN FUNCTION
def score_answer(question, answer):
    prompt = f"""
Question: {question}
Answer: {answer}
Give a score out of 10 and feedback.
"""

    result = generate_with_retry(prompt)

    # Langfuse logging (safe)
    try:
        trace_id = langfuse.create_trace_id()

        langfuse.log(
            trace_id=trace_id,
            name="answer-evaluation",
            input=prompt,
            output=result
        )
    except Exception as e:
        print("Langfuse error:", e)

    return result


# 🔹 TEST
if __name__ == "__main__":
    print("🚀 Running...\n")

    question = "What is an Operating System?"
    answer = "It manages hardware and software resources."

    result = score_answer(question, answer)

    print("\n✅ RESULT:\n")
    print(result)