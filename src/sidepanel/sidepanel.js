const statusEl = document.getElementById('status');
const resultEl = document.getElementById('result');
const copyBtn = document.getElementById('copy-btn');
const badgeEl = document.getElementById('mode-badge');
const contextText = document.getElementById('context-text');

chrome.runtime.onMessage.addListener((message) => {
  if (message.type === 'TASK_STATUS') {
    statusEl.textContent = message.status || '准备中';
    badgeEl.textContent = labelMode(message.mode, message.task);
  }

  if (message.type === 'TASK_RESULT') {
    const { result, mode, task, targetLang } = message;
    badgeEl.textContent = labelMode(mode, task);
    if (result?.error) {
      statusEl.textContent = result.error;
      statusEl.classList.add('error');
      return;
    }
    statusEl.textContent = `完成，目标语言：${targetLang || 'zh-CN'}`;
    statusEl.classList.remove('error');
    resultEl.textContent = formatResult(result);
  }
});

copyBtn.addEventListener('click', async () => {
  const text = resultEl.textContent || statusEl.textContent;
  if (!text) return;
  await navigator.clipboard.writeText(text);
  statusEl.textContent = '已复制到剪贴板';
});

function labelMode(mode, task) {
  if (!mode || !task) return '等待';
  const taskMap = {
    summarize: '理解',
    chart: '图表',
    translate: '翻译'
  };
  const modeLabel = mode === 'selection' ? '局部' : '整页';
  return `${modeLabel}-${taskMap[task] || ''}`;
}

function formatResult(data) {
  if (!data) return '无结果';
  if (typeof data === 'string') return data;
  if (data.choices?.length) {
    const content = data.choices[0].message?.content;
    if (typeof content === 'string') return content;
  }
  return JSON.stringify(data, null, 2);
}
