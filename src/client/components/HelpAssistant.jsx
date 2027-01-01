import { useEffect, useRef, useState } from 'react';
import { send } from '../lib/api.js';
import { Icon } from './Icon.jsx';

const TOPICS = [
  ['Track order', 'How do I track an order?'],
  ['Add a product', 'How do I add a product?'],
  ['Connect eSewa', 'How do I connect eSewa?'],
  ['Food in stock', 'What foods are in stock?']
];

export function HelpAssistant() {
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    { from: 'assistant', text: 'Hi, I’m Sajilo Assistant. Ask me about shopping, using the app, or food that’s in stock.' }
  ]);
  const log = useRef(null);
  const input = useRef(null);
  const launcher = useRef(null);

  useEffect(() => { if (open) input.current?.focus(); }, [open]);
  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight }); }, [messages, loading, open]);

  const close = () => { setOpen(false); launcher.current?.focus(); };
  const ask = async (value) => {
    const text = value.trim();
    if (!text || loading) return;
    const conversation = [...messages, { from: 'you', text }];
    setMessages(conversation);
    setQuestion('');
    setLoading(true);
    try {
      const { reply } = await send('/api/v1/meals/chat', 'POST', {
        messages: conversation.slice(-12).map((message) => ({
          role: message.from === 'you' ? 'user' : 'assistant',
          content: message.text
        }))
      });
      setMessages((current) => [...current, { from: 'assistant', text: reply }]);
    } catch (error) {
      setMessages((current) => [...current, { from: 'assistant', text: error.message }]);
    } finally {
      setLoading(false);
    }
  };

  return <div className="help" onKeyDown={(event) => { if (event.key === 'Escape' && open) close(); }}>
    {open && <section className="help-panel" aria-label="Sajilo Assistant chat">
      <header><strong>Sajilo Assistant</strong><button type="button" onClick={close} aria-label="Close assistant"><Icon name="close" size={20} /></button></header>
      <div className="help-log" role="log" aria-live="polite" ref={log} tabIndex={0}>
        {messages.map((message, index) => <p key={index} className={`bubble bubble-${message.from}`}>{message.text}</p>)}
        {loading && <p className="bubble bubble-assistant is-typing">Checking the shop…</p>}
      </div>
      <div className="help-topics">
        {TOPICS.map(([label, text]) => <button key={label} type="button" className="chip" disabled={loading} onClick={() => ask(text)}>{label}</button>)}
      </div>
      <form onSubmit={(event) => { event.preventDefault(); ask(question); }}>
        <input ref={input} aria-label="Ask Sajilo Assistant" value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Ask a question" maxLength="500" />
        <button type="submit" aria-label="Send question" disabled={!question.trim() || loading}><Icon name="send" size={20} /></button>
      </form>
      <small>Answers use live listings and website knowledge. The assistant can’t see your account or orders.</small>
    </section>}
    <button type="button" ref={launcher} className="help-launcher" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-label={open ? 'Close Sajilo Assistant' : 'Open Sajilo Assistant'}>
      <Icon name={open ? 'close' : 'chat'} /><span>Ask Sajilo</span>
    </button>
  </div>;
}
