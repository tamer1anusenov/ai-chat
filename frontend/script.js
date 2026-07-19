const form = document.getElementById('chat-form');
const input = document.getElementById('message-input');
const messagesEl = document.getElementById('messages');
const sendBtn = document.getElementById('send-btn');
const welcome = document.getElementById('welcome');

let messages = [];
let isLoading = false;

marked.setOptions({
    highlight: (code, lang) => {
        if (lang && hljs.getLanguage(lang)) {
            return hljs.highlight(code, { language: lang }).value;
        }
        return hljs.highlightAuto(code).value;
    },
    breaks: true,
});

function renderMessage(role, content, isStreaming = false) {
    const existing = document.querySelector('[data-id="current"]');
    if (existing) {
        existing.querySelector('.bubble').innerHTML = marked.parse(content);
        messagesEl.scrollTop = messagesEl.scrollHeight;
        return existing;
    }

    const div = document.createElement('div');
    div.className = `message ${role}`;
    if (isStreaming) div.setAttribute('data-id', 'current');

    const avatar = document.createElement('div');
    avatar.className = 'avatar';
    avatar.textContent = role === 'user' ? '👤' : '🤖';

    const bubble = document.createElement('div');
    bubble.className = 'bubble';
    bubble.innerHTML = marked.parse(content);

    div.appendChild(avatar);
    div.appendChild(bubble);
    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return div;
}

function addTypingIndicator() {
    const div = document.createElement('div');
    div.className = 'message assistant';
    div.setAttribute('data-id', 'typing');

    const avatar = document.createElement('div');
    avatar.className = 'avatar';
    avatar.textContent = '🤖';

    const bubble = document.createElement('div');
    bubble.className = 'bubble';
    bubble.innerHTML = '<div class="typing-indicator"><span></span><span></span><span></span></div>';

    div.appendChild(avatar);
    div.appendChild(bubble);
    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;
}

function removeTypingIndicator() {
    document.querySelector('[data-id="typing"]')?.remove();
}

async function handleSubmit(e) {
    e.preventDefault();
    const content = input.value.trim();
    if (!content || isLoading) return;

    welcome?.remove();
    messages.push({ role: 'user', content });
    renderMessage('user', content);

    input.value = '';
    input.style.height = 'auto';

    addTypingIndicator();
    sendBtn.disabled = true;
    isLoading = true;

    let assistantContent = '';

    try {
        const response = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ messages }),
        });

        if (!response.ok) throw new Error(`Server error: ${response.status}`);

        removeTypingIndicator();
        renderMessage('assistant', '', true);

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop();

            for (const line of lines) {
                if (line.startsWith('data: ')) {
                    const data = line.slice(6);
                    if (data === '[DONE]') break;
                    try {
                        const parsed = JSON.parse(data);
                        if (parsed.error) throw new Error(parsed.error);
                        if (parsed.content) {
                            assistantContent += parsed.content;
                            renderMessage('assistant', assistantContent, true);
                        }
                    } catch (err) {
                        if (err instanceof SyntaxError) continue;
                        throw err;
                    }
                }
            }
        }

        messages.push({ role: 'assistant', content: assistantContent });
        document.querySelector('[data-id="current"]')?.removeAttribute('data-id');
    } catch (error) {
        removeTypingIndicator();
        document.querySelector('[data-id="current"]')?.remove();

        const errorDiv = document.createElement('div');
        errorDiv.className = 'error';
        errorDiv.textContent = `Error: ${error.message}`;
        messagesEl.appendChild(errorDiv);
    } finally {
        sendBtn.disabled = false;
        isLoading = false;
        input.focus();
    }
}

form.addEventListener('submit', handleSubmit);

input.addEventListener('input', () => {
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 150) + 'px';
});

input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        form.dispatchEvent(new Event('submit'));
    }
});