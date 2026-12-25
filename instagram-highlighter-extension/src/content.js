// ================================================
// content.js — Injected into Instagram pages
// Educational: DOM Manipulation & MutationObserver
// ================================================

console.log('[IG Highlighter] Content script loaded ✅');

let highlightEnabled = false;
let captionsEnabled = false;
let dimAdsEnabled = false;
let highlightColor = '#833ab4';
let scannedPosts = [];

// ─── Message Listener ────────────────────────────
// This is the core of Chrome Extension communication:
// The popup sends messages, and we handle them here.
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('[IG Highlighter] Message received:', message);

  switch (message.action) {

    case 'toggleHighlight':
      highlightEnabled = message.enabled;
      highlightColor = message.color || highlightColor;
      applyHighlights();
      sendResponse({ ok: true });
      break;

    case 'toggleCaptions':
      captionsEnabled = message.enabled;
      applyCaptionOverlays();
      sendResponse({ ok: true });
      break;

    case 'toggleDimAds':
      dimAdsEnabled = message.enabled;
      applyDimAds();
      sendResponse({ ok: true });
      break;

    case 'setColor':
      highlightColor = message.color;
      if (highlightEnabled) applyHighlights();
      sendResponse({ ok: true });
      break;

    case 'scanPosts':
      scannedPosts = scanPagePosts();
      sendResponse({
        posts: scannedPosts,
        total: scannedPosts.length,
        withCaptions: scannedPosts.filter(p => p.caption).length
      });
      break;

    case 'scrollToPost':
      scrollToPost(message.index);
      sendResponse({ ok: true });
      break;

    case 'resetAll':
      resetAll();
      sendResponse({ ok: true });
      break;
  }

  // Return true to keep the message channel open for async responses
  return true;
});

// ─── 1. Highlight Posts ──────────────────────────
// DOM Concept: querySelectorAll + style manipulation
function applyHighlights() {
  // Remove old highlights
  document.querySelectorAll('[data-ig-highlighted]').forEach(el => {
    el.style.boxShadow = '';
    el.style.transition = '';
    el.style.borderRadius = '';
    el.removeAttribute('data-ig-highlighted');
  });

  if (!highlightEnabled) return;

  // Instagram posts are typically <article> elements
  const posts = getPostElements();
  posts.forEach((post, index) => {
    post.style.boxShadow = `0 0 0 3px ${highlightColor}, 0 0 20px ${highlightColor}55`;
    post.style.transition = 'box-shadow 0.3s ease';
    post.style.borderRadius = '12px';
    post.setAttribute('data-ig-highlighted', 'true');
    post.setAttribute('data-ig-index', index);
  });

  console.log(`[IG Highlighter] Highlighted ${posts.length} posts with color ${highlightColor}`);
}

// ─── 2. Caption Overlays ─────────────────────────
// DOM Concept: createElement, appendChild, overlay positioning
function applyCaptionOverlays() {
  // Remove existing overlays
  document.querySelectorAll('.ig-caption-overlay').forEach(el => el.remove());

  if (!captionsEnabled) return;

  const posts = getPostElements();
  posts.forEach(post => {
    const caption = extractCaption(post);
    if (!caption) return;

    // Create overlay element
    const overlay = document.createElement('div');
    overlay.className = 'ig-caption-overlay';
    overlay.textContent = caption.length > 100 ? caption.slice(0, 100) + '…' : caption;

    // Position the post relatively if needed
    const currentPosition = getComputedStyle(post).position;
    if (currentPosition === 'static') {
      post.style.position = 'relative';
    }

    post.appendChild(overlay);
  });
}

// ─── 3. Dim Ads ──────────────────────────────────
// DOM Concept: reading text content, conditional styling
function applyDimAds() {
  document.querySelectorAll('[data-ig-dimmed]').forEach(el => {
    el.style.opacity = '';
    el.style.filter = '';
    el.removeAttribute('data-ig-dimmed');
  });

  if (!dimAdsEnabled) return;

  // Instagram usually labels sponsored posts with "Sponsored" text
  const allArticles = document.querySelectorAll('article');
  allArticles.forEach(article => {
    const text = article.textContent;
    if (text.includes('Sponsored') || text.includes('Paid partnership')) {
      article.style.opacity = '0.4';
      article.style.filter = 'grayscale(50%)';
      article.style.transition = 'opacity 0.3s, filter 0.3s';
      article.setAttribute('data-ig-dimmed', 'true');
    }
  });
}

