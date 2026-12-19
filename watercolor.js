(() => {
  const root = document.documentElement;
  const body = document.body;
  if (!root || !body) return;

  const reduceQuery = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : { matches: false };
  let reduced = Boolean(reduceQuery.matches);
  const defaultMood = body.dataset.moodDefault || 'calm';
  let baseMood = defaultMood;
  let pointerMood = null;
  let focusMood = null;
  let rafId = 0;
  let targetX = 0;
  let targetY = 0;
  let currentX = 0;
  let currentY = 0;

  function moodFrom(target) {
    if (!(target instanceof Element)) return null;
    const holder = target.closest('[data-mood]');
    return holder && holder !== root ? holder.getAttribute('data-mood') : null;
  }

  function applyMood() {
    const modal = document.querySelector('dialog[open][data-mood]');
    root.dataset.mood = modal?.dataset.mood || pointerMood || focusMood || baseMood;
  }

  window.WatercolorMood = {
    setBaseMood(mood) {
      baseMood = typeof mood === 'string' && mood ? mood : defaultMood;
      applyMood();
    },
    resetMood() {
      baseMood = defaultMood;
      pointerMood = null;
      focusMood = null;
      applyMood();
    },
    get mood() {
      return root.dataset.mood || baseMood;
    },
  };

  document.addEventListener(
    'pointerover',
    (event) => {
      if (event.pointerType === 'touch') return;
      const mood = moodFrom(event.target);
      if (mood === pointerMood) return;
      pointerMood = mood;
      applyMood();
    },
    { passive: true }
  );

  document.addEventListener(
    'focusin',
    (event) => {
      if (event.target instanceof Element && event.target.matches(':focus-visible')) {
        pointerMood = null;
      }
      focusMood = moodFrom(event.target);
      applyMood();
    },
    { passive: true }
  );

  document.addEventListener(
    'focusout',
    (event) => {
      focusMood = moodFrom(event.relatedTarget);
      applyMood();
    },
    { passive: true }
  );

  function resetPointer() {
    targetX = 0;
    targetY = 0;
    currentX = 0;
    currentY = 0;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    root.style.setProperty('--mx', '0');
    root.style.setProperty('--my', '0');
  }

  function stepPointer() {
    rafId = 0;
    if (reduced) {
      resetPointer();
      return;
    }
    currentX += (targetX - currentX) * 0.12;
    currentY += (targetY - currentY) * 0.12;
    root.style.setProperty('--mx', currentX.toFixed(4));
    root.style.setProperty('--my', currentY.toFixed(4));
    if (Math.abs(targetX - currentX) > 0.003 || Math.abs(targetY - currentY) > 0.003) {
      rafId = requestAnimationFrame(stepPointer);
    }
  }

  document.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType === 'touch') return;
      if (!pointerMood) {
        pointerMood = moodFrom(event.target);
        if (pointerMood) applyMood();
      }
      if (reduced) return;
      targetX = Math.max(-1, Math.min(1, (event.clientX / Math.max(window.innerWidth, 1)) * 2 - 1));
      targetY = Math.max(-1, Math.min(1, (event.clientY / Math.max(window.innerHeight, 1)) * 2 - 1));
      if (!rafId) rafId = requestAnimationFrame(stepPointer);
    },
    { passive: true }
  );

  root.addEventListener(
    'pointerleave',
    () => {
      pointerMood = null;
      applyMood();
      if (reduced) {
        resetPointer();
      } else {
        targetX = 0;
        targetY = 0;
        if (!rafId) rafId = requestAnimationFrame(stepPointer);
      }
    },
    { passive: true }
  );

  function handleMotionChange() {
    reduced = Boolean(reduceQuery.matches);
    if (reduced) {
      resetPointer();
      pointerMood = null;
      applyMood();
    }
  }

  if (typeof reduceQuery.addEventListener === 'function') {
    reduceQuery.addEventListener('change', handleMotionChange);
  } else if (typeof reduceQuery.addListener === 'function') {
    reduceQuery.addListener(handleMotionChange);
  }

  root.style.setProperty('--mx', '0');
  root.style.setProperty('--my', '0');
  applyMood();
})();
