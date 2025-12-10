import { BASE_URL, BASE_TOKEN, MODEL, DEFAULT_TEMPERATURE } from './config.js';

chrome.runtime.onInstalled.addListener(() => {
  chrome.sidePanel.setOptions({ path: 'src/sidepanel/sidepanel.html', enabled: true }).catch(() => {});
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'CAPTURE_SCREENSHOT') {
    captureScreenshot().then((screenshot) => sendResponse({ screenshot })).catch((error) => sendResponse({ error: error.message }));
    return true;
  }

  if (message.type === 'RUN_TASK') {
    handleTaskRequest(message, sender.tab?.id);
  }

  if (message.type === 'USER_REQUEST') {
    handleUserRequest(message);
  }
});

async function handleUserRequest({ mode, task, targetLang }) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return;
  await openSidePanel(tab.id);
  chrome.runtime.sendMessage({ type: 'TASK_STATUS', status: '准备中', mode, task, targetLang, tabId: tab.id });
  const payload = { type: mode === 'selection' ? 'START_SELECTION' : 'COLLECT_PAGE_CONTENT', task, targetLang };
  chrome.tabs.sendMessage(tab.id, payload).catch(() => {
    chrome.runtime.sendMessage({ type: 'TASK_STATUS', status: '无法在此页面注入脚本' });
  });
}

async function handleTaskRequest({ mode, task, payload, targetLang }, tabId) {
  await openSidePanel(tabId);
  chrome.runtime.sendMessage({ type: 'TASK_STATUS', status: '调用模型中…', mode, task, targetLang, tabId });
  const body = buildRequestBody({ mode, task, targetLang, payload });
  const response = await callModel(body);
  chrome.runtime.sendMessage({ type: 'TASK_RESULT', result: response, mode, task, targetLang, tabId });
}

function buildRequestBody({ mode, task, targetLang, payload }) {
  const messages = [];
  if (mode === 'selection' && payload?.screenshot) {
    messages.push({
      role: 'user',
      content: [
        { type: 'text', text: '请理解这段网页内容并给出结构化结果。' },
        { type: 'image_url', image_url: payload.screenshot }
      ]
    });
    if (payload.contextText) {
      messages.push({ role: 'user', content: [{ type: 'text', text: `附加文本：${payload.contextText}` }] });
    }
  } else {
    const text = payload?.text || '未获取到网页文本内容';
    messages.push({ role: 'user', content: [{ type: 'text', text: text.slice(0, 6000) }] });
  }

  return {
    model: MODEL,
    messages,
    temperature: DEFAULT_TEMPERATURE,
    extra: {
      mode,
      task,
      target_lang: targetLang || 'zh-CN'
    }
  };
}

async function callModel(body) {
  try {
    const response = await fetch(BASE_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${BASE_TOKEN}`,
        'Content-Type': 'application/json',
        'X-Client': 'chrome-extension',
        'X-Product': 'web-ai-reader'
      },
      body: JSON.stringify(body)
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`调用模型失败: ${response.status} ${text}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    return { error: error.message };
  }
}

async function openSidePanel(tabId) {
  if (!tabId) return;
  try {
    await chrome.sidePanel.open({ tabId });
  } catch (error) {
    console.warn('无法打开侧边栏', error);
  }
}

async function captureScreenshot() {
  const dataUrl = await chrome.tabs.captureVisibleTab({ format: 'png' });
  return dataUrl;
}
