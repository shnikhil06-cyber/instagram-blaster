// ================================================
// popup.js — Handles popup UI logic
// Educational: Chrome Extension Messaging API
// ================================================

let selectedColor = '#833ab4';
let settings = {
  highlight: false,
  captions: false,
  dimAds: false,
  color: '#833ab4'
};

// DOM references
const statusDot = document.getElementById('statusDot');
const statusText = document.getElementById('statusText');
const postCount = document.getElementById('postCount');
const captionCount = document.getElementById('captionCount');
const postList = document.getElementById('postList');
const toggleHighlight = document.getElementById('toggleHighlight');
const toggleCaptions = document.getElementById('toggleCaptions');
const toggleDimAds = document.getElementById('toggleDimAds');
const btnScan = document.getElementById('btnScan');
const btnReset = document.getElementById('btnReset');

// ─── On Load ────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  await loadSettings();
  checkPageStatus();

  // Color picker
  document.getElementById('colorRow').querySelectorAll('.color-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.color-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selectedColor = btn.dataset.color;
      settings.color = selectedColor;
      saveSettings();
      sendMessage({ action: 'setColor', color: selectedColor });
    });
  });

  // Toggle: Highlight
  toggleHighlight.addEventListener('change', () => {
    settings.highlight = toggleHighlight.checked;
    saveSettings();
    sendMessage({ action: 'toggleHighlight', enabled: settings.highlight, color: settings.color });
  });

  // Toggle: Captions
  toggleCaptions.addEventListener('change', () => {
    settings.captions = toggleCaptions.checked;
    saveSettings();
    sendMessage({ action: 'toggleCaptions', enabled: settings.captions });
  });

  // Toggle: Dim ads
  toggleDimAds.addEventListener('change', () => {
    settings.dimAds = toggleDimAds.checked;
    saveSettings();
    sendMessage({ action: 'toggleDimAds', enabled: settings.dimAds });
  });

  // Scan button
  btnScan.addEventListener('click', async () => {
    btnScan.textContent = '⏳ Scanning...';
    btnScan.disabled = true;
    const response = await sendMessage({ action: 'scanPosts' });
    if (response) {
      renderPosts(response.posts);
      postCount.textContent = response.total;
      captionCount.textContent = response.withCaptions;
    }
    btnScan.textContent = '🔍 Scan Posts';
    btnScan.disabled = false;
  });

  // Reset button
  btnReset.addEventListener('click', () => {
    settings = { highlight: false, captions: false, dimAds: false, color: '#833ab4' };
    toggleHighlight.checked = false;
    toggleCaptions.checked = false;
    toggleDimAds.checked = false;
    selectedColor = '#833ab4';
    document.querySelectorAll('.color-btn').forEach(b => b.classList.remove('active'));
    document.querySelector('.color-btn[data-color="#833ab4"]').classList.add('active');
    saveSettings();
    sendMessage({ action: 'resetAll' });
    postList.innerHTML = '<div class="no-posts">Reset complete. Click "Scan Posts" again.</div>';
    postCount.textContent = '0';
    captionCount.textContent = '0';
  });
});

// ─── Load settings from chrome.storage ──────────
async function loadSettings() {
  return new Promise(resolve => {
    chrome.storage.local.get('igHighlighterSettings', (data) => {
      if (data.igHighlighterSettings) {
        settings = { ...settings, ...data.igHighlighterSettings };
        toggleHighlight.checked = settings.highlight;
        toggleCaptions.checked = settings.captions;
        toggleDimAds.checked = settings.dimAds;
        selectedColor = settings.color || '#833ab4';
        document.querySelectorAll('.color-btn').forEach(b => b.classList.remove('active'));
        const activeBtn = document.querySelector(`.color-btn[data-color="${selectedColor}"]`);
        if (activeBtn) activeBtn.classList.add('active');
      }
      resolve();
    });
  });
}

// ─── Save settings ───────────────────────────────
function saveSettings() {
  chrome.storage.local.set({ igHighlighterSettings: settings });
}

// ─── Check page status ───────────────────────────
async function checkPageStatus() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab.url && tab.url.includes('instagram.com')) {
      statusDot.style.background = '#4ade80';
      statusText.textContent = 'Active on Instagram';
    } else {
      statusDot.style.background = '#f87171';
      statusDot.style.animation = 'none';
      statusText.textContent = 'Open instagram.com first';
    }
  } catch {
    statusDot.style.background = '#facc15';
    statusText.textContent = 'Cannot detect page';
  }
}

// ─── Send message to content script ─────────────
async function sendMessage(msg) {
  return new Promise(resolve => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (!tabs[0]) return resolve(null);
      chrome.tabs.sendMessage(tabs[0].id, msg, (response) => {
        if (chrome.runtime.lastError) {
          console.warn('Content script not ready:', chrome.runtime.lastError.message);
          resolve(null);
        } else {
          resolve(response);
        }
      });
    });
  });
}

// ─── Render post list ────────────────────────────
function renderPosts(posts) {
  if (!posts || posts.length === 0) {
    postList.innerHTML = '<div class="no-posts">No posts found on this page.</div>';
    return;
  }

  postList.innerHTML = posts.map((p, i) => `
    <div class="post-item" data-index="${i}">
      <div class="post-index">${i + 1}</div>
      <div class="post-caption">${p.caption || '<em style="color:#3a3a4a">No caption</em>'}</div>
    </div>
  `).join('');

  // Click to scroll to post on the page
  postList.querySelectorAll('.post-item').forEach(item => {
    item.addEventListener('click', () => {
      sendMessage({ action: 'scrollToPost', index: parseInt(item.dataset.index) });
    });
  });
}
