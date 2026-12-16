document.addEventListener('DOMContentLoaded', () => {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ── 1. Top-Layer Dialog Exit & Light-Dismiss Helpers (Modern Web Guidance) ──
  let supportsDisplayTransition;
  function canTransitionDisplay() {
    if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
    if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
      supportsDisplayTransition = false;
      return false;
    }
    const probe = document.createElement('div');
    probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
    document.body.appendChild(probe);
    getComputedStyle(probe).display;
    probe.style.display = 'none';
    supportsDisplayTransition = getComputedStyle(probe).display === 'block';
    probe.remove();
    return supportsDisplayTransition;
  }

  function supportsTopLayerExit() {
    return Boolean(window.CSS?.supports?.('overlay', 'auto') && canTransitionDisplay());
  }

  async function closeTopLayer(dialog) {
    if (!dialog || !dialog.open) return;
    if (!reducedMotion && !supportsTopLayerExit()) {
      dialog.setAttribute('data-closing', '');
      const animations = dialog.getAnimations({ subtree: true });
      if (animations.length > 0) {
        await Promise.race([
          Promise.allSettled(animations.map((a) => a.finished)),
          new Promise((r) => setTimeout(r, 400)),
        ]);
      }
      if (!dialog.hasAttribute('data-closing')) return;
      dialog.removeAttribute('data-closing');
    }
    dialog.close();
  }

  function setupDialog(dialog) {
    if (!dialog) return;

    dialog.addEventListener('cancel', (event) => {
      event.preventDefault();
      closeTopLayer(dialog);
    });

    // Fallback for browsers without native closedby="any"
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const outside = (e) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => {
        pressedOutside = outside(e);
      });
      dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && outside(e)) closeTopLayer(dialog);
      });
    }
  }

  // ── 2. Mobile Navigation Drawer (<dialog>) ──
  const mobileNav = document.getElementById('mobile-nav');
  const mobileOpen = document.getElementById('mobile-nav-open');
  const mobileClose = document.getElementById('mobile-nav-close');

  if (mobileNav) {
    setupDialog(mobileNav);

    const syncMobileExpanded = () => {
      if (mobileOpen) mobileOpen.setAttribute('aria-expanded', String(mobileNav.open));
    };

    if (mobileOpen) {
      mobileOpen.addEventListener('click', () => {
        mobileNav.showModal();
        syncMobileExpanded();
      });
    }

    if (mobileClose) {
      mobileClose.addEventListener('click', () => closeTopLayer(mobileNav));
    }

    mobileNav.addEventListener('close', syncMobileExpanded);

    mobileNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        if (mobileNav.open) closeTopLayer(mobileNav);
      });
    });
  }

  // ── 3. Sticky Header Scroll & Active Section Highlight ──
  const stickyHeader = document.querySelector('.cd-header');
  const navLinks = Array.from(document.querySelectorAll('.cd-nav a[href^="#"]'));
  const observedSections = navLinks
    .map((link) => document.querySelector(link.getAttribute('href')))
    .filter(Boolean);

  if (stickyHeader) {
    const onScroll = () => {
      stickyHeader.classList.toggle('nav-scrolled', window.scrollY > 36);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  if (observedSections.length > 0 && 'IntersectionObserver' in window) {
    const sectionObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const id = `#${entry.target.id}`;
          navLinks.forEach((link) => {
            link.classList.toggle('is-active', link.getAttribute('href') === id);
          });
        }
      },
      { rootMargin: '-35% 0px -55% 0px' }
    );
    observedSections.forEach((sec) => sectionObserver.observe(sec));
  }

  // ── 4. Ambient Pointer Spotlight (Desktop, non-reduced motion) ──
  const mouseGlow = document.getElementById('mouse-glow');
  if (mouseGlow && !reducedMotion && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    let rafId = null;
    let pointerX = 0;
    let pointerY = 0;

    window.addEventListener(
      'mousemove',
      (e) => {
        pointerX = e.clientX;
        pointerY = e.clientY;
        if (rafId) return;
        rafId = requestAnimationFrame(() => {
          mouseGlow.style.setProperty('--glow-x', `${pointerX}px`);
          mouseGlow.style.setProperty('--glow-y', `${pointerY}px`);
          mouseGlow.classList.add('is-active');
          rafId = null;
        });
      },
      { passive: true }
    );
  }

  // ── 5. Hero Interactive Telemetry Console ──
  const telemetryData = {
    ops: {
      k1Label: 'Hours saved / week',
      k1Val: '18',
      k2Label: 'Manual ops eliminated',
      k2Val: '82',
      k3Label: 'Pipeline conversion',
      k3Val: '34',
      k4Val: '42ms',
      progress: '78%',
      status: 'ORCHESTRATOR: ACTIVE · ZERO ERRORS',
      load: 'THROUGHPUT: 94.6%',
    },
    funnel: {
      k1Label: 'Qualified leads / mo',
      k1Val: '64',
      k2Label: 'Drop-off reduction',
      k2Val: '46',
      k3Label: 'Revenue lift',
      k3Val: '40',
      k4Val: '0.6s',
      progress: '88%',
      status: 'CONVERSION_STACK: OPTIMIZED · CWV 99',
      load: 'LCP: 620ms',
    },
    pipeline: {
      k1Label: 'Team hours freed / wk',
      k1Val: '25',
      k2Label: 'Data entry errors cut',
      k2Val: '100',
      k3Label: 'Sync reliability',
      k3Val: '99.9',
      k4Val: '18ms',
      progress: '94%',
      status: 'EVENT_BUS: STREAMING · SLA NOMINAL',
      load: 'UPTIME: 99.98%',
    },
  };

  const dashTime = document.getElementById('dash-time');
  const dashTasks = document.getElementById('dash-tasks');
  const dashBookings = document.getElementById('dash-bookings');
  const dashStress = document.getElementById('dash-stress');
  const dashProgress = document.getElementById('dash-progress');
  const dashStatus = document.getElementById('dash-status');
  const dashLoad = document.getElementById('dash-load');
  const kpi1Label = document.getElementById('kpi-1-label');
  const kpi2Label = document.getElementById('kpi-2-label');
  const kpi3Label = document.getElementById('kpi-3-label');
  const telemetryTabs = document.querySelectorAll('.cd-console-tab[data-telemetry]');

  telemetryTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const key = tab.dataset.telemetry;
      const d = telemetryData[key];
      if (!d) return;

      telemetryTabs.forEach((t) => t.setAttribute('aria-selected', String(t === tab)));
      if (kpi1Label) kpi1Label.textContent = d.k1Label;
      if (kpi2Label) kpi2Label.textContent = d.k2Label;
      if (kpi3Label) kpi3Label.textContent = d.k3Label;
      if (dashTime) dashTime.textContent = d.k1Val;
      if (dashTasks) dashTasks.textContent = d.k2Val;
      if (dashBookings) dashBookings.textContent = d.k3Val;
      if (dashStress) dashStress.textContent = d.k4Val;
      if (dashProgress) dashProgress.style.width = d.progress;
      if (dashStatus) dashStatus.textContent = d.status;
      if (dashLoad) dashLoad.textContent = d.load;
    });
  });

  // ── 6. ROI Engine Calculator ──
  const hoursInput = document.getElementById('manual-hours');
  const rateInput = document.getElementById('hourly-rate');
  const hoursVal = document.getElementById('hours-val');
  const annualLossText = document.getElementById('annual-loss');
  const weeksLostElem = document.getElementById('weeks-lost');
  const annualHoursElem = document.getElementById('annual-hours');
  const fteSavedElem = document.getElementById('fte-saved');

  function calculateROI() {
    if (!hoursInput || !rateInput || !hoursVal || !annualLossText || !weeksLostElem) return;
    const hours = Math.max(0, parseInt(hoursInput.value, 10) || 0);
    const rate = Math.max(0, parseInt(String(rateInput.value).replace(/[^\d]/g, ''), 10) || 0);

    hoursVal.textContent = `${hours}h`;
    const totalHoursYear = hours * 52;
    const yearlyLoss = totalHoursYear * rate;
    const weeksLost = Math.round(totalHoursYear / 40);
    const fte = (totalHoursYear / 2080).toFixed(1);

    annualLossText.textContent = yearlyLoss.toLocaleString('en-US');
    weeksLostElem.textContent = String(weeksLost);
    if (annualHoursElem) annualHoursElem.textContent = `${totalHoursYear.toLocaleString('en-US')} hrs`;
    if (fteSavedElem) fteSavedElem.textContent = `${fte} FTE`;
  }

  if (hoursInput && rateInput) {
    hoursInput.addEventListener('input', calculateROI);
    rateInput.addEventListener('input', calculateROI);
    calculateROI();
  }

  // ── 7. Footer Year ──
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // ── 8. Copy Email + Native Popover Toast ──
  const emailLink = document.getElementById('copy-email-link');
  const copyToast = document.getElementById('copy-toast');
  let toastTimer = null;

  if (emailLink) {
    emailLink.addEventListener('click', () => {
      if (!navigator.clipboard?.writeText) return;
      navigator.clipboard.writeText('dayo@chimadev.com').then(() => {
        if (copyToast && typeof copyToast.showPopover === 'function') {
          try {
            copyToast.showPopover();
            clearTimeout(toastTimer);
            toastTimer = setTimeout(() => {
              if (copyToast.matches(':popover-open')) copyToast.hidePopover();
            }, 2400);
          } catch (_) {
            // Ignore popover errors if already open or unsupported
          }
        }
      }).catch(() => {});
    });
  }

  // ── 9. Accessible Form Validation & SheetDB Submission (Modern Web Guidance) ──
  const contactForm = document.getElementById('contact-form');
  const formStatus = document.getElementById('form-status');
  const submitBtn = document.getElementById('submit-btn');

  if (contactForm) {
    const linkError = (el, shown) => {
      const errorId = el.dataset.error;
      if (!errorId) return;
      const ids = (el.getAttribute('aria-describedby') || '')
        .split(/\s+/)
        .filter((id) => id && id !== errorId);
      if (shown) ids.push(errorId);
      if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
      else el.removeAttribute('aria-describedby');
    };

    const announcer = document.createElement('div');
    announcer.setAttribute('aria-live', 'polite');
    announcer.classList.add('visually-hidden');
    document.body.append(announcer);
    let announceTimer;
    let announcedField;

    const spokenText = (node) => {
      const copy = node.cloneNode(true);
      copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
      return copy.textContent.replace(/\s+/g, ' ').trim();
    };

    const announceError = (el) => {
      const error = el.dataset.error ? document.getElementById(el.dataset.error) : null;
      if (!error) return;
      const label = el.labels?.[0] ? `${spokenText(el.labels[0])}: ` : '';
      clearTimeout(announceTimer);
      announcer.textContent = '';
      announcedField = el;
      announceTimer = setTimeout(() => {
        announcer.textContent = label + spokenText(error);
      }, 450);
    };

    const supportsUserInvalid = CSS.supports('selector(:user-invalid)');
    const dirtyMap = new WeakMap();
    const flagged = new WeakSet();
    const announced = new WeakSet();

    const syncField = (el, announce = false, forceInvalidState = false) => {
      if (!el.matches?.('input, select, textarea')) return;

      let isInvalid = false;
      if (forceInvalidState) {
        isInvalid = !el.validity.valid;
        el.classList.toggle('user-invalid-fallback', isInvalid);
        el.classList.toggle('user-valid-fallback', !isInvalid);
      } else if (supportsUserInvalid) {
        isInvalid = el.matches(':user-invalid');
      } else {
        const st = dirtyMap.get(el);
        isInvalid = Boolean(st?.hasBlurred && st?.hasInteracted && !el.validity.valid);
        if (st?.hasBlurred && st?.hasInteracted) {
          el.classList.toggle('user-invalid-fallback', isInvalid);
          el.classList.toggle('user-valid-fallback', !isInvalid);
        }
      }

      if (isInvalid) {
        if (announce && !announced.has(el)) {
          announceError(el);
          announced.add(el);
        }
        el.setAttribute('aria-invalid', 'true');
        linkError(el, true);
        flagged.add(el);
      } else {
        el.setAttribute('aria-invalid', 'false');
        linkError(el, false);
        flagged.delete(el);
        announced.delete(el);
        if (el.validity.valid) el.classList.remove('user-invalid-fallback');
        if (announcedField === el) {
          clearTimeout(announceTimer);
          announcer.textContent = '';
        }
      }
    };

    contactForm.querySelectorAll('input, select, textarea').forEach((el) => syncField(el));

    contactForm.addEventListener(
      'blur',
      (e) => {
        const st = dirtyMap.get(e.target) || { hasInteracted: false, hasBlurred: false };
        st.hasBlurred = true;
        dirtyMap.set(e.target, st);
        syncField(e.target, true);
      },
      true
    );

    contactForm.addEventListener('input', (e) => {
      const st = dirtyMap.get(e.target) || { hasInteracted: false, hasBlurred: false };
      st.hasInteracted = true;
      dirtyMap.set(e.target, st);
      if (e.target.hasAttribute('aria-invalid')) syncField(e.target);
    });

    contactForm.addEventListener(
      'change',
      (e) => {
        const st = dirtyMap.get(e.target) || { hasInteracted: false, hasBlurred: false };
        st.hasInteracted = true;
        st.hasBlurred = true;
        dirtyMap.set(e.target, st);
        syncField(e.target, true);
      },
      true
    );

    contactForm.addEventListener('reset', () => {
      setTimeout(() => {
        contactForm.querySelectorAll('input, select, textarea').forEach((el) => {
          dirtyMap.delete(el);
          el.classList.remove('user-invalid-fallback', 'user-valid-fallback');
          syncField(el);
        });
      });
    });

    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();

      const controls = Array.from(contactForm.querySelectorAll('input, select, textarea'));
      if (!contactForm.checkValidity()) {
        let firstInvalid = null;
        controls.forEach((el) => {
          dirtyMap.set(el, { hasInteracted: true, hasBlurred: true });
          syncField(el, false, true);
          if (!firstInvalid && !el.validity.valid) firstInvalid = el;
        });
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Transmitting Proposal Request...';
      }
      if (formStatus) {
        formStatus.hidden = false;
        formStatus.className = 'cd-form-status is-pending';
        formStatus.textContent = 'Submitting project scope...';
      }

      const formData = new FormData(contactForm);
      const data = Object.fromEntries(formData.entries());
      data.date = new Date().toISOString();

      fetch('https://sheetdb.io/api/v1/8h250m0bvd2qo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: [data] }),
      })
        .then((response) => {
          if (!response.ok) throw new Error('Form submission failed');
          if (formStatus) {
            formStatus.className = 'cd-form-status is-success';
            formStatus.textContent = 'Received. ChimaDev will respond within 1 business day.';
          }
          contactForm.reset();
        })
        .catch(() => {
          if (formStatus) {
            formStatus.className = 'cd-form-status is-error';
            formStatus.textContent = 'Delivery interrupted. Please email dayo@chimadev.com directly.';
          }
        })
        .finally(() => {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Request Architecture Proposal';
          }
          setTimeout(() => {
            if (formStatus) formStatus.hidden = true;
          }, 6000);
        });
    });
  }

  // ── 10. ChimaDev AI Concierge (Safe DOM Rendering + IME-Safe Enter) ──
  const chatWindow = document.getElementById('chat-window');
  const chatForm = document.getElementById('chat-form');
  const chatInput = document.getElementById('chat-input');
  const botMode = document.getElementById('bot-mode');
  const botAvatar = document.getElementById('bot-avatar');
  const toggleBtn = document.getElementById('chatbot-toggle');
  const closeBtn = document.getElementById('chatbot-close');
  const chatWidget = document.getElementById('chatbot-window');
  const voiceBtn = document.getElementById('voice-btn');

  if (chatWindow && chatForm && chatInput && botMode && toggleBtn && chatWidget) {
    const STORAGE_KEY = 'chimadev_chat_messages_v2';
    let savedMessages = [];

    const personalities = {
      professional: {
        avatar: 'w-8 h-8 rounded-full bg-cyan-400',
        greet: 'Welcome to ChimaDev Labs. Share your product or automation bottleneck and I can help scope the right sprint.',
      },
      fun: {
        avatar: 'w-8 h-8 rounded-full bg-emerald-400',
        greet: 'Hey builder! Ready to turn manual workflows into autonomous software? Ask me about timelines or sprints.',
      },
      sarcastic: {
        avatar: 'w-8 h-8 rounded-full bg-rose-400',
        greet: 'Let me guess — another spreadsheet holding the company together? Tell me what needs automating.',
      },
    };

    const SYSTEM_PROMPT = `You are the ChimaDev AI Concierge on chima.dev.
ChimaDev is a Silicon Valley-grade AI systems and product engineering agency led by Chima.
Capabilities:
1. Flagship Web Platforms (2-3 weeks)
2. Full-Stack Product Apps & Portals (4-6 weeks)
3. Production AI Agents & RAG
4. Autonomous Workflow Ops
5. Design Systems & Brand Architecture
6. Legacy Portal Modernization
Pricing & Sprints: Fixed-scope Launch Sprints (/summer-offer.html) and monthly Velocity Retainers.
Contact: dayo@chimadev.com or cal.eu/chimadev.
Rules:
- Keep answers crisp, confident, and executive (1-3 sentences max).
- Match the selected tone strictly.
- Direct complex scoping inquiries to dayo@chimadev.com or cal.eu/chimadev.`;

    let chatSessionHistory = [];

    function timestamp() {
      return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }

    function renderMessage({ text, sender, time }, persist = true) {
      const row = document.createElement('div');
      row.className = 'cd-chat-row';

      const avatar = document.createElement('div');
      avatar.className = sender === 'bot' ? botAvatar.className : 'w-6 h-6 rounded-full bg-emerald-400 shrink-0';
      avatar.setAttribute('aria-hidden', 'true');

      const bubble = document.createElement('div');
      bubble.className = 'cd-chat-bubble';

      const msg = document.createElement('div');
      msg.textContent = text;

      const timeEl = document.createElement('div');
      timeEl.className = 'cd-chat-time';
      timeEl.textContent = time;

      bubble.append(msg, timeEl);
      row.append(avatar, bubble);
      chatWindow.appendChild(row);
      chatWindow.scrollTop = chatWindow.scrollHeight;

      if (persist) {
        savedMessages.push({ text, sender, time });
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(savedMessages.slice(-30)));
        } catch (_) {}
      }
    }

    function updateAvatar() {
      if (botAvatar) botAvatar.className = personalities[botMode.value].avatar;
    }

    function loadHistory() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            savedMessages = parsed;
            parsed.forEach((m) => renderMessage(m, false));
            return;
          }
        }
      } catch (_) {}
      renderMessage({ text: personalities[botMode.value].greet, sender: 'bot', time: timestamp() });
    }

    botMode.addEventListener('change', () => {
      updateAvatar();
      renderMessage({
        text: personalities[botMode.value].greet,
        sender: 'bot',
        time: timestamp(),
      });
    });

    updateAvatar();
    loadHistory();

    function showTyping() {
      const typing = document.createElement('div');
      typing.id = 'typing-indicator';
      typing.className = 'cd-chat-row';
      const avatar = document.createElement('div');
      avatar.className = botAvatar.className;
      avatar.setAttribute('aria-hidden', 'true');
      const dots = document.createElement('div');
      dots.className = 'cd-chat-bubble';
      dots.textContent = 'Analyzing request...';
      typing.append(avatar, dots);
      chatWindow.appendChild(typing);
      chatWindow.scrollTop = chatWindow.scrollHeight;
    }

    function hideTyping() {
      document.getElementById('typing-indicator')?.remove();
    }

    async function botReply(text) {
      const mode = botMode.value;
      let toneInstruction = 'Use a concise, executive, Silicon Valley systems-architect tone.';
      if (mode === 'fun') toneInstruction = 'Use an energetic, builder-friendly, crisp tone.';
      if (mode === 'sarcastic') toneInstruction = 'Use a dry, sharp, witty senior-engineer tone while staying helpful.';

      chatSessionHistory.push({ role: 'user', parts: [{ text }] });

      try {
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: `${SYSTEM_PROMPT}\n\n${toneInstruction}` }] },
            contents: chatSessionHistory,
          }),
        });

        if (!response.ok) throw new Error('API Error');
        const data = await response.json();
        const replyText = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!replyText) throw new Error('Invalid API response');
        chatSessionHistory.push({ role: 'model', parts: [{ text: replyText }] });
        return replyText;
      } catch (_) {
        chatSessionHistory.pop();
        return 'Our live AI proxy is offline in this environment. Reach our engineering team directly at dayo@chimadev.com or cal.eu/chimadev.';
      }
    }

    chatForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const text = chatInput.value.trim();
      if (!text) return;

      renderMessage({ text, sender: 'user', time: timestamp() });
      chatInput.value = '';
      showTyping();

      const reply = await botReply(text);
      hideTyping();
      renderMessage({ text: reply, sender: 'bot', time: timestamp() });
    });

    // IME-safe Enter handling
    chatInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        if (event.isComposing || event.keyCode === 229) return;
        chatForm.requestSubmit();
      }
    });

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition && voiceBtn) {
      const recognition = new SpeechRecognition();
      recognition.lang = 'en-US';
      voiceBtn.addEventListener('click', () => {
        voiceBtn.setAttribute('aria-pressed', 'true');
        recognition.start();
      });
      recognition.onresult = (e) => {
        chatInput.value = e.results[0][0].transcript;
        voiceBtn.setAttribute('aria-pressed', 'false');
      };
      recognition.onend = () => {
        voiceBtn.setAttribute('aria-pressed', 'false');
      };
    }

    const setChatOpen = (open) => {
      chatWidget.hidden = !open;
      toggleBtn.setAttribute('aria-expanded', String(open));
      if (open) chatInput.focus();
    };

    toggleBtn.addEventListener('click', () => setChatOpen(chatWidget.hidden));
    if (closeBtn) closeBtn.addEventListener('click', () => setChatOpen(false));
  }

  // ── 11. Privacy-First Cookie Consent & Native <dialog> Preferences ──
  const GTM_CONTAINER_ID = 'GTM-PLACEHOLDER';
  const META_PIXEL_ID = 'PIXEL-PLACEHOLDER';

  const cookieBanner = document.getElementById('cookie-banner');
  const btnAccept = document.getElementById('cookie-accept');
  const btnReject = document.getElementById('cookie-reject');
  const btnManage = document.getElementById('cookie-manage');

  const cookieDialog = document.getElementById('cookie-dialog');
  const btnModalClose = document.getElementById('cookie-modal-close');
  const btnSaveChoices = document.getElementById('cookie-save-choices');
  const btnAcceptAllModal = document.getElementById('cookie-accept-all-modal');
  const footerSettingsBtn = document.getElementById('open-cookie-settings');

  const prefAnalytics = document.getElementById('pref-analytics');
  const prefMarketing = document.getElementById('pref-marketing');

  if (cookieDialog) setupDialog(cookieDialog);

  function loadGTM() {
    if (window.gtm_loaded || GTM_CONTAINER_ID === 'GTM-PLACEHOLDER') return;
    window.gtm_loaded = true;
    (function (w, d, s, l, i) {
      w[l] = w[l] || [];
      w[l].push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
      const f = d.getElementsByTagName(s)[0];
      const j = d.createElement(s);
      const dl = l !== 'dataLayer' ? `&l=${l}` : '';
      j.async = true;
      j.src = `https://www.googletagmanager.com/gtm.js?id=${i}${dl}`;
      f.parentNode.insertBefore(j, f);
    })(window, document, 'script', 'dataLayer', GTM_CONTAINER_ID);
  }

  function loadMetaPixel() {
    if (window.pixel_loaded || META_PIXEL_ID === 'PIXEL-PLACEHOLDER') return;
    window.pixel_loaded = true;
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return;
      n = f.fbq = function () {
        n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
      };
      if (!f._fbq) f._fbq = n;
      n.push = n;
      n.loaded = true;
      n.version = '2.0';
      n.queue = [];
      t = b.createElement(e);
      t.async = true;
      t.src = v;
      s = b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t, s);
    }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init', META_PIXEL_ID);
    window.fbq('track', 'PageView');
  }

  function saveConsentPreferences(prefs) {
    try {
      localStorage.setItem('chimadev_cookie_consent_prefs', JSON.stringify(prefs));
      localStorage.setItem('chimadev_cookie_consent', prefs.analytics || prefs.marketing ? 'accepted' : 'rejected');
    } catch (_) {}
    if (prefs.analytics) loadGTM();
    if (prefs.marketing) loadMetaPixel();
    if (cookieBanner) cookieBanner.hidden = true;
  }

  function openCookieDialog() {
    if (!cookieDialog) return;
    try {
      const stored = JSON.parse(localStorage.getItem('chimadev_cookie_consent_prefs') || '{}');
      if (prefAnalytics) prefAnalytics.checked = Boolean(stored.analytics);
      if (prefMarketing) prefMarketing.checked = Boolean(stored.marketing);
    } catch (_) {}
    cookieDialog.showModal();
  }

  if (cookieBanner) {
    let existingPrefs = null;
    try {
      existingPrefs = localStorage.getItem('chimadev_cookie_consent_prefs');
    } catch (_) {}

    if (existingPrefs) {
      try {
        const parsed = JSON.parse(existingPrefs);
        if (parsed.analytics) loadGTM();
        if (parsed.marketing) loadMetaPixel();
      } catch (_) {}
    } else {
      // Non-blocking notice bar only — never auto-open modal on initial load
      cookieBanner.hidden = false;
    }

    btnAccept?.addEventListener('click', () => {
      saveConsentPreferences({ necessary: true, analytics: true, marketing: true });
    });

    btnReject?.addEventListener('click', () => {
      saveConsentPreferences({ necessary: true, analytics: false, marketing: false });
    });

    btnManage?.addEventListener('click', openCookieDialog);
  }

  btnModalClose?.addEventListener('click', () => closeTopLayer(cookieDialog));

  btnSaveChoices?.addEventListener('click', () => {
    saveConsentPreferences({
      necessary: true,
      analytics: Boolean(prefAnalytics?.checked),
      marketing: Boolean(prefMarketing?.checked),
    });
    closeTopLayer(cookieDialog);
  });

  btnAcceptAllModal?.addEventListener('click', () => {
    saveConsentPreferences({ necessary: true, analytics: true, marketing: true });
    closeTopLayer(cookieDialog);
  });

  footerSettingsBtn?.addEventListener('click', openCookieDialog);
});
