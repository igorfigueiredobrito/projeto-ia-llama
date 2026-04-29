# LLaMA On-Premise Chat 🦙✨

Um assistente de Inteligência Artificial 100% local (On-Premise) rodando no seu próprio hardware. Este projeto oferece uma interface premium e minimalista, inspirada nas ferramentas mais avançadas do mercado (Apple Intelligence e Google Gemini), garantindo que seus dados nunca saiam da sua máquina.

## 🚀 Funcionalidades

- **100% Privado e Local:** Utiliza o Ollama para rodar modelos LLaMA nativamente no seu Mac/PC.
- **Interface Premium:** Design moderno com Dark Mode, Glassmorphism e animações suaves.
- **Histórico Persistente:** Todas as suas conversas são salvas em um banco de dados SQLite local.
- **Respostas em Tempo Real (Streaming):** O texto é exibido letra por letra à medida que a IA pensa, proporcionando uma experiência instantânea.
- **Gestão de Chats:** Renomeie, exclua e fixe (pin) suas conversas favoritas no topo da lista.
- **Suporte a Markdown:** Formatação rica e blocos de código com destaque de sintaxe.

## 🏗️ Arquitetura

O projeto é dividido em dois módulos principais:

1. **Frontend (`/frontend`)**: Desenvolvido em **React + Vite**. Responsável pela interface fluida, gerenciamento de estado e requisições HTTP/Streaming para o backend.
2. **Backend (`/backend`)**: Desenvolvido em **Python + FastAPI**. Atua como uma ponte entre o frontend e a inteligência artificial (Ollama), além de gerenciar o banco de dados **SQLite**.

---

## 💻 Como Rodar o Projeto

Para rodar este projeto, você precisará abrir 3 abas separadas no seu terminal.

### Passo 1: Iniciar o Motor da IA (Ollama)
O aplicativo Ollama deve estar instalado no seu computador. (Baixe em [ollama.com](https://ollama.com/)).
No primeiro terminal, inicie o modelo:
```bash
ollama run llama3.2
```

### Passo 2: Iniciar a API Backend (Python)
No segundo terminal, ative o ambiente virtual e inicie o servidor FastAPI:
```bash
cd backend
source venv/bin/activate
# Se for a primeira vez, instale as dependências: pip install -r requirements.txt
uvicorn main:app --reload
```
A API estará rodando em `http://localhost:8000`.

### Passo 3: Iniciar a Interface Web (React)
No terceiro terminal, inicie o servidor de desenvolvimento do Vite:
```bash
cd frontend
# Se for a primeira vez, instale as dependências: npm install
npm run dev
```

Abra `http://localhost:5173` no seu navegador e aproveite sua IA particular!

---

## 🛠️ Tecnologias Utilizadas

- **Frontend:** React, Vite, CSS Modules, Lucide React, React Markdown.
- **Backend:** Python 3, FastAPI, Uvicorn, SQLite3, Pydantic, Requests.
- **IA Engine:** Ollama (LLaMA 3.2).

## 📝 Licença
Desenvolvido para estudos e uso pessoal.
