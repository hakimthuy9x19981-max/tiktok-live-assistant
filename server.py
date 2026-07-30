import asyncio
import time
import json
import os
import sys
import logging
import urllib.request
import urllib.parse
import http.server
import socketserver
import threading
from websockets.server import serve
from TikTokLive import TikTokLiveClient
from TikTokLive.events import ConnectEvent, DisconnectEvent, JoinEvent, GiftEvent, CommentEvent, LikeEvent
from TikTokLive.client.errors import UserOfflineError, InitialCursorMissingError

# Configure logging
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")

connected_websockets = set()
current_tiktok_client = None
current_username = ""

async def broadcast_event(event_data):
    """Gửi sự kiện thời gian thực tới tất cả các client ứng dụng đang kết nối WebSocket"""
    if not connected_websockets:
        return
    message = json.dumps(event_data, ensure_ascii=False)
    await asyncio.gather(*[ws.send(message) for ws in connected_websockets if ws.open], return_exceptions=True)

def translate_to_vietnamese(text):
    """Tự động nhận diện ngôn ngữ và dịch bình luận sang Tiếng Việt bằng Google Translate API"""
    if not text or len(text.strip()) == 0:
        return text, "auto"
    try:
        q = urllib.parse.quote(text)
        url = f"https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=vi&dt=t&q={q}"
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        res = urllib.request.urlopen(req, timeout=3)
        data = json.loads(res.read().decode('utf-8'))
        
        translated_text = data[0][0][0]
        src_lang = data[2] if len(data) > 2 else "auto"
        return translated_text, src_lang
    except Exception as e:
        logging.error(f"Translation error: {e}")
        return text, "unknown"

def start_tiktok_listener(username):
    """Khởi tạo kết nối phòng TikTok Live THẬT với khả năng dịch bình luận thời gian thực"""
    global current_tiktok_client, current_username
    
    if current_tiktok_client:
        try:
            if getattr(current_tiktok_client, 'connected', False):
                current_tiktok_client.stop()
        except Exception as e:
            logging.error(f"Error stopping client: {e}")
            
    current_username = username.strip().lstrip('@')
    logging.info(f"🚀 Bắt đầu kết nối TikTok Live THẬT: @{current_username}")
    
    client = TikTokLiveClient(unique_id=f"@{current_username}")
    current_tiktok_client = client

    @client.on(ConnectEvent)
    async def on_connect(event: ConnectEvent):
        logging.info(f"✅ ĐÃ KẾT NỐI THÀNH CÔNG TỚI PHÒNG LIVE: @{current_username}")
        await broadcast_event({
            "type": "status",
            "connected": True,
            "username": current_username,
            "message": f"Successfully connected to REAL TikTok Live: @{current_username}"
        })

    @client.on(DisconnectEvent)
    async def on_disconnect(event: DisconnectEvent):
        logging.info(f"❌ Đã ngắt kết nối khỏi phòng Live: @{current_username}")
        await broadcast_event({
            "type": "status",
            "connected": False,
            "username": current_username,
            "message": f"Disconnected from TikTok Live room."
        })

    @client.on(JoinEvent)
    async def on_join(event: JoinEvent):
        user = getattr(event, 'user', None)
        if not user:
            return
            
        nickname = getattr(user, 'nickname', '') or getattr(user, 'unique_id', '') or "Viewer"
        unique_id = getattr(user, 'unique_id', '')
        
        logging.info(f"👋 [LIVE JOIN] {nickname} (@{unique_id})")
        await broadcast_event({
            "type": "join",
            "user": {
                "nickname": nickname,
                "uniqueId": unique_id
            }
        })

    @client.on(GiftEvent)
    async def on_gift(event: GiftEvent):
        user = getattr(event, 'user', None)
        gift = getattr(event, 'gift', None)
        if not user or not gift:
            return

        streakable = getattr(gift, 'streakable', False)
        repeat_end = getattr(event, 'repeat_end', True)
        
        if streakable and not repeat_end:
            return

        nickname = getattr(user, 'nickname', '') or getattr(user, 'unique_id', '') or "Viewer"
        unique_id = getattr(user, 'unique_id', '')
        gift_name = getattr(gift, 'name', '') or "Gift"
        gift_count = getattr(event, 'repeat_count', 1) or getattr(gift, 'count', 1)
        
        logging.info(f"🎁 [LIVE GIFT] {nickname} sent {gift_name} x{gift_count}")
        await broadcast_event({
            "type": "gift",
            "user": {
                "nickname": nickname,
                "uniqueId": unique_id
            },
            "giftName": gift_name,
            "count": gift_count
        })

    client._recent_comments = {}

    @client.on(CommentEvent)
    async def on_comment(event: CommentEvent):
        """Bắt sự kiện BÌNH LUẬN THẬT và TỰ ĐỘNG DỊCH SANG TIẾNG VIỆT 100%"""
        try:
            user = getattr(event, 'user', None)
            comment_text = getattr(event, 'comment', '')
            if not user or not comment_text:
                return

            nickname = getattr(user, 'nickname', '') or getattr(user, 'unique_id', '') or "Viewer"
            unique_id = getattr(user, 'unique_id', '')

            # Lọc chống trùng lặp bình luận gửi liên tiếp trong 3 giây
            comment_key = f"{unique_id}:{comment_text}"
            now_time = time.time()
            
            # Xóa các bình luận cũ hơn 3 giây
            client._recent_comments = {k: v for k, v in client._recent_comments.items() if now_time - v < 3.0}
            if comment_key in client._recent_comments:
                return
            client._recent_comments[comment_key] = now_time

            # Dịch bình luận sang Tiếng Việt asynchronously
            loop = asyncio.get_event_loop()
            translated_text, src_lang = await loop.run_in_executor(None, translate_to_vietnamese, comment_text)

            logging.info(f"💬 [LIVE CHAT] {nickname}: {comment_text} -> (VI: {translated_text}) [{src_lang}]")
            await broadcast_event({
                "type": "comment",
                "user": {
                    "nickname": nickname,
                    "uniqueId": unique_id
                },
                "comment": comment_text,
                "translated": translated_text,
                "lang": src_lang
            })
        except Exception as err:
            logging.error(f"Error in on_comment: {err}")

    async def run_client():
        try:
            await client.start()
        except UserOfflineError:
            msg = f"❌ User @{current_username} is currently OFFLINE! Please check a live stream channel."
            logging.warning(msg)
            await broadcast_event({
                "type": "status",
                "connected": False,
                "error": True,
                "message": msg
            })
        except Exception as e:
            msg = f"❌ Connection Error for @{current_username}: {str(e)}"
            logging.error(msg)
            await broadcast_event({
                "type": "status",
                "connected": False,
                "error": True,
                "message": msg
            })

    loop = asyncio.get_event_loop()
    loop.create_task(run_client())

