import { matchIntent, getReply } from '../data/chatbot';

const dialog = document.getElementById('chat-dialog') as HTMLDialogElement | null;
const log = document.querySelector('[data-chat-log]') as HTMLElement | null;
const form = document.querySelector('[data-chat-form]') as HTMLFormElement | null;
const input = document.querySelector('[data-chat-input]') as HTMLInputElement | null;
const quickReplyList = document.querySelector('[data-chat-quick-replies]') as HTMLElement | null;
const openers = document.querySelectorAll<HTMLAnchorElement>('[data-chat-open]');

const CHIP_SELECTOR = 'button[data-chat-id]';

let pool: Array<{ id: string; label: string; prompt: string; intent: string }> = [];
let visibleIds: string[] = [];
let hiddenIds: string[] = [];

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function appendMessage(text: string, sender: 'bot' | 'user', { html = false } = {}) {
  if (!log) return;

  const item = document.createElement('li');
  item.className = `chat-message chat-message--${sender}`;

  if (html) {
    item.innerHTML = text;
  } else {
    item.innerHTML = escapeHtml(text).replace(/\n/g, '<br>');
  }

  log.appendChild(item);
  log.scrollTop = log.scrollHeight;
}

let typingItem: HTMLElement | null = null;

function showTypingIndicator() {
  if (!log || typingItem) return;

  typingItem = document.createElement('li');
  typingItem.className = 'chat-message chat-message--typing';
  typingItem.setAttribute('aria-hidden', 'true');
  typingItem.innerHTML = `
    <span class="typing-dots" aria-hidden="true">
      <span style="--dot-index: 0"></span>
      <span style="--dot-index: 1"></span>
      <span style="--dot-index: 2"></span>
    </span>
    <span class="typing-text">Escribiendo…</span>
  `;

  log.appendChild(typingItem);
  log.scrollTop = log.scrollHeight;
}

function hideTypingIndicator() {
  if (!typingItem) return;
  typingItem.remove();
  typingItem = null;
}

function send(prompt: string, { intent: explicitIntent }: { intent?: string } = {}) {
  const trimmed = prompt.trim();
  if (!trimmed) return;

  appendMessage(trimmed, 'user');

  const intent = explicitIntent ? (explicitIntent as import('../data/chatbot').Intent) : matchIntent(trimmed);
  const base = (import.meta.env.BASE_URL as string | undefined) ?? '/';
  const reply = getReply(intent, { base });

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const delay = prefersReduced ? 600 : 600 + Math.floor(Math.random() * 601);

  showTypingIndicator();

  window.setTimeout(() => {
    hideTypingIndicator();
    appendMessage(reply.text, 'bot', { html: reply.html });
  }, delay);
}

function createChip(reply: { id: string; label: string; prompt: string; intent: string }, withEnterAnimation: boolean) {
  const li = document.createElement('li');
  const button = document.createElement('button');
  button.type = 'button';
  button.className = withEnterAnimation ? 'chat-chip chat-chip--enter' : 'chat-chip';
  button.dataset.chatId = reply.id;
  button.dataset.chatReply = reply.prompt;
  button.dataset.chatIntent = reply.intent;
  button.textContent = reply.label;
  li.appendChild(button);
  return { li, button };
}

function removeEnterAnimation(button: HTMLButtonElement) {
  button.classList.remove('chat-chip--enter');
}

function replaceChip(oldButton: HTMLButtonElement, usedId: string) {
  if (!quickReplyList || hiddenIds.length === 0) return;

  const oldLi = oldButton.closest('li');
  if (!oldLi) return;

  const nextId = hiddenIds.shift();
  if (!nextId) return;

  const reply = pool.find((r) => r.id === nextId);
  if (!reply) {
    hiddenIds.unshift(nextId);
    return;
  }

  const { li: newLi, button: newButton } = createChip(reply, true);
  oldLi.replaceWith(newLi);

  hiddenIds.push(usedId);
  const idx = visibleIds.indexOf(usedId);
  if (idx >= 0) visibleIds[idx] = nextId;

  newButton.focus();

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) {
    removeEnterAnimation(newButton);
  } else {
    window.setTimeout(() => removeEnterAnimation(newButton), 260);
  }
}

function initPool() {
  if (!quickReplyList) return;

  const raw = quickReplyList.getAttribute('data-chat-reply-pool');
  if (!raw) return;

  try {
    pool = JSON.parse(raw);
  } catch {
    return;
  }

  const buttons = Array.from(quickReplyList.querySelectorAll<HTMLButtonElement>(CHIP_SELECTOR));
  visibleIds = buttons.map((button) => button.dataset.chatId || '');
  hiddenIds = pool.map((reply) => reply.id).filter((id) => !visibleIds.includes(id));
}

function bindOpeners() {
  openers.forEach((opener) => {
    opener.addEventListener('click', (event) => {
      event.preventDefault();
      dialog?.showModal();
      input?.focus();
    });
  });
}

function bindForm() {
  if (!form || !input) return;

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    send(input.value);
    input.value = '';
    input.focus();
  });
}

function bindQuickReplies() {
  if (!quickReplyList) return;

  quickReplyList.addEventListener('click', (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>(CHIP_SELECTOR);
    if (!button) return;

    const id = button.getAttribute('data-chat-id') ?? '';
    const prompt = button.getAttribute('data-chat-reply') ?? '';
    const intent = button.getAttribute('data-chat-intent') ?? '';
    if (!id || !prompt || !intent) return;

    send(prompt, { intent });
    replaceChip(button, id);
  });
}

function bindLightDismissFallback() {
  if (!dialog) return;

  // Native closedby="any" handles light dismiss in modern browsers.
  // For older browsers we add a minimal pointer-based fallback.
  if ('closedBy' in HTMLDialogElement.prototype) return;

  const outside = (event: PointerEvent) => {
    const rect = dialog.getBoundingClientRect();
    return (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    );
  };

  let pressedOutside = false;
  dialog.addEventListener('pointerdown', (event) => {
    pressedOutside = outside(event);
  });
  dialog.addEventListener('pointerup', (event) => {
    if (pressedOutside && outside(event)) {
      dialog.close();
    }
  });
}

function init() {
  if (!dialog || !log || !form || !input) return;

  initPool();
  bindOpeners();
  bindForm();
  bindQuickReplies();
  bindLightDismissFallback();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
