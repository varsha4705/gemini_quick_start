from fastapi import FastAPI,Request
from dotenv import load_dotenv
import os
from inngest import Inngest

from inngest.fast_api import serve
from langfuse import Langfuse

# Load env variables
load_dotenv()

# Initialize Flask
app = FastAPI()

# ✅ Initialize Inngest client
inngest = Inngest(
    app_id="my-app",
    event_key=os.getenv("INNGEST_EVENT_KEY")
)

# ✅ Initialize Langfuse
langfuse = Langfuse(
    public_key=os.getenv("LANGFUSE_PUBLIC_KEY"),
    secret_key=os.getenv("LANGFUSE_SECRET_KEY"),
    host=os.getenv("LANGFUSE_BASE_URL")
)

# ✅ Inngest Function
@inngest.create_function(
    fn_id="hello-world",
    trigger={"event": "app/hello"}
)
def hello_world(ctx):
    data = ctx.event.data or {}

    name = data.get("name", "User")

    # 🔍 Start Langfuse trace
    trace = langfuse.trace(
        name="hello-world-function",
        input=data
    )

    try:
        # Simulate work
        result = f"Hello {name}!"

        # Log output
        trace.update(output=result)

        return {"message": result}

    except Exception as e:
        trace.update(output=str(e))
        raise e


# ✅ Inngest endpoint
@app.post("/api/inngest")
async def inngest_endpoint(request: Request):
    return await serve(inngest, request)


# ✅ Trigger route
@app.get("/trigger")
def trigger():
    inngest.send({
        "name": "app/hello",
        "data": {"name": "Beginner"}
    })

    return ({"status": "Event sent"})


# Run app
if __name__ == "__main__":
    app.run(port=3000, debug=True)