import os
from dotenv import load_dotenv
from fastapi import FastAPI,Request

from inngest import Inngest


from langfuse import Langfuse
from google import genai
load_dotenv()

# ---------------- SETUP ----------------

# Gemini
client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

# Langfuse
langfuse = Langfuse(
    public_key=os.getenv("LANGFUSE_PUBLIC_KEY"),
    secret_key=os.getenv("LANGFUSE_SECRET_KEY"),
)

# Inngest
inngest = Inngest(app_id="my-app")

app = FastAPI()


@app.post("/api/inngest")
async def inngest_handler(request: Request):
    return await inngest.handle(request)




# ---------------- AGENT 2 (Evaluator) ----------------

@inngest.create_function(
    fn_id="evaluate-answer",
    trigger={"event" :"answer.submitted"}
)
async def evaluate_answer(ctx):
    data = ctx.event.data
    question = data["question"]
    answer = data["answer"]

    prompt = f"""
You are a strict evaluator.

Question: {question}
Answer: {answer}

Give:
1. Score out of 10
2. Short feedback
"""

    response = client.models.generate_content(
        model="gemini-2.0-flash",
        contents=prompt
    )

    result = response.text

    # Langfuse logging
    trace = langfuse.trace(name="evaluation-trace")
    trace.generation(
        name="gemini-eval",
        input=prompt,
        output=result,
        model="gemini-2.0-flash"
    )

    print("\n✅ Evaluation Result:\n", result)

    return {"result": result}

