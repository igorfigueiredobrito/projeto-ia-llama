import requests
import json

OLLAMA_API_URL = "http://localhost:11434/api/chat"
DEFAULT_MODEL = "llama3.2" # You can change this to "llama3" or "llama3:8b" depending on what you download

def chat_stream(messages, model=DEFAULT_MODEL):
    """
    Sends a request to Ollama and yields the response in chunks (streaming).
    Messages should be a list of dicts: [{"role": "user", "content": "hello"}]
    """
    payload = {
        "model": model,
        "messages": messages,
        "stream": True
    }
    
    try:
        with requests.post(OLLAMA_API_URL, json=payload, stream=True) as response:
            response.raise_for_status()
            for line in response.iter_lines():
                if line:
                    decoded_line = line.decode('utf-8')
                    data = json.loads(decoded_line)
                    if "message" in data and "content" in data["message"]:
                        yield data["message"]["content"]
    except requests.exceptions.RequestException as e:
        yield f"\n[Erro de conexão com o Ollama: {str(e)}. Certifique-se de que o Ollama está rodando e o modelo '{model}' está instalado via 'ollama run {model}']"
