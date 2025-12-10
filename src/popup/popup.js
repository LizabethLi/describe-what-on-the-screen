const modeButtons = document.querySelectorAll('#mode-options .option-button');
const taskButtons = document.querySelectorAll('#task-options .option-button');
const targetLangInput = document.getElementById('target-lang');
const startBtn = document.getElementById('start-btn');
const statusText = document.getElementById('status-text');

let selectedMode = 'selection';
let selectedTask = 'summarize';

modeButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    selectedMode = btn.dataset.value;
    updateSelection(modeButtons, selectedMode);
  });
});

taskButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    selectedTask = btn.dataset.value;
    updateSelection(taskButtons, selectedTask);
  });
});

startBtn.addEventListener('click', async () => {
  statusText.textContent = '请求已发送…';
  const targetLang = targetLangInput.value || 'zh-CN';
  await chrome.runtime.sendMessage({
    type: 'USER_REQUEST',
    mode: selectedMode,
    task: selectedTask,
    targetLang
  });
});

function updateSelection(buttons, value) {
  buttons.forEach((btn) => {
    btn.classList.toggle('selected', btn.dataset.value === value);
  });
}

// initialize default selection
updateSelection(modeButtons, selectedMode);
updateSelection(taskButtons, selectedTask);

chrome.runtime.onMessage.addListener((message) => {
  if (message.type === 'TASK_STATUS') {
    statusText.textContent = message.status || '';
  }
});