// ─── 4. Scan Posts ───────────────────────────────
// DOM Concept: NodeList iteration, data extraction
function scanPagePosts() {
  const posts = getPostElements();
  const results = [];

  posts.forEach((post, index) => {
    const caption = extractCaption(post);
    const hasImage = post.querySelector('img') !== null;
    const hasVideo = post.querySelector('video') !== null;

    results.push({
      index,
      caption: caption || '',
      hasImage,
      hasVideo
    });
  });

  console.log(`[IG Highlighter] Scanned ${results.length} posts`);
  return results;
}

// ─── 5. Scroll to Post ───────────────────────────
// DOM Concept: scrollIntoView, smooth scrolling
function scrollToPost(index) {
  const posts = getPostElements();
  if (posts[index]) {
    posts[index].scrollIntoView({ behavior: 'smooth', block: 'center' });

    // Flash highlight briefly
    const original = posts[index].style.boxShadow;
    posts[index].style.boxShadow = '0 0 0 4px #fcb045, 0 0 30px #fcb04588';
    setTimeout(() => {
      posts[index].style.boxShadow = original;
    }, 1500);
  }
}

// ─── 6. Reset All ────────────────────────────────
function resetAll() {
  highlightEnabled = false;
  captionsEnabled = false;
  dimAdsEnabled = false;

  document.querySelectorAll('[data-ig-highlighted]').forEach(el => {
    el.style.boxShadow = '';
    el.style.transition = '';
    el.style.borderRadius = '';
    el.removeAttribute('data-ig-highlighted');
  });

  document.querySelectorAll('.ig-caption-overlay').forEach(el => el.remove());

  document.querySelectorAll('[data-ig-dimmed]').forEach(el => {
    el.style.opacity = '';
    el.style.filter = '';
    el.removeAttribute('data-ig-dimmed');
  });

  console.log('[IG Highlighter] Reset complete');
}

// ─── Helpers ─────────────────────────────────────

/**
 * Returns all post-like elements on the page.
 * Instagram uses <article> tags for posts in the feed.
 */
function getPostElements() {
  // Instagram uses article elements for posts
  const articles = Array.from(document.querySelectorAll('article'));
  return articles.length > 0 ? articles : Array.from(document.querySelectorAll('[role="presentation"]'));
}

/**
 * Extracts caption text from a post element.
 * Educational: demonstrates text node traversal.
 */
function extractCaption(postEl) {
  // Try to find caption spans (Instagram uses specific aria labels)
  const captionSelectors = [
    'h1',
    'span[class*="caption"]',
    'span[dir="auto"]',
    'div[class*="Caption"]'
  ];

  for (const sel of captionSelectors) {
    const el = postEl.querySelector(sel);
    if (el && el.textContent.trim().length > 5) {
      return el.textContent.trim();
    }
  }

  return null;
}

// ─── MutationObserver ────────────────────────────
// Educational: Watch for DOM changes as Instagram loads new posts
const observer = new MutationObserver((mutations) => {
  const newPostsAdded = mutations.some(m =>
    Array.from(m.addedNodes).some(n =>
      n.nodeType === 1 && (n.tagName === 'ARTICLE' || n.querySelector?.('article'))
    )
  );

  if (newPostsAdded) {
    console.log('[IG Highlighter] New posts detected via MutationObserver');
    // Re-apply active features to new posts
    if (highlightEnabled) applyHighlights();
    if (captionsEnabled) applyCaptionOverlays();
    if (dimAdsEnabled) applyDimAds();
  }
});

// Start observing the main feed area
observer.observe(document.body, {
  childList: true,
  subtree: true
});
