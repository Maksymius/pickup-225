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

// 5. Fetch live jar status from Vercel /api/jar-status (with local preview fallback)
async function loadJarStatus() {
  const raisedEl = document.getElementById('raisedAmount');
  const goalEl = document.getElementById('goalAmount');
  const fillEl = document.getElementById('progressFill');
  const pctEl = document.getElementById('progressPercent');
  const badgeEl = document.getElementById('sourceBadge');

  let data = { source: 'demo', goal: 380000, raised: 214500 };
  try {
    const res = await fetch('/api/jar-status');
    if (res.ok) {
      data = await res.json();
    }
  } catch {
    // Fallback for static preview without serverless runtime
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
      data.source === 'monobank' ? 'Дані: Monobank API (live)' : 'Демо-режим (підключи MONO_TOKEN у Vercel)';
  }
}

initTopoCanvas();
initReveal();
initCopyButtons();
loadJarStatus();
