(() => {
  const TOTAL_PAGES = 58;
  const pageSrc = (n) => `./assets/images/framora/page-${String(n).padStart(2, '0')}.jpg`;

  const CHAPTERS = [
    { page: 1,  preview: 1,  label: 'Cover' },
    { page: 5,  preview: 5,  label: 'Contents' },
    { page: 7,  preview: 7,  label: 'Introduction' },
    { page: 9,  preview: 10, label: 'Zestique' },
    { page: 13, preview: 14, label: 'Gleam of Love' },
    { page: 17, preview: 18, label: 'Sweet Ease' },
    { page: 21, preview: 22, label: 'Echoes of Youth' },
    { page: 25, preview: 26, label: 'Velocity' },
    { page: 35, preview: 36, label: 'Sacred Interiors' },
    { page: 41, preview: 42, label: 'Silken Wings' },
    { page: 47, preview: 48, label: 'Serene Perch' },
    { page: 51, preview: 52, label: 'Edan View' },
    { page: 57, preview: 57, label: 'Conclusion' },
    { page: 58, preview: 58, label: 'About' }
  ];

  const shell = document.getElementById('flipbookShell');
  const viewport = document.getElementById('bookViewport');
  const spreadEl = document.getElementById('bookSpread');
  const leftPane = document.getElementById('pageLeftPane');
  const rightPane = document.getElementById('pageRightPane');
  const leftImg = document.getElementById('pageLeftImg');
  const rightImg = document.getElementById('pageRightImg');
  const stackLeft = document.getElementById('stackLeft');
  const stackRight = document.getElementById('stackRight');
  const castShadow = document.getElementById('flipCastShadow');
  const auraImg = document.getElementById('bookAuraImg');
  const ghostTitle = document.getElementById('bookGhostTitle');

  const btnPrev = document.getElementById('flipPrev');
  const btnNext = document.getElementById('flipNext');
  const btnGrid = document.getElementById('flipGrid');
  const btnAuto = document.getElementById('flipAuto');
  const btnLayout = document.getElementById('flipLayout');
  const btnZoom = document.getElementById('flipZoom');
  const btnFull = document.getElementById('flipFullscreen');
  const scrubber = document.getElementById('flipScrubber');
  const labelText = document.getElementById('flipLabel');
  const chapterBadge = document.getElementById('flipChapterBadge');
  const chapterBar = document.getElementById('framoraChapters');
  const gridModal = document.getElementById('framoraGridModal');
  const gridBody = document.getElementById('framoraGridBody');
  const gridClose = document.getElementById('framoraGridClose');

  const lightbox = document.getElementById('mediaLightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxTitle = document.getElementById('lightboxTitle');
  const lightboxClose = document.getElementById('lightboxClose');

  if (!shell || !viewport || !spreadEl) return;

  let singleMode = window.innerWidth <= 760;
  let userPinnedMode = false;
  let currentIndex = 0; // Spread index in 2-page mode (0..29) or page index in 1-page mode (0..57)
  let isAnimating = false;
  let autoTimer = null;
  let activeSheet = null;

  const preloaded = new Set();
  function preloadPage(n) {
    if (!n || n < 1 || n > TOTAL_PAGES || preloaded.has(n)) return;
    preloaded.add(n);
    const img = new Image();
    img.src = pageSrc(n);
  }

  function maxIndex() {
    return singleMode ? TOTAL_PAGES - 1 : 29;
  }

  function getSpreadPages(idx) {
    if (singleMode) {
      return { left: null, right: idx + 1, coverMode: true };
    }
    if (idx === 0) return { left: null, right: 1, coverMode: true };
    if (idx === 29) return { left: 58, right: null, coverMode: true };
    return { left: idx * 2, right: idx * 2 + 1, coverMode: false };
  }

  function pageToIndex(pageNum) {
    const p = Math.max(1, Math.min(TOTAL_PAGES, pageNum));
    if (singleMode) return p - 1;
    if (p <= 1) return 0;
    if (p >= 58) return 29;
    return Math.floor(p / 2);
  }

  function currentPrimaryPage() {
    const sp = getSpreadPages(currentIndex);
    return sp.right || sp.left || 1;
  }

  function activeChapterForPage(p) {
    let active = CHAPTERS[0].page;
    for (const ch of CHAPTERS) {
      if (p >= ch.page) active = ch.page;
    }
    return active;
  }

  function renderChapters() {
    chapterBar.innerHTML = '';
    CHAPTERS.forEach((ch) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chapter-pill';
      btn.dataset.page = String(ch.page);
      btn.textContent = ch.label;
      btn.addEventListener('click', () => {
        stopAuto();
        goToPage(ch.page);
      });
      chapterBar.appendChild(btn);
    });
  }

  function setBtnLabel(btn, text) {
    const span = btn?.querySelector('.btn-text');
    if (span) span.textContent = text;
    else if (btn) btn.textContent = text;
  }

  function updateChrome() {
    const sp = getSpreadPages(currentIndex);
    const max = maxIndex();
    scrubber.max = String(max);
    scrubber.value = String(currentIndex);

    btnPrev.disabled = currentIndex <= 0;
    btnNext.disabled = currentIndex >= max;

    if (singleMode) {
      labelText.innerHTML = `Page <strong>${sp.right}</strong> of ${TOTAL_PAGES}`;
    } else if (sp.left && sp.right) {
      labelText.innerHTML = `Pages <strong>${sp.left}–${sp.right}</strong> of ${TOTAL_PAGES}`;
    } else {
      const p = sp.right || sp.left;
      const tag = p === 1 ? 'Cover' : 'Back Cover';
      labelText.innerHTML = `${tag} · Page <strong>${p}</strong> of ${TOTAL_PAGES}`;
    }

    // Scrubber copper fill
    const progress = max > 0 ? currentIndex / max : 0;
    scrubber.style.setProperty('--prog', `${(progress * 100).toFixed(1)}%`);
    if (stackLeft) stackLeft.style.width = '0px';
    if (stackRight) stackRight.style.width = '0px';

    // Highlight active chapter & update badge
    const primaryPage = sp.right || sp.left || 1;
    const activeChap = activeChapterForPage(primaryPage);
    chapterBar.querySelectorAll('.chapter-pill').forEach((pill) => {
      pill.classList.toggle('is-active', Number(pill.dataset.page) === activeChap);
    });
    if (chapterBadge) {
      const chObj = CHAPTERS.find((c) => c.page === activeChap);
      chapterBadge.textContent = chObj ? chObj.label : 'Framora';
    }

    // Update live ambient page aura & outlined chapter watermark behind stage
    if (auraImg) {
      const nextAura = pageSrc(primaryPage);
      if (auraImg.getAttribute('src') !== nextAura) {
        auraImg.src = nextAura;
      }
    }
    if (ghostTitle) {
      const chObj = CHAPTERS.find((c) => c.page === activeChap);
      const nextWord = chObj ? (chObj.label === 'Cover' ? 'FRAMORA' : chObj.label.toUpperCase()) : 'FRAMORA';
      if (ghostTitle.textContent !== nextWord) {
        ghostTitle.textContent = nextWord;
      }
    }

    setBtnLabel(btnLayout, singleMode ? '2-Page Spread' : '1-Page View');

    // Preload nearby pages
    const center = sp.right || sp.left || 1;
    for (let offset = -4; offset <= 6; offset++) {
      preloadPage(center + offset);
    }
  }

  function applyStaticSpread(idx) {
    const sp = getSpreadPages(idx);
    viewport.classList.toggle('is-single', singleMode);
    spreadEl.classList.toggle('is-cover-mode', sp.coverMode);

    if (sp.left) {
      leftPane.hidden = false;
      leftImg.src = pageSrc(sp.left);
      leftImg.alt = `Framora page ${sp.left}`;
    } else {
      leftPane.hidden = true;
      leftImg.removeAttribute('src');
    }

    if (sp.right) {
      rightPane.hidden = false;
      rightImg.src = pageSrc(sp.right);
      rightImg.alt = `Framora page ${sp.right}`;
    } else {
      rightPane.hidden = true;
      rightImg.removeAttribute('src');
    }

    updateChrome();
  }

  function clearActiveSheet() {
    if (activeSheet && activeSheet.parentNode) {
      activeSheet.parentNode.removeChild(activeSheet);
    }
    activeSheet = null;
    castShadow.className = 'flip-cast-shadow';
    castShadow.style.opacity = '';
    spreadEl.style.transition = '';
    isAnimating = false;
  }

  function createTurnSheet(dir, fromSp, toSp, instantCoverExpand) {
    const sheet = document.createElement('div');
    sheet.className = `flip-sheet dir-${dir}`;

    const front = document.createElement('div');
    front.className = 'flip-face flip-face-front';
    const frontImg = document.createElement('img');
    frontImg.draggable = false;
    const frontShade = document.createElement('div');
    frontShade.className = 'flip-shade';
    front.appendChild(frontImg);
    front.appendChild(frontShade);

    const back = document.createElement('div');
    back.className = 'flip-face flip-face-back';
    const backImg = document.createElement('img');
    backImg.draggable = false;
    const backShade = document.createElement('div');
    backShade.className = 'flip-shade';
    back.appendChild(backImg);
    back.appendChild(backShade);

    sheet.appendChild(front);
    sheet.appendChild(back);

    if (singleMode) {
      const pageNum = dir === 'next' ? fromSp.right : toSp.right;
      frontImg.src = pageSrc(pageNum);
      backImg.src = pageSrc(pageNum);
      backImg.style.opacity = '0.18';
      back.style.background = '#efe9df';
      if (dir === 'next') {
        rightPane.hidden = false;
        rightImg.src = pageSrc(toSp.right);
      } else {
        rightPane.hidden = false;
        rightImg.src = pageSrc(fromSp.right);
      }
      sheet.style.transform = dir === 'next' ? 'rotateY(0deg)' : 'rotateY(-165deg)';
      sheet.style.opacity = dir === 'next' ? '1' : '0.2';
      castShadow.className = `flip-cast-shadow is-active shadow-${dir}`;
    } else {
      spreadEl.classList.remove('is-cover-mode');
      if (dir === 'next') {
        leftPane.hidden = false;
        leftImg.src = pageSrc(fromSp.left || toSp.left);
        if (toSp.right) {
          rightPane.hidden = false;
          rightImg.src = pageSrc(toSp.right);
        } else {
          rightPane.hidden = true;
        }
        frontImg.src = pageSrc(fromSp.right);
        backImg.src = pageSrc(toSp.left);
      } else {
        if (toSp.left) {
          leftPane.hidden = false;
          leftImg.src = pageSrc(toSp.left);
        } else {
          leftPane.hidden = true;
        }
        rightPane.hidden = false;
        rightImg.src = pageSrc(fromSp.right || toSp.right);
        frontImg.src = pageSrc(fromSp.left);
        backImg.src = pageSrc(toSp.right);
      }
      sheet.style.transform = 'rotateY(0deg)';
      castShadow.className = `flip-cast-shadow is-active shadow-${dir}`;
    }

    spreadEl.appendChild(sheet);
    activeSheet = sheet;
    return sheet;
  }

  function finishSheetTransition(sheet, commit, targetIdx) {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      if (commit) currentIndex = targetIdx;
      clearActiveSheet();
      applyStaticSpread(currentIndex);
    };
    sheet.addEventListener('transitionend', finish, { once: true });
    setTimeout(finish, 620);
  }

  function animateToIndex(targetIdx) {
    const max = maxIndex();
    targetIdx = Math.max(0, Math.min(max, targetIdx));
    if (targetIdx === currentIndex || isAnimating) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion || Math.abs(targetIdx - currentIndex) > 1) {
      currentIndex = targetIdx;
      applyStaticSpread(currentIndex);
      return;
    }

    const dir = targetIdx > currentIndex ? 'next' : 'prev';
    const fromSp = getSpreadPages(currentIndex);
    const toSp = getSpreadPages(targetIdx);

    isAnimating = true;
    const sheet = createTurnSheet(dir, fromSp, toSp, false);
    void sheet.offsetWidth;

    if (singleMode) {
      sheet.style.transition = 'transform 520ms cubic-bezier(0.28, 0.08, 0.22, 1), opacity 520ms ease';
      sheet.style.transform = dir === 'next' ? 'rotateY(-165deg)' : 'rotateY(0deg)';
      sheet.style.opacity = dir === 'next' ? '0.15' : '1';
    } else {
      sheet.style.transition = 'transform 580ms cubic-bezier(0.26, 0.08, 0.22, 1)';
      sheet.style.transform = dir === 'next' ? 'rotateY(-180deg)' : 'rotateY(180deg)';
    }

    currentIndex = targetIdx;
    updateChrome();
    finishSheetTransition(sheet, false, targetIdx);
  }

  function next() {
    animateToIndex(currentIndex + 1);
  }

  function prev() {
    animateToIndex(currentIndex - 1);
  }

  function goToPage(pageNum) {
    const idx = pageToIndex(pageNum);
    if (Math.abs(idx - currentIndex) === 1) {
      animateToIndex(idx);
    } else {
      clearActiveSheet();
      currentIndex = idx;
      applyStaticSpread(currentIndex);
    }
  }

  function stopAuto() {
    if (autoTimer) {
      clearInterval(autoTimer);
      autoTimer = null;
    }
    btnAuto.classList.remove('is-active');
    setBtnLabel(btnAuto, 'Auto Play');
  }

  function toggleAuto() {
    if (autoTimer) {
      stopAuto();
      return;
    }
    if (currentIndex >= maxIndex()) {
      currentIndex = 0;
      applyStaticSpread(0);
    }
    btnAuto.classList.add('is-active');
    setBtnLabel(btnAuto, 'Pause');
    autoTimer = setInterval(() => {
      if (currentIndex >= maxIndex()) {
        stopAuto();
        return;
      }
      next();
    }, 3400);
  }

  function openLightbox(src, title) {
    if (!lightbox) return;
    lightboxImg.src = src;
    lightboxImg.alt = title;
    lightboxTitle.textContent = title;
    lightbox.showModal();
  }

  function openGridModal() {
    if (!gridModal || !gridBody) return;
    const activePage = currentPrimaryPage();
    if (!gridBody.childElementCount) {
      for (let p = 1; p <= TOTAL_PAGES; p++) {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'grid-page-card';
        card.dataset.page = String(p);
        const img = document.createElement('img');
        img.src = pageSrc(p);
        img.alt = `Framora page ${p}`;
        img.loading = 'lazy';
        const cap = document.createElement('span');
        const chObj = CHAPTERS.find((c) => c.page === p);
        cap.textContent = chObj ? `${p} · ${chObj.label}` : `Page ${p}`;
        card.appendChild(img);
        card.appendChild(cap);
        card.addEventListener('click', () => {
          stopAuto();
          goToPage(p);
          gridModal.close();
        });
        gridBody.appendChild(card);
      }
    }
    gridBody.querySelectorAll('.grid-page-card').forEach((card) => {
      card.classList.toggle('is-current', Number(card.dataset.page) === activePage);
    });
    gridModal.showModal();
  }

  // Event Wiring
  btnPrev.addEventListener('click', () => { stopAuto(); prev(); });
  btnNext.addEventListener('click', () => { stopAuto(); next(); });
  if (btnGrid) btnGrid.addEventListener('click', () => { stopAuto(); openGridModal(); });
  if (gridClose) gridClose.addEventListener('click', () => gridModal?.close());
  if (gridModal) {
    gridModal.addEventListener('click', (e) => {
      if (e.target === gridModal) gridModal.close();
    });
  }
  btnAuto.addEventListener('click', toggleAuto);

  let justDragged = false;
  let isDraggingPage = false;

  leftPane.addEventListener('click', () => {
    if (justDragged) return;
    stopAuto();
    prev();
  });

  rightPane.addEventListener('click', () => {
    if (justDragged) return;
    stopAuto();
    if (singleMode) {
      if (currentIndex < maxIndex()) next();
      else prev();
    } else {
      next();
    }
  });

  scrubber.addEventListener('input', (e) => {
    stopAuto();
    clearActiveSheet();
    currentIndex = Number(e.target.value);
    applyStaticSpread(currentIndex);
  });

  btnLayout.addEventListener('click', () => {
    stopAuto();
    clearActiveSheet();
    const anchorPage = currentPrimaryPage();
    singleMode = !singleMode;
    userPinnedMode = true;
    currentIndex = pageToIndex(anchorPage);
    applyStaticSpread(currentIndex);
  });

  btnZoom.addEventListener('click', () => {
    stopAuto();
    const sp = getSpreadPages(currentIndex);
    const page = sp.right || sp.left || 1;
    openLightbox(pageSrc(page), `Framora · Page ${page} of ${TOTAL_PAGES}`);
  });

  btnFull.addEventListener('click', () => {
    if (!document.fullscreenElement) {
      shell.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  });

  document.addEventListener('fullscreenchange', () => {
    setBtnLabel(btnFull, document.fullscreenElement ? 'Exit Fullscreen' : 'Fullscreen');
  });

  // Keyboard support inside or near flipbook
  shell.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); stopAuto(); next(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); stopAuto(); prev(); }
    else if (e.key === 'Home') { e.preventDefault(); stopAuto(); goToPage(1); }
    else if (e.key === 'End') { e.preventDefault(); stopAuto(); goToPage(TOTAL_PAGES); }
  });

  // Interactive Grab-and-Drag Live 3D Page Turn (mouse & touch)
  const drag = {
    active: false,
    started: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    startTime: 0,
    dir: 'next',
    targetIdx: 0,
    progress: 0,
    width: 600,
    sheet: null
  };

  function applyDragProgress(p) {
    if (!drag.sheet) return;
    const clamped = Math.max(0, Math.min(1, p));
    drag.progress = clamped;
    if (singleMode) {
      const deg = drag.dir === 'next' ? -165 * clamped : -165 * (1 - clamped);
      const op = drag.dir === 'next' ? 1 - clamped * 0.85 : 0.2 + clamped * 0.8;
      drag.sheet.style.transform = `rotateY(${deg.toFixed(2)}deg)`;
      drag.sheet.style.opacity = op.toFixed(2);
    } else {
      const deg = drag.dir === 'next' ? -180 * clamped : 180 * clamped;
      drag.sheet.style.transform = `rotateY(${deg.toFixed(2)}deg)`;
    }
    castShadow.style.opacity = Math.sin(clamped * Math.PI).toFixed(2);
  }

  function endDrag(clientX, canceled) {
    if (!drag.active) return;
    drag.active = false;
    isDraggingPage = false;
    viewport.classList.remove('is-dragging');
    try { viewport.releasePointerCapture(drag.pointerId); } catch {}

    if (!drag.started || !drag.sheet) {
      drag.started = false;
      return;
    }

    justDragged = true;
    setTimeout(() => { justDragged = false; }, 80);

    const dx = clientX - drag.startX;
    const elapsed = performance.now() - drag.startTime;
    const shouldCommit = !canceled && (drag.progress >= 0.24 || (Math.abs(dx) > 36 && elapsed < 260));
    const sheet = drag.sheet;
    drag.sheet = null;
    drag.started = false;

    isAnimating = true;
    void sheet.offsetWidth;

    if (singleMode) {
      sheet.style.transition = 'transform 340ms cubic-bezier(0.24, 0.08, 0.22, 1), opacity 340ms ease';
      if (shouldCommit) {
        sheet.style.transform = drag.dir === 'next' ? 'rotateY(-165deg)' : 'rotateY(0deg)';
        sheet.style.opacity = drag.dir === 'next' ? '0.15' : '1';
      } else {
        sheet.style.transform = drag.dir === 'next' ? 'rotateY(0deg)' : 'rotateY(-165deg)';
        sheet.style.opacity = drag.dir === 'next' ? '1' : '0.2';
      }
    } else {
      sheet.style.transition = 'transform 360ms cubic-bezier(0.24, 0.08, 0.22, 1)';
      if (shouldCommit) {
        sheet.style.transform = drag.dir === 'next' ? 'rotateY(-180deg)' : 'rotateY(180deg)';
      } else {
        sheet.style.transform = 'rotateY(0deg)';
      }
    }

    if (shouldCommit) {
      currentIndex = drag.targetIdx;
      updateChrome();
    }
    finishSheetTransition(sheet, false, drag.targetIdx);
  }

  viewport.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || isAnimating) return;
    drag.active = true;
    drag.started = false;
    drag.pointerId = e.pointerId;
    drag.startX = e.clientX;
    drag.startY = e.clientY;
    drag.startTime = performance.now();
    drag.progress = 0;
    drag.sheet = null;
    drag.width = viewport.getBoundingClientRect().width || 600;
  });

  viewport.addEventListener('pointermove', (e) => {
    if (!drag.active || e.pointerId !== drag.pointerId) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;

    if (!drag.started) {
      if (Math.abs(dx) < 8) return;
      if (Math.abs(dy) > Math.abs(dx) * 1.15) {
        drag.active = false;
        return;
      }
      const dir = dx < 0 ? 'next' : 'prev';
      const targetIdx = dir === 'next' ? currentIndex + 1 : currentIndex - 1;
      if (targetIdx < 0 || targetIdx > maxIndex()) {
        drag.active = false;
        return;
      }
      stopAuto();
      drag.started = true;
      isDraggingPage = true;
      drag.dir = dir;
      drag.targetIdx = targetIdx;
      viewport.style.transform = '';
      viewport.classList.add('is-dragging');
      try { viewport.setPointerCapture(e.pointerId); } catch {}
      drag.sheet = createTurnSheet(dir, getSpreadPages(currentIndex), getSpreadPages(targetIdx), true);
      drag.sheet.style.transition = 'none';
    }

    const span = singleMode ? Math.max(180, drag.width * 0.65) : Math.max(220, drag.width * 0.44);
    const raw = drag.dir === 'next' ? (-dx / span) : (dx / span);
    applyDragProgress(raw);
  });

  viewport.addEventListener('pointerup', (e) => {
    if (e.pointerId === drag.pointerId) endDrag(e.clientX, false);
  });

  viewport.addEventListener('pointercancel', (e) => {
    if (e.pointerId === drag.pointerId) endDrag(e.clientX, true);
  });

  window.addEventListener('resize', () => {
    if (userPinnedMode) return;
    const shouldSingle = window.innerWidth <= 760;
    if (shouldSingle !== singleMode) {
      const anchorPage = currentPrimaryPage();
      singleMode = shouldSingle;
      currentIndex = pageToIndex(anchorPage);
      clearActiveSheet();
      applyStaticSpread(currentIndex);
    }
  });

  // Resume & general lightbox triggers
  document.querySelectorAll('[data-lightbox-src]').forEach((el) => {
    el.addEventListener('click', () => {
      openLightbox(el.dataset.lightboxSrc, el.dataset.lightboxTitle || 'Preview');
    });
  });

  // Subtle interactive 3D tilt & sheen on resume preview card
  const resumeStage = document.getElementById('resumeStage');
  const resumePreviewBtn = document.getElementById('resumePreviewBtn');
  if (resumeStage && resumePreviewBtn && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    resumeStage.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const rect = resumePreviewBtn.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const xPct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const yPct = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      const ry = ((xPct - 0.5) * 6).toFixed(2);
      const rx = ((0.5 - yPct) * 5).toFixed(2);
      resumePreviewBtn.style.setProperty('--rx', `${rx}deg`);
      resumePreviewBtn.style.setProperty('--ry', `${ry}deg`);
      resumePreviewBtn.style.setProperty('--mx', `${(xPct * 100).toFixed(1)}%`);
      resumePreviewBtn.style.setProperty('--my', `${(yPct * 100).toFixed(1)}%`);
    });
    resumeStage.addEventListener('pointerleave', () => {
      resumePreviewBtn.style.setProperty('--rx', '0deg');
      resumePreviewBtn.style.setProperty('--ry', '0deg');
    });
  }

  if (lightbox && lightboxClose) {
    lightboxClose.addEventListener('click', () => lightbox.close());
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) lightbox.close();
    });
  }

  // Subtle 3D specular tilt on book stage
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduceMotion) {
    shell.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || isAnimating || isDraggingPage) return;
      const rect = viewport.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      const clampedX = Math.max(-1, Math.min(1, nx));
      const clampedY = Math.max(-1, Math.min(1, ny));
      viewport.style.transform = `perspective(2400px) rotateY(${(clampedX * 2.4).toFixed(2)}deg) rotateX(${(-clampedY * 1.8).toFixed(2)}deg)`;
      if (ghostTitle) {
        ghostTitle.style.transform = `translate3d(calc(-50% + ${(clampedX * -18).toFixed(1)}px), calc(-50% + ${(clampedY * -10).toFixed(1)}px), 0)`;
      }
    });
    shell.addEventListener('pointerleave', () => {
      viewport.style.transform = '';
      if (ghostTitle) {
        ghostTitle.style.transform = '';
      }
    });
  }

  // Smooth scroll-reveal animations
  const revealEls = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -32px 0px' });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  // Scroll progress bar & active navbar highlight
  const scrollProgress = document.getElementById('scrollProgress');
  const navLinks = Array.from(document.querySelectorAll('.vnav a[href^="#"]'));
  const navSections = navLinks
    .map((link) => ({ link, section: document.querySelector(link.getAttribute('href')) }))
    .filter((item) => item.section);

  let scrollTicking = false;
  function updateScrollUI() {
    scrollTicking = false;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    if (scrollProgress && maxScroll > 0) {
      const pct = Math.max(0, Math.min(1, window.scrollY / maxScroll));
      scrollProgress.style.transform = `scaleX(${pct.toFixed(4)})`;
    }
    const marker = window.scrollY + window.innerHeight * 0.35;
    let activeLink = null;
    for (const item of navSections) {
      if (item.section.offsetTop <= marker) activeLink = item.link;
    }
    navLinks.forEach((l) => l.classList.toggle('is-active', l === activeLink));
  }

  window.addEventListener('scroll', () => {
    if (!scrollTicking) {
      scrollTicking = true;
      requestAnimationFrame(updateScrollUI);
    }
  }, { passive: true });
  updateScrollUI();

  // Interactive cursor spotlight across bento & work cards
  if (!reduceMotion) {
    document.querySelectorAll('.worklist article, .edu-panel, .exp-bento, .resume-sheet-card').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') return;
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--cx', `${(e.clientX - rect.left).toFixed(1)}px`);
        card.style.setProperty('--cy', `${(e.clientY - rect.top).toFixed(1)}px`);
      });
    });
  }

  // Initialize
  renderChapters();
  applyStaticSpread(0);
})();
