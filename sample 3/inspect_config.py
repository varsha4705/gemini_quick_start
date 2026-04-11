import inngest
from inngest._internal import server_lib

print("Inspecting FunctionConfig...")
try:
    # Try to see what FunctionConfig expects
    config = server_lib.FunctionConfig(
        id="test",
        name="test",
        triggers=[inngest.TriggerEvent(event="test")]
    )
    print("FunctionConfig initialized successfully with triggers list")
except Exception as e:
    print(f"FunctionConfig failed with triggers list: {e}")

try:
    # Try singular trigger (internally it might be converted)
    from inngest._internal import function
    # Create a dummy client and function to see how it gets config
    client = inngest.Inngest(app_id="test")
    @client.create_function(fn_id="test", trigger=inngest.TriggerEvent(event="test"))
    async def handler(ctx): pass
    
    config = handler.get_config("http://localhost")
    print("Handler get_config successful")
    print(f"Triggers in config: {config.triggers}")
except Exception as e:
    print(f"Handler get_config failed: {e}")
