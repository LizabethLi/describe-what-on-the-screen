let overlay;
let selectionBox;
let startPoint = null;
let currentTask = null;
let targetLang = 'zh-CN';

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'START_SELECTION') {
    currentTask = message.task;
    targetLang = message.targetLang || 'zh-CN';
    startSelection();
  }

  if (message.type === 'COLLECT_PAGE_CONTENT') {
    const payload = collectPageContent();
    chrome.runtime.sendMessage({
      type: 'RUN_TASK',
      mode: 'page',
      task: message.task,
      targetLang: message.targetLang,
      payload
    });
  }
});

function startSelection() {
  if (overlay) {
    overlay.remove();
  }
  overlay = document.createElement('div');
  overlay.id = 'ai-web-reader-selection-overlay';
  Object.assign(overlay.style, {
    position: 'fixed',
    top: '0',
    left: '0',
    width: '100%',
    height: '100%',
    backgroundColor: 'rgba(0,0,0,0.1)',
    cursor: 'crosshair',
    zIndex: 2147483646
  });

  selectionBox = document.createElement('div');
  selectionBox.id = 'ai-web-reader-selection-box';
  Object.assign(selectionBox.style, {
    position: 'absolute',
    border: '2px solid #4f46e5',
    backgroundColor: 'rgba(79,70,229,0.15)',
    pointerEvents: 'none'
  });

  overlay.appendChild(selectionBox);
  document.body.appendChild(overlay);

  overlay.addEventListener('mousedown', onMouseDown);
  overlay.addEventListener('mousemove', onMouseMove);
  overlay.addEventListener('mouseup', onMouseUp);
}

function onMouseDown(event) {
  startPoint = { x: event.clientX, y: event.clientY };
  updateSelectionBox(startPoint, startPoint);
}

function onMouseMove(event) {
  if (!startPoint) return;
  const currentPoint = { x: event.clientX, y: event.clientY };
  updateSelectionBox(startPoint, currentPoint);
}

function onMouseUp(event) {
  const endPoint = { x: event.clientX, y: event.clientY };
  const rect = normalizeRect(startPoint, endPoint);
  cleanupSelection();
  performSelectionTask(rect);
}

function normalizeRect(start, end) {
  const left = Math.min(start.x, end.x);
  const top = Math.min(start.y, end.y);
  const width = Math.abs(start.x - end.x);
  const height = Math.abs(start.y - end.y);
  return { left, top, width, height };
}

function updateSelectionBox(start, end) {
  const rect = normalizeRect(start, end);
  Object.assign(selectionBox.style, {
    left: `${rect.left}px`,
    top: `${rect.top}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`
  });
}

function cleanupSelection() {
  if (overlay) {
    overlay.removeEventListener('mousedown', onMouseDown);
    overlay.removeEventListener('mousemove', onMouseMove);
    overlay.removeEventListener('mouseup', onMouseUp);
    overlay.remove();
    overlay = null;
  }
  startPoint = null;
}

async function performSelectionTask(rect) {
  const contextText = getContextText(rect);
  chrome.runtime.sendMessage({ type: 'TASK_STATUS', status: '处理中…' });
  const { screenshot, error } = await chrome.runtime.sendMessage({ type: 'CAPTURE_SCREENSHOT' });
  if (error) {
    chrome.runtime.sendMessage({ type: 'TASK_RESULT', result: { error }, mode: 'selection', task: currentTask, targetLang });
    return;
  }

  const cropped = await cropScreenshot(screenshot, rect);
  const payload = { screenshot: cropped, contextText };
  chrome.runtime.sendMessage({
    type: 'RUN_TASK',
    mode: 'selection',
    task: currentTask,
    targetLang,
    payload
  });
}

function getContextText(rect) {
  const elements = document.elementsFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
  const visibleText = elements
    .map((el) => el.innerText)
    .filter(Boolean)
    .join('\n')
    .replace(/\s+/g, ' ');
  return visibleText.slice(0, 500);
}

async function cropScreenshot(dataUrl, rect) {
  const dpr = window.devicePixelRatio || 1;
  const img = await loadImage(dataUrl);
  const canvas = document.createElement('canvas');
  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(
    img,
    rect.left * dpr,
    rect.top * dpr,
    rect.width * dpr,
    rect.height * dpr,
    0,
    0,
    rect.width * dpr,
    rect.height * dpr
  );
  return canvas.toDataURL('image/png');
}

function loadImage(dataUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = dataUrl;
  });
}

function collectPageContent() {
  const title = document.title || '';
  const headings = Array.from(document.querySelectorAll('h1, h2, h3')).map((node) => node.innerText.trim()).filter(Boolean);
  const paragraphs = Array.from(document.querySelectorAll('p, li')).map((node) => node.innerText.trim()).filter(Boolean);
  const text = [title, ...headings, ...paragraphs].join('\n').replace(/\s+/g, ' ');
  return {
    title,
    headings: headings.slice(0, 20),
    text: text.slice(0, 8000)
  };
}
