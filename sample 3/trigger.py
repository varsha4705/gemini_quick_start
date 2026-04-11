import requests

requests.post(
    "http://localhost:8288/e/app/feedback.received",
    json={
        "data": {
            "feedback": "The app is very slow and buggy"
        }
    },
)