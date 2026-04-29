import { useState, useEffect, useRef } from 'react'
import { MessageSquare, Plus, ArrowUp, Sparkles, User, Trash2, Pin, PinOff, Pencil, Check, X, PanelLeft } from 'lucide-react'
import ReactMarkdown from 'react-markdown'

const API_BASE = 'http://localhost:8000/api'

function App() {
  const [sessions, setSessions] = useState([])
  const [currentSessionId, setCurrentSessionId] = useState(null)
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [editingSessionId, setEditingSessionId] = useState(null)
  const [editTitleValue, setEditTitleValue] = useState('')
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)
  const messagesEndRef = useRef(null)
  const textareaRef = useRef(null)

  useEffect(() => {
    fetchSessions()
  }, [])

  useEffect(() => {
    if (currentSessionId) {
      fetchSessionDetails(currentSessionId)
    } else {
      setMessages([])
    }
  }, [currentSessionId])

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const fetchSessions = async () => {
    try {
      const res = await fetch(`${API_BASE}/sessions`)
      const data = await res.json()
      setSessions(data)
    } catch (e) {
      console.error("Failed to fetch sessions", e)
    }
  }

  const fetchSessionDetails = async (id) => {
    try {
      const res = await fetch(`${API_BASE}/sessions/${id}`)
      const data = await res.json()
      setMessages(data.messages)
    } catch (e) {
      console.error("Failed to fetch session details", e)
    }
  }

  const handleNewChat = async () => {
    setCurrentSessionId(null)
    setMessages([])
  }

  const handleDeleteSession = async (e, id) => {
    e.stopPropagation()
    try {
      await fetch(`${API_BASE}/sessions/${id}`, { method: 'DELETE' })
      setSessions(sessions.filter(s => s.id !== id))
      if (currentSessionId === id) setCurrentSessionId(null)
    } catch (e) {
      console.error("Failed to delete session", e)
    }
  }

  const handleTogglePin = async (e, id, currentPinStatus) => {
    e.stopPropagation()
    const newPinStatus = !currentPinStatus
    try {
      await fetch(`${API_BASE}/sessions/${id}/pin`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_pinned: newPinStatus })
      })
      fetchSessions() // Refresh list to get new ordering
    } catch (e) {
      console.error("Failed to pin session", e)
    }
  }

  const startEditing = (e, session) => {
    e.stopPropagation()
    setEditingSessionId(session.id)
    setEditTitleValue(session.title || 'Nova Conversa')
  }

  const handleRename = async (e, id) => {
    e.stopPropagation()
    if (!editTitleValue.trim()) {
      setEditingSessionId(null)
      return
    }
    try {
      await fetch(`${API_BASE}/sessions/${id}/rename`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: editTitleValue })
      })
      setSessions(sessions.map(s => s.id === id ? { ...s, title: editTitleValue } : s))
      setEditingSessionId(null)
    } catch (e) {
      console.error("Failed to rename session", e)
    }
  }

  const cancelEditing = (e) => {
    e.stopPropagation()
    setEditingSessionId(null)
  }

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const handleInput = (e) => {
    setInput(e.target.value)
    // Auto resize textarea
    e.target.style.height = 'auto'
    e.target.style.height = `${e.target.scrollHeight}px`
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  const sendMessage = async () => {
    if (!input.trim() || isLoading) return

    const userMsg = input.trim()
    setInput('')
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
    }

    // Add temporary user message
    const tempUserMsg = { role: 'user', content: userMsg, id: Date.now() }
    setMessages(prev => [...prev, tempUserMsg])
    setIsLoading(true)

    try {
      const res = await fetch(`${API_BASE}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMsg,
          session_id: currentSessionId
        })
      })

      const newSessionId = res.headers.get("X-Session-Id")
      if (newSessionId && !currentSessionId) {
        setCurrentSessionId(newSessionId)
        // We'll update sessions list soon
        setTimeout(fetchSessions, 1000)
      }

      const reader = res.body.getReader()
      const decoder = new TextDecoder("utf-8")
      let assistantMsg = ""

      // Add temporary assistant message
      setMessages(prev => [...prev, { role: 'assistant', content: '', id: 'temp-assistant' }])

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const chunk = decoder.decode(value, { stream: true })
        assistantMsg += chunk

        setMessages(prev => {
          const newMsgs = [...prev]
          const lastIdx = newMsgs.length - 1
          if (newMsgs[lastIdx].id === 'temp-assistant') {
            newMsgs[lastIdx].content = assistantMsg
          }
          return newMsgs
        })
      }

      // Update session list to get the generated title if it was a new chat
      if (!currentSessionId) {
        fetchSessions()
      }

    } catch (e) {
      console.error("Chat error", e)
      setMessages(prev => [...prev, { role: 'assistant', content: 'Erro ao se comunicar com o servidor. Verifique se o backend está rodando e o modelo Ollama está ativo.', id: 'error' }])
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="app-container">
      {/* Sidebar */}
      <div className={`sidebar ${!isSidebarOpen ? 'closed' : ''}`}>
        <button className="new-chat-btn" onClick={handleNewChat}>
          <Plus size={20} />
          Nova Conversa
        </button>

        <div className="history-list">
          {sessions.map(session => (
            <div
              key={session.id}
              className={`history-item ${currentSessionId === session.id ? 'active' : ''}`}
              onClick={() => setCurrentSessionId(session.id)}
            >
              {session.is_pinned ? (
                <Pin size={16} fill="currentColor" color="var(--accent-blue)" />
              ) : (
                <MessageSquare size={16} />
              )}
              
              {editingSessionId === session.id ? (
                <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <input 
                    type="text" 
                    value={editTitleValue}
                    onChange={(e) => setEditTitleValue(e.target.value)}
                    onClick={(e) => e.stopPropagation()}
                    onKeyDown={(e) => { if(e.key === 'Enter') handleRename(e, session.id) }}
                    autoFocus
                    style={{ 
                      flex: 1, background: 'transparent', border: '1px solid var(--border)', 
                      color: 'var(--text-primary)', outline: 'none', padding: '2px 6px', 
                      borderRadius: '4px', fontSize: '0.9rem', width: '100%' 
                    }}
                  />
                  <Check size={14} color="#10b981" onClick={(e) => handleRename(e, session.id)} style={{ cursor: 'pointer' }} />
                  <X size={14} color="#ef4444" onClick={cancelEditing} style={{ cursor: 'pointer' }} />
                </div>
              ) : (
                <>
                  <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {session.title || 'Nova Conversa'}
                  </span>
                  <div className="item-actions" style={{ display: 'flex', gap: '6px' }}>
                    <Pin
                      size={14}
                      className="action-icon"
                      color={session.is_pinned ? "var(--accent-blue)" : "currentColor"}
                      onClick={(e) => handleTogglePin(e, session.id, session.is_pinned)}
                    />
                    <Pencil
                      size={14}
                      className="action-icon"
                      onClick={(e) => startEditing(e, session)}
                    />
                    <Trash2
                      size={14}
                      className="action-icon"
                      onClick={(e) => handleDeleteSession(e, session.id)}
                    />
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Main Chat */}
      <div className="main-chat">
        <div className="chat-header">
          <button className="toggle-sidebar-btn" onClick={() => setIsSidebarOpen(!isSidebarOpen)}>
            <PanelLeft size={20} />
          </button>
          <span className="header-title">LLaMA 3 On-Premise - Projeto Inteligência Artificial</span>
        </div>

        <div className="messages-container">
          {messages.length === 0 ? (
            <div className="empty-state">
              <Sparkles size={48} color="var(--accent-blue)" style={{ marginBottom: '1rem' }} />
              <h2 className="greeting-text">Como posso ajudar hoje?</h2>
              <p className="greeting-subtext">Faça perguntas, gere textos ou crie códigos com a Inteligência Artificial Local.</p>
            </div>
          ) : (
            messages.map((msg, idx) => (
              <div key={msg.id || idx} className={`message-wrapper ${msg.role}`}>
                <div className={`message ${msg.role}`}>
                  {msg.role === 'assistant' && (
                    <div className={`avatar ${msg.role}`}>
                      <Sparkles size={18} color="white" />
                    </div>
                  )}
                  <div className="message-content">
                    {msg.role === 'assistant' ? (
                      <ReactMarkdown>{msg.content}</ReactMarkdown>
                    ) : (
                      msg.content
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="input-area">
          <div className="input-container">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={handleInput}
              onKeyDown={handleKeyDown}
              placeholder="Envie uma mensagem para o LLaMA..."
              rows={1}
            />
            <button
              className="send-btn"
              onClick={sendMessage}
              disabled={isLoading || !input.trim()}
            >
              <ArrowUp size={20} strokeWidth={2.5} />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default App
