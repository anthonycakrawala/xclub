import { useState } from 'react';
import { Bot, Send, Sparkles, UserRound } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { askAiTutor } from '../lib/store.js';
import { studentNavigation } from '../lib/navigation.js';

const suggestions = [
  'Bantu saya memahami langkah membuat proposal riset.',
  'Berikan ide project teknologi yang bisa dikerjakan dalam seminggu.',
  'Review struktur portfolio saya dan berikan checklist perbaikan.',
  'Jelaskan Business Model Canvas dengan contoh sederhana.'
];

export function AiAssistantPage({ user }) {
  const [messages, setMessages] = useState([
    { role: 'assistant', content: `Halo ${user.name}! Saya tutor AI XClub. Tanyakan materi, ide project, atau minta panduan langkah demi langkah.` }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function sendMessage(event, suggestedMessage = '') {
    event?.preventDefault();
    const message = (suggestedMessage || input).trim();
    if (!message || loading) return;
    const nextMessages = [...messages, { role: 'user', content: message }];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);
    setError('');
    try {
      const answer = await askAiTutor(message, messages);
      setMessages([...nextMessages, { role: 'assistant', content: answer }]);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AppShell
      user={user}
      title="AI Learning Assistant"
      description="Tutor belajar interaktif untuk memahami konsep, merancang project, dan memperbaiki karya."
      navigation={studentNavigation}
    >
      <div className="ai-layout">
        <Card className="ai-chat-card">
          <div className="ai-chat-head"><Bot size={24} /><div><strong>XClub AI Tutor</strong><span>Learning companion • selalu verifikasi dengan pelatih</span></div></div>
          <div className="ai-messages" aria-live="polite">
            {messages.map((message, index) => (
              <div className={`ai-message ${message.role}`} key={`${message.role}-${index}`}>
                <span className="ai-avatar">{message.role === 'assistant' ? <Bot size={18} /> : <UserRound size={18} />}</span>
                <p>{message.content}</p>
              </div>
            ))}
            {loading ? <div className="ai-message assistant"><span className="ai-avatar"><Sparkles size={18} /></span><p>Menyiapkan penjelasan…</p></div> : null}
          </div>
          {error ? <div className="form-error">{error}</div> : null}
          <form className="ai-composer" onSubmit={sendMessage}>
            <textarea value={input} onChange={(event) => setInput(event.target.value)} placeholder="Tanyakan materi atau project kamu…" rows="3" />
            <Button type="submit" disabled={loading || !input.trim()}><Send size={16} /> Kirim</Button>
          </form>
        </Card>

        <aside className="ai-sidebar">
          <Card tone="cyan"><Sparkles size={28} /><h2>Belajar lebih terarah</h2><p>AI memberi panduan dan contoh, tetapi keputusan nilai dan feedback resmi tetap dari pelatih.</p></Card>
          <Card>
            <h3>Contoh pertanyaan</h3>
            <div className="suggestion-list">
              {suggestions.map((suggestion) => <button key={suggestion} onClick={(event) => sendMessage(event, suggestion)}>{suggestion}</button>)}
            </div>
          </Card>
        </aside>
      </div>
    </AppShell>
  );
}
