(() => {
  "use strict";

  const TOTAL_FRAMES = 186;
  const FRAME_DIR = "assets/frames";
  const FRAME_PREFIX = "ezgif-frame-";
  const FRAME_EXT = ".jpg";

  // Frame ranges for subtle camera impact micro-shake when scrubbing through impacts
  const KICK_IMPACT_START = 41;
  const KICK_IMPACT_END = 56;
  const GOAL_IMPACT_START = 128;
  const GOAL_IMPACT_END = 152;

  const scrollTrack = document.getElementById("scrollTrack");
  const canvas = document.getElementById("introCanvas");
  const ctx = canvas.getContext("2d", { alpha: false });
  const cameraRig = document.getElementById("cameraRig");
  const loader = document.getElementById("loader");
  const loaderBar = document.getElementById("loaderBar");
  const scrollCue = document.getElementById("scrollCue");
  const captions = Array.from(document.querySelectorAll(".caption"));

  const frames = new Array(TOTAL_FRAMES);
  let loadedCount = 0;
  let targetFrame = 0;
  let currentFrame = 0;
  let lastRenderedPosition = -1;
  let lastTimestamp = null;
  let rafId = null;

  function initAnimatedCaptions() {
    for (const caption of captions) {
      const textEl = caption.querySelector(".caption-text");
      if (!textEl) continue;

      const mode = caption.dataset.anim;
      const rawText = textEl.textContent.trim();
      textEl.textContent = "";

      if (mode === "char-bounce") {
        let charIndex = 0;
        const words = rawText.split(" ");
        words.forEach((word, wIdx) => {
          const wordWrap = document.createElement("span");
          wordWrap.style.display = "inline-block";
          wordWrap.style.whiteSpace = "nowrap";

          for (const ch of word) {
            const span = document.createElement("span");
            span.className = "char";
            span.style.setProperty("--i", String(charIndex));
            span.textContent = ch;
            wordWrap.appendChild(span);
            charIndex += 1;
          }

          textEl.appendChild(wordWrap);
          if (wIdx < words.length - 1) {
            const space = document.createElement("span");
            space.className = "word-space";
            space.textContent = "\u00A0";
            textEl.appendChild(space);
          }
        });
      } else {
        const words = rawText.split(" ");
        words.forEach((word, idx) => {
          const span = document.createElement("span");
          span.className = "word";
          span.style.setProperty("--i", String(idx));
          span.textContent = word;
          textEl.appendChild(span);

          if (idx < words.length - 1) {
            const space = document.createElement("span");
            space.className = "word-space";
            space.textContent = "\u00A0";
            textEl.appendChild(space);
          }
        });
      }
    }
  }

  function initRevealObserver() {
    const revealEls = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
      revealEls.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.15 }
    );

    revealEls.forEach((el) => observer.observe(el));
  }

  function getFramePath(index) {
    const num = String(index + 1).padStart(3, "0");
    return `${FRAME_DIR}/${FRAME_PREFIX}${num}${FRAME_EXT}`;
  }

  function isFrameReady(index) {
    const img = frames[index];
    return Boolean(img && img.complete && img.naturalWidth > 0);
  }

  function drawBlendedFrame(position) {
    const clamped = Math.min(TOTAL_FRAMES - 1, Math.max(0, position));
    if (Math.abs(clamped - lastRenderedPosition) < 0.002) return;

    const baseIndex = Math.floor(clamped);
    const nextIndex = Math.min(TOTAL_FRAMES - 1, baseIndex + 1);
    const blend = clamped - baseIndex;

    if (!isFrameReady(baseIndex)) return;

    ctx.globalAlpha = 1;
    ctx.drawImage(frames[baseIndex], 0, 0, canvas.width, canvas.height);

    if (nextIndex !== baseIndex && blend > 0.01 && isFrameReady(nextIndex)) {
      ctx.globalAlpha = blend;
      ctx.drawImage(frames[nextIndex], 0, 0, canvas.width, canvas.height);
      ctx.globalAlpha = 1;
    }

    lastRenderedPosition = clamped;
  }

  function updateCaptions(frameIndex) {
    for (const el of captions) {
      const start = Number(el.dataset.start);
      const end = Number(el.dataset.end);
      el.classList.toggle("is-active", frameIndex >= start && frameIndex <= end);
    }
    scrollCue.classList.toggle("is-hidden", frameIndex > 4);
  }

  function updateCameraShake(frameIndex, velocity, timestamp) {
    const motionFactor = Math.min(1, Math.abs(velocity) * 0.45);
    let intensity = 0;

    if (frameIndex >= KICK_IMPACT_START && frameIndex <= KICK_IMPACT_END) {
      const t = (frameIndex - KICK_IMPACT_START) / (KICK_IMPACT_END - KICK_IMPACT_START);
      intensity = Math.sin(t * Math.PI) * 3.5 * motionFactor;
    } else if (frameIndex >= GOAL_IMPACT_START && frameIndex <= GOAL_IMPACT_END) {
      const t = (frameIndex - GOAL_IMPACT_START) / (GOAL_IMPACT_END - GOAL_IMPACT_START);
      intensity = (1 - t) * 6.0 * motionFactor;
    }

    if (intensity > 0.05) {
      const x = Math.sin(timestamp * 0.09) * intensity;
      const y = Math.cos(timestamp * 0.13) * intensity * 0.8;
      const scale = 1 + intensity * 0.002;
      cameraRig.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
    } else {
      cameraRig.style.transform = "translate3d(0, 0, 0) scale(1)";
    }
  }

  function getScrollTargetFrame() {
    const maxScroll = scrollTrack.offsetHeight - window.innerHeight;
    if (maxScroll <= 0) return 0;

    const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    return progress * (TOTAL_FRAMES - 1);
  }

  function tick(timestamp) {
    if (lastTimestamp === null) {
      lastTimestamp = timestamp;
    }
    const dt = Math.min(50, Math.max(1, timestamp - lastTimestamp));
    lastTimestamp = timestamp;

    const diff = targetFrame - currentFrame;
    const smoothing = 1 - Math.exp(-dt * 0.011);

    if (Math.abs(diff) < 0.01) {
      currentFrame = targetFrame;
    } else {
      currentFrame += diff * smoothing;
    }

    const rounded = Math.round(currentFrame);
    drawBlendedFrame(currentFrame);
    updateCaptions(rounded);
    updateCameraShake(rounded, diff, timestamp);

    if (Math.abs(targetFrame - currentFrame) >= 0.01) {
      rafId = requestAnimationFrame(tick);
    } else {
      cameraRig.style.transform = "translate3d(0, 0, 0) scale(1)";
      lastTimestamp = null;
      rafId = null;
    }
  }

  function scheduleRender() {
    targetFrame = getScrollTargetFrame();
    if (rafId === null) {
      lastTimestamp = null;
      rafId = requestAnimationFrame(tick);
    }
  }

  function preloadFrames() {
    return new Promise((resolve) => {
      for (let i = 0; i < TOTAL_FRAMES; i++) {
        const img = new Image();
        img.decoding = "async";

        const onSettle = () => {
          loadedCount += 1;
          const pct = Math.round((loadedCount / TOTAL_FRAMES) * 100);
          loaderBar.style.width = `${pct}%`;

          if (loadedCount === TOTAL_FRAMES) {
            resolve();
          }
        };

        img.onload = onSettle;
        img.onerror = onSettle;
        img.src = getFramePath(i);
        frames[i] = img;
      }
    });
  }

  initAnimatedCaptions();
  initRevealObserver();

  window.addEventListener("scroll", scheduleRender, { passive: true });
  window.addEventListener("resize", scheduleRender, { passive: true });

  preloadFrames().then(() => {
    targetFrame = getScrollTargetFrame();
    currentFrame = targetFrame;
    drawBlendedFrame(currentFrame);
    updateCaptions(Math.round(currentFrame));
    loader.classList.add("is-hidden");
  });
})();