async def websocket_handler(websocket, path=None):
    connected_websockets.add(websocket)
    logging.info("📱 Client app connected to WebSocket")
    
    try:
        async for message in websocket:
            try:
                data = json.loads(message)
                action = data.get("action")
                
                if action == "connect":
                    username = data.get("username")
                    if username:
                        start_tiktok_listener(username)
                elif action == "disconnect":
                    global current_tiktok_client
                    if current_tiktok_client:
                        try:
                            current_tiktok_client.stop()
                        except Exception as e:
                            logging.error(f"Error stopping client: {e}")
                    await broadcast_event({
                        "type": "status",
                        "connected": False,
                        "message": "Disconnected."
                    })
            except Exception as e:
                logging.error(f"Error handling websocket message: {e}")
    finally:
        connected_websockets.remove(websocket)
        logging.info("📱 Client app disconnected from WebSocket")

def run_http_server(port=8080):
    web_dir = os.path.dirname(os.path.abspath(__file__))
    os.chdir(web_dir)
    
    class Handler(http.server.SimpleHTTPRequestHandler):
        def end_headers(self):
            self.send_header('Cache-Control', 'no-cache, no-store, must-revalidate')
            self.send_header('Pragma', 'no-cache')
            self.send_header('Expires', '0')
            super().end_headers()

        def log_message(self, format, *args):
            pass
            
    with socketserver.TCPServer(("", port), Handler) as httpd:
        logging.info(f"🌐 HTTP Web Server running on port 8080")
        httpd.serve_forever()

async def main():
    http_thread = threading.Thread(target=run_http_server, args=(8080,), daemon=True)
    http_thread.start()
    
    async with serve(websocket_handler, "0.0.0.0", 8081):
        logging.info("⚡ WebSocket Live Server running on port 8081")
        await asyncio.Future()

if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        logging.info("Server stopped.")
