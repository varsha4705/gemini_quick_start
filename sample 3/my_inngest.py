import inngest

print("Checking Inngest version and symbols...")
print(f"Version: {inngest.__version__ if hasattr(inngest, '__version__') else 'unknown'}")

try:
    print(f"TriggerEvent: {inngest.TriggerEvent}")
except AttributeError:
    print("TriggerEvent not found in inngest")

try:
    print(f"trigger_event: {inngest.trigger_event}")
except AttributeError:
    print("trigger_event not found in inngest")
