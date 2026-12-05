import asyncio
import json
from datetime import datetime
from typing import AsyncGenerator


class EventBus:
    """In-memory pub/sub for real-time SSE updates to Command Centre & Kiosk."""

    def __init__(self) -> None:
        self._subscribers: list[asyncio.Queue] = []

    def subscribe(self) -> asyncio.Queue:
        q: asyncio.Queue = asyncio.Queue(maxsize=100)
        self._subscribers.append(q)
        return q

    def unsubscribe(self, q: asyncio.Queue) -> None:
        if q in self._subscribers:
            self._subscribers.remove(q)

    async def publish(self, event_type: str, payload: dict) -> None:
        event = {
            "type": event_type,
            "timestamp": datetime.utcnow().isoformat() + "Z",
            "data": payload,
        }
        for q in list(self._subscribers):
            if q.full():
                try:
                    q.get_nowait()
                except asyncio.QueueEmpty:
                    pass
            await q.put(event)

    async def stream(self) -> AsyncGenerator[str, None]:
        q = self.subscribe()
        try:
            yield f"data: {json.dumps({'type': 'CONNECTED', 'timestamp': datetime.utcnow().isoformat() + 'Z'})}\n\n"
            while True:
                try:
                    item = await asyncio.wait_for(q.get(), timeout=15.0)
                    yield f"data: {json.dumps(item)}\n\n"
                except asyncio.TimeoutError:
                    yield f"data: {json.dumps({'type': 'HEARTBEAT', 'timestamp': datetime.utcnow().isoformat() + 'Z'})}\n\n"
        finally:
            self.unsubscribe(q)


event_bus = EventBus()
