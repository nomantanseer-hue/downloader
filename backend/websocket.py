from fastapi import WebSocket
from typing import List, Dict
import json
import logging

logger = logging.getLogger("uvicorn")

class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)
        logger.info(f"Client connected. Active connections: {len(self.active_connections)}")

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)
        logger.info(f"Client disconnected. Active connections: {len(self.active_connections)}")

    async def broadcast(self, message: dict):
        # We need to send json messages
        payload = json.dumps(message)
        disconnected = []
        for connection in self.active_connections:
            try:
                await connection.send_text(payload)
            except Exception as e:
                logger.error(f"Error sending message to client: {e}")
                disconnected.append(connection)
        
        for connection in disconnected:
            self.disconnect(connection)

manager = ConnectionManager()

async def send_progress_update(download_id: str, percent: float, speed: str, eta: str, status: str, downloaded_bytes: int = 0, total_bytes: int = 0):
    await manager.broadcast({
        "type": "progress",
        "download_id": download_id,
        "percent": percent,
        "speed": speed,
        "eta": eta,
        "status": status,
        "downloaded_bytes": downloaded_bytes,
        "total_bytes": total_bytes
    })
