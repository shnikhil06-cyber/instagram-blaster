// ================================================
// background.js — Service Worker
// Educational: Chrome Extension Lifecycle & Events
// ================================================

// Fired when extension is installed or updated
chrome.runtime.onInstalled.addListener((details) => {
  console.log('[IG Highlighter] Extension installed:', details.reason);

  if (details.reason === 'install') {
    // Set default settings on first install
    chrome.storage.local.set({
      igHighlighterSettings: {
        highlight: false,
        captions: false,
        dimAds: false,
        color: '#833ab4'
      }
    });
    console.log('[IG Highlighter] Default settings saved to chrome.storage.local');
  }
});

// Listen for tab updates — useful for re-injecting if needed
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url?.includes('instagram.com')) {
    console.log('[IG Highlighter] Instagram tab fully loaded:', tab.url);
  }
});

// Educational: This service worker stays dormant and wakes up on events
console.log('[IG Highlighter] Background service worker started');
