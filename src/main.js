// Minimalist tactical landing interactions & live Monobank jar polling

function formatUah(value) {
  return `${Math.round(value).toLocaleString('uk-UA')} ₴`;
}

function animateValue(el, start, end, duration = 900) {
  const startTime = performance.now();
  function tick(now) {
    const progress = Math.min((now - startTime) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = start + (end - start) * eased;
    el.textContent = formatUah(current);
    if (progress < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

// 1. Cursor spotlight effect
const spotlight = document.getElementById('spotlight');
window.addEventListener('pointermove', (e) => {
  if (!spotlight) return;
  spotlight.style.background = `radial-gradient(520px circle at ${e.clientX}px ${e.clientY}px, rgba(163, 230, 53, 0.065), transparent 65%)`;
});

// 2. Subtle animated topographic contour lines
function initTopoCanvas() {
  const canvas = document.getElementById('topoCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let w = 0;
  let h = 0;
  let phase = 0;

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(163, 230, 53, 0.14)';
    ctx.lineWidth = 1;

    const lines = 7;
    for (let i = 0; i < lines; i++) {
      ctx.beginPath();
      const baseY = (h / (lines + 1)) * (i + 1);
      for (let x = 0; x <= w; x += 24) {
        const y =
          baseY +
          Math.sin(x * 0.004 + phase + i * 0.8) * 28 +
          Math.cos(x * 0.002 - phase * 0.6 + i) * 18;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    phase += 0.004;
    requestAnimationFrame(draw);
  }

  window.addEventListener('resize', resize);
  resize();
  draw();
}

// 3. Scroll reveal
function initReveal() {
  const els = document.querySelectorAll('.reveal');
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );
  els.forEach((el) => observer.observe(el));
}

// 4. Copy requisites with toast
function initCopyButtons() {
  const toast = document.getElementById('toast');
  let toastTimer = null;

  document.querySelectorAll('.copy-card').forEach((btn) => {
    btn.addEventListener('click', () => {
      const value = btn.dataset.copy;
      if (navigator.clipboard) {
        navigator.clipboard.writeText(value).catch(() => {});
      }
      if (toast) {
        toast.textContent = `Скопійовано: ${value}`;
        toast.classList.remove('opacity-0', 'translate-y-4');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
          toast.classList.add('opacity-0', 'translate-y-4');
        }, 2000);
      }
    });
  });
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (s) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[s]));
}

function toYouTubeEmbed(url) {
  try {
    const u = new URL(url);
    if (u.hostname.includes('youtu.be')) {
      return `https://www.youtube.com/embed/${u.pathname.slice(1)}`;
    }
    if (u.hostname.includes('youtube.com')) {
      if (u.pathname.startsWith('/shorts/')) {
        return `https://www.youtube.com/embed/${u.pathname.split('/')[2]}`;
      }
      const v = u.searchParams.get('v');
      if (v) return `https://www.youtube.com/embed/${v}`;
      if (u.pathname.startsWith('/embed/')) return url;
    }
  } catch {
    return null;
  }
  return null;
}

function renderVideoAndReports(localOverride) {
  const videoBox = document.getElementById('videoContainer');
  const videoUrl = localOverride?.videoUrl?.trim();
  if (videoBox && videoUrl) {
    const ytEmbed = toYouTubeEmbed(videoUrl);
    if (ytEmbed) {
      videoBox.innerHTML = `<iframe src="${escapeHtml(ytEmbed)}" class="w-full h-full" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;
    } else {
      videoBox.innerHTML = `<video src="${escapeHtml(videoUrl)}" controls playsinline class="w-full h-full object-cover"></video>`;
    }
  }

  const defaultReports = [
    {
      date: '2026-12-16',
      title: 'Підбір та огляд пікапа 4×4',
      status: 'Виконано',
      amount: '15 000 ₴',
      note: 'Перевірено раму, дизельний двигун і роздатку. Авто зарезервовано під 1-шу розвідувальну роту.',
    },
    {
      date: '2026-12-19',
      title: 'Комплект грязьової гуми та ТО',
      status: 'У процесі',
      amount: '32 000 ₴',
      note: 'Замовлено фільтри, масла, ремені та позашляхову гуму перед виїздом на позиції.',
    },
  ];

  const reports = localOverride?.reports?.length ? localOverride.reports : defaultReports;
  const listEl = document.getElementById('reportsList');
  if (listEl) {
    listEl.innerHTML = reports
      .map(
        (r) => `
      <div class="p-4 rounded-2xl bg-zinc-900/50 border border-zinc-800/90 space-y-1.5">
        <div class="flex items-center justify-between gap-2">
          <span class="font-medium text-white text-sm">${escapeHtml(r.title)}</span>
          <span class="text-[11px] font-mono px-2 py-0.5 rounded-full bg-zinc-800 text-lime-300 shrink-0">${escapeHtml(r.status)}</span>
        </div>
        ${r.note ? `<p class="text-xs text-zinc-400 leading-relaxed">${escapeHtml(r.note)}</p>` : ''}
        <div class="flex items-center justify-between text-[11px] font-mono text-zinc-500 pt-1">
          <span>${escapeHtml(r.date || '')}</span>
          ${r.amount ? `<span class="text-zinc-300">${escapeHtml(r.amount)}</span>` : ''}
        </div>
      </div>`
      )
      .join('');
  }
}

// 5. Fetch live jar status from Vercel /api/jar-status (with localStorage/demo fallback)
async function loadJarStatus() {
  const raisedEl = document.getElementById('raisedAmount');
  const goalEl = document.getElementById('goalAmount');
  const fillEl = document.getElementById('progressFill');
  const pctEl = document.getElementById('progressPercent');
  const badgeEl = document.getElementById('sourceBadge');

  let localOverride = null;
  try {
    const raw = localStorage.getItem('pickup225_state');
    if (raw) localOverride = JSON.parse(raw);
  } catch {
    // ignore storage errors
  }

  renderVideoAndReports(localOverride);

  let data = {
    source: 'demo',
    goal: localOverride?.goal ?? 380000,
    raised: localOverride?.raised ?? 214500,
  };

  try {
    const res = await fetch('/api/jar-status');
    if (res.ok) {
      const apiData = await res.json();
      if (apiData.source === 'monobank' || !localOverride) {
        data = apiData;
      }
    }
  } catch {
    // Fallback for static preview without serverless runtime
  }

  if (localOverride) {
    const jarLink = document.getElementById('jarLink');
    if (jarLink && localOverride.jarUrl) jarLink.href = localOverride.jarUrl;
    const copyCards = document.querySelectorAll('.copy-card');
    const values = [localOverride.card, localOverride.iban, localOverride.usdt];
    copyCards.forEach((card, i) => {
      if (values[i]) {
        card.dataset.copy = values[i];
        const valEl = card.querySelector('div:last-child');
        if (valEl) valEl.textContent = values[i];
      }
    });
  }

  const pct = Math.min(100, Math.round((data.raised / data.goal) * 100));
  if (raisedEl) animateValue(raisedEl, 0, data.raised);
  if (goalEl) goalEl.textContent = formatUah(data.goal);
  if (fillEl) {
    requestAnimationFrame(() => {
      fillEl.style.width = `${pct}%`;
    });
  }
  if (pctEl) pctEl.textContent = `${pct}% зібрано`;
  if (badgeEl) {
    badgeEl.textContent =
      data.source === 'monobank'
        ? 'Дані: Monobank API (live)'
        : localOverride
          ? 'Локально оновлено через Адмінку'
          : 'Демо-режим (підключи MONO_TOKEN у Vercel)';
  }
}

initTopoCanvas();
initReveal();
initCopyButtons();
loadJarStatus();
