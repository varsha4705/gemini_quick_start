import os
from dotenv import load_dotenv
from inngest import Inngest
from langfuse import Langfuse
from google import genai
from google.genai import types

load_dotenv()

# Initialize services
inngest = Inngest(app_id="feedback-app")

langfuse = Langfuse(
    public_key=os.getenv("LANGFUSE_PUBLIC_KEY"),
    secret_key=os.getenv("LANGFUSE_SECRET_KEY"),
)

client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

# 🔥 Inngest Function
@inngest.create_function(
    fn_id="analyze-feedback",
    trigger={"event": "app/feedback.received"},
)
def analyze_feedback(ctx):
    feedback = ctx["event"]["data"]["feedback"]

    # 🔍 Langfuse Trace Start
    trace = langfuse.trace(name="feedback-analysis")

    # 🤖 Call LLM
    response = client.model.generate_content(
        model="gemini-3-flash-preview",
        contents=[
            {"role": "user", "content": f"Analyze sentiment: {feedback}"}
        ],
    )

    result = response.choices[0].message.content

    # 📊 Log in Langfuse
    trace.span(
        name="llm-call",
        input=feedback,
        output=result,
    )

    return {"result": result}
