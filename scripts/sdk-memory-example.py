"""Run the slide example against an isolated Mock API."""
import json
import threading
from metagraph_sdk import MetagraphClient, MemoryKind, MemoryScope
from metagraph_sdk.mock import make_server

with make_server("127.0.0.1", 0) as server:
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        client = MetagraphClient(f"http://127.0.0.1:{server.server_port}")
        scope = MemoryScope("planner", "demo-user", "demo-session", "demo-task")
        saved = client.put_memory(scope, MemoryKind.SEMANTIC, "Итоги двух проверок", key="demo-01-fact")
        items = client.search_memory(scope, memory_kind=MemoryKind.SEMANTIC)
        assert len(items) == 1 and items[0].id == saved.id
        assert items[0].content == "Итоги двух проверок"
        print(json.dumps({"content": items[0].content, "id": items[0].id, "revision": items[0].revision}, ensure_ascii=False))
    finally:
        server.shutdown()
        thread.join()
