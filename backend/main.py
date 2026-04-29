from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
import database as db
import llm_service
from typing import Optional

app = FastAPI(title="Local IA Assistant API")

# Setup CORS to allow React frontend to communicate with FastAPI
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # For production, change to specific origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["X-Session-Id"],
)

@app.on_event("startup")
def startup_event():
    db.init_db()

class ChatRequest(BaseModel):
    message: str
    session_id: Optional[str] = None
    model: str = "llama3.2"

@app.post("/api/chat")
async def chat(request: ChatRequest):
    session_id = request.session_id
    
    if not session_id:
        session_id = db.create_session()
        
    # Salvar mensagem do usuário
    db.add_message(session_id, "user", request.message)
    
    # Recuperar histórico para enviar ao modelo
    messages_db = db.get_messages(session_id)
    # Formatar para o Ollama
    messages_ollama = [{"role": m["role"], "content": m["content"]} for m in messages_db]
    
    async def generate():
        full_response = ""
        for chunk in llm_service.chat_stream(messages_ollama, request.model):
            full_response += chunk
            yield chunk
        
        # Após o stream finalizar, salva a resposta do assistente no banco
        db.add_message(session_id, "assistant", full_response)
        
    # Aqui retornamos não apenas o stream, mas o session_id nos headers ou podemos fazer SSE
    # Para simplicidade, vamos retornar SSE ou um JSON inicial?
    # Se usarmos StreamingResponse diretamente, o cliente precisa saber o session_id.
    # Uma abordagem melhor: se session_id não existir, criar uma rota apenas para criar sessão, ou usar custom headers.
    return StreamingResponse(generate(), media_type="text/plain", headers={"X-Session-Id": session_id})


@app.get("/api/sessions")
def get_sessions():
    return db.get_sessions()

@app.post("/api/sessions")
def create_session():
    session_id = db.create_session("Nova Conversa")
    return {"id": session_id}

@app.get("/api/sessions/{session_id}")
def get_session_details(session_id: str):
    session = db.get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    messages = db.get_messages(session_id)
    return {"session": session, "messages": messages}

@app.delete("/api/sessions/{session_id}")
def delete_session(session_id: str):
    db.delete_session(session_id)
    return {"status": "success"}

class RenameRequest(BaseModel):
    title: str

@app.put("/api/sessions/{session_id}/rename")
def rename_session(session_id: str, request: RenameRequest):
    db.rename_session(session_id, request.title)
    return {"status": "success"}

class PinRequest(BaseModel):
    is_pinned: bool

@app.put("/api/sessions/{session_id}/pin")
def pin_session(session_id: str, request: PinRequest):
    db.toggle_pin_session(session_id, request.is_pinned)
    return {"status": "success"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
