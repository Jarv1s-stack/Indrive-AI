// js/chat.js
const DEEPSEEK_API_KEY = 'sk-0674f0a008bc4e75adc54e19f7420b7d';
const DEEPSEEK_URL = 'https://api.deepseek.com/v1/chat/completions';

let chatOpen = false;

export function initChat() {
  const panel = document.getElementById('ai-chat-panel');
  if (!panel) return;
  appendMessage('assistant', "Hello! I'm your AI assistant for inVision U. Ask me anything about candidates, scores, or the pipeline.");
}

export function toggleChat() {
  chatOpen = !chatOpen;
  const panel = document.getElementById('ai-chat-panel');
  if (panel) panel.classList.toggle('open', chatOpen);
}

export async function sendChatMessage() {
  const input = document.getElementById('ai-chat-input');
  const sendBtn = document.getElementById('ai-send-btn');
  if (!input) return;

  const text = input.value.trim();
  if (!text) return;

  input.value = '';
  appendMessage('user', text);

  if (sendBtn) sendBtn.disabled = true;

  const candidates = window.candidates || [];
  const sorted = [...candidates].sort((a, b) => b.score - a.score);
  const context =
    'Platform: inVision U. ' +
    'Total candidates: ' + candidates.length + '. ' +
    'Shortlisted: ' + candidates.filter(c => c.status === 'shortlist').length + '. ' +
    'Flagged: ' + candidates.filter(c => c.flag).length + '. ' +
    'Avg score: ' + (candidates.length ? Math.round(candidates.reduce((a, c) => a + c.score, 0) / candidates.length) : 0) + '. ' +
    'Top candidate: ' + (sorted[0] ? sorted[0].name + ' (' + sorted[0].score + ')' : 'N/A') + '.';

  try {
    const reply = await callDeepSeek(text, context);
    appendMessage('assistant', reply);
  } catch (err) {
    appendMessage('assistant', 'Could not connect to AI. Please check your network and try again.');
  } finally {
    if (sendBtn) sendBtn.disabled = false;
  }
}

function appendMessage(role, text) {
  const container = document.getElementById('ai-chat-messages');
  if (!container) return;
  const div = document.createElement('div');
  div.className = 'ai-chat-msg ' + (role === 'user' ? 'user' : 'assistant');
  div.textContent = text;
  container.appendChild(div);
  container.scrollTop = container.scrollHeight;
}

async function callDeepSeek(userMessage, context) {
  const response = await fetch(DEEPSEEK_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + DEEPSEEK_API_KEY
    },
    body: JSON.stringify({
      model: 'deepseek-chat',
      messages: [
        { role: 'system', content: 'You are an AI assistant for the inVision U admissions platform. Context: ' + context },
        { role: 'user', content: userMessage }
      ],
      temperature: 0.7,
      max_tokens: 600
    })
  });
  if (!response.ok) throw new Error('HTTP ' + response.status);
  const data = await response.json();
  return data.choices[0].message.content;
}
