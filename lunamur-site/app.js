(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };

  // Live letter preview: the hero envelope and the editor card share the same text.
  var inName = $('in-name');
  var inMsg = $('in-msg');

  function setText(id, text) {
    var el = $(id);
    if (el) el.textContent = text;
  }

  function renderLetter() {
    var name = inName.value.trim();
    var msg = inMsg.value.trim();
    var title = name ? 'Para ' + name : 'Para Chanty';
    var body = msg || 'Tus palabras aparecerán aquí…';
    setText('v-name', title);
    setText('v-msg', body);
    setText('p-name', title);
    setText('p-msg', body);
    setText('big-name', title);
    setText('big-msg', body);
  }

  // Message limit: 10,000 words. Extra words are cut, so pasting long text also stops at the limit.
  var MAX_WORDS = 10000;
  var counter = $('count');

  function countWords(s) {
    var m = s.match(/\S+/g);
    return m ? m.length : 0;
  }

  function limitWords(s) {
    var re = /\S+/g;
    var m;
    var n = 0;
    while ((m = re.exec(s))) {
      n++;
      if (n === MAX_WORDS) return s.slice(0, m.index + m[0].length);
    }
    return s;
  }

  function updateCount() {
    var n = countWords(inMsg.value);
    setText('count', n.toLocaleString('es-ES') + ' de 10.000 palabras');
    counter.classList.toggle('full', n >= MAX_WORDS);
  }

  function onMessageInput() {
    var limited = limitWords(inMsg.value);
    if (limited !== inMsg.value) inMsg.value = limited;
    updateCount();
    renderLetter();
  }

  inName.addEventListener('input', renderLetter);
  inMsg.addEventListener('input', onMessageInput);

  // Envelope: click or press Enter/Space to open it.
  var envelope = $('envelope');

  // Opening the envelope shows the letter in a large view.
  function toggleEnvelope() {
    openLetterView();
  }

  envelope.addEventListener('click', toggleEnvelope);
  envelope.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggleEnvelope();
    }
  });

  // Large letter view: opened by the "Open" button or by the envelope.
  var letterView = $('letter-view');
  var closeLetter = $('lv-close');
  var lastFocus = null;

  function openLetterView() {
    if (!letterView.hidden) return;
    renderLetter();
    lastFocus = document.activeElement;
    envelope.classList.add('open');
    envelope.setAttribute('aria-pressed', 'true');
    envelope.setAttribute('aria-label', 'Cerrar sobre');
    setTimeout(function () {
      letterView.hidden = false;
      document.body.style.overflow = 'hidden';
      closeLetter.focus();
    }, 700);
  }

  function closeLetterView() {
    letterView.hidden = true;
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }

  closeLetter.addEventListener('click', closeLetterView);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !letterView.hidden) closeLetterView();
  });
  $('open-btn').addEventListener('click', openLetterView);

  // Sending: the letter is saved as a document, and the link opens it.
  var SHARE_BASE = 'https://claude.ai/artifact/BvETyQsaKFHU5Y48sExJZD';
  var sendBtn = $('send-btn');
  var shareBox = $('share');
  var shareUrl = $('share-url');
  var copyBtn = $('copy-btn');

  function withTimeout(promise, ms) {
    return Promise.race([
      promise,
      new Promise(function (_, reject) {
        setTimeout(function () { reject(new Error('timeout')); }, ms);
      })
    ]);
  }

  // The db capability resolves to null when this view cannot use it.
  function getDb() {
    var c = window.claude;
    if (!c || typeof c.use !== 'function') return Promise.resolve(null);
    return Promise.resolve(c.use('db')).catch(function () { return null; });
  }

  function randomId() {
    var bytes = new Uint8Array(12);
    crypto.getRandomValues(bytes);
    var out = '';
    for (var i = 0; i < bytes.length; i++) out += (bytes[i] % 36).toString(36);
    return out;
  }

  sendBtn.addEventListener('click', function () {
    var name = inName.value.trim();
    var message = inMsg.value.trim();
    if (!message) {
      setText('note', 'Escribe un mensaje antes de enviar.');
      return;
    }
    sendBtn.disabled = true;
    setText('note', 'Enviando carta…');
    var id = randomId();
    withTimeout(getDb(), 10000).then(function (db) {
      if (!db) throw new Error('no-db');
      return withTimeout(
        db.doc('letters/' + id).set({ name: name, message: message, sentAt: Date.now() }),
        10000
      );
    }).then(function () {
      shareUrl.value = SHARE_BASE + '#open-' + id;
      shareBox.hidden = false;
      setText('note', 'Carta enviada. Copia el enlace y mándaselo.');
    }).catch(function (err) {
      setText('note', err.message === 'no-db'
        ? 'Enviar no está disponible en esta vista.'
        : 'No se pudo enviar la carta. Inténtalo de nuevo.');
    }).then(function () {
      sendBtn.disabled = false;
    });
  });

  copyBtn.addEventListener('click', function () {
    shareUrl.select();
    var manual = 'Selecciona el enlace y cópialo a mano.';
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(shareUrl.value).then(
        function () { setText('note', 'Enlace copiado.'); },
        function () { setText('note', manual); }
      );
    } else {
      setText('note', manual);
    }
  });

  // Loads a letter for the recipient from a link like #open-<id> (older #c-<id> links still work).
  function loadLetter(id) {
    var hint = $('hint');
    hint.textContent = 'Abriendo tu carta…';
    withTimeout(getDb(), 10000).then(function (db) {
      if (!db) throw new Error('no-db');
      return withTimeout(db.doc('letters/' + id).get(), 10000);
    }).then(function (snap) {
      if (!snap || !snap.exists) {
        hint.textContent = 'No encontramos esta carta.';
        return;
      }
      var data = snap.data();
      inName.value = data.name || '';
      inMsg.value = data.message || '';
      onMessageInput();
      document.body.classList.add('recipient');
      startStory(data.name || '', data.message || '');
      hint.textContent = 'Toca el sobre para abrirlo' + (data.name ? ', ' + data.name : '');
    }).catch(function () {
      hint.textContent = 'Esta carta no se pudo abrir ahora. Inténtalo más tarde.';
    });
  }

  // Recipient story (opened from a link): envelope, letter, galaxy and final message.
  var story = $('story');
  var stEnv = $('st-env');
  var stEnvOpened = false;
  var stGalaxy = $('st-galaxy');
  var galaxyFilled = false;
  var bursting = false;

  function showStage(name) {
    var sections = story.querySelectorAll('.st');
    for (var i = 0; i < sections.length; i++) {
      sections[i].hidden = sections[i].getAttribute('data-stage') !== name;
    }
  }

  function startStory(name, message) {
    var title = name ? 'Para ' + name : 'Para ti';
    setText('st-env-name', title);
    setText('st-env-msg', message);
    setText('st-paper-name', title);
    setText('st-paper-msg', message);
    setText('st-galaxy-name', name || 'Para ti');
    setText('st-final-name', name ? 'Te quiero, ' + name : 'Te quiero');
    stEnv.classList.remove('open');
    stEnvOpened = false;
    setText('st-hint', 'Toca el sobre para abrirlo');
    story.hidden = false;
    document.body.style.overflow = 'hidden';
    showStage('envelope');
  }

  function openStoryEnvelope() {
    if (stEnvOpened) return;
    stEnvOpened = true;
    stEnv.classList.add('open');
    setText('st-hint', 'Abriendo…');
    setTimeout(function () { showStage('letter'); }, 1400);
  }

  function fillStoryGalaxy() {
    if (galaxyFilled) return;
    galaxyFilled = true;
    for (var j = 0; j < total; j++) {
      var s = document.createElement('span');
      s.textContent = words[j % words.length];
      s.style.setProperty('--a', ((j * GOLDEN_ANGLE) % 360) + 'deg');
      s.style.setProperty('--d', (40 + (j / total) * 160) + 'px');
      s.style.setProperty('--s', (13 + (j % 3) * 4) + 'px');
      stGalaxy.appendChild(s);
    }
  }

  function burstGalaxy() {
    if (bursting) return;
    bursting = true;
    stGalaxy.classList.add('burst');
    setTimeout(function () {
      stGalaxy.classList.remove('burst');
      bursting = false;
      showStage('final');
    }, 1000);
  }

  stEnv.addEventListener('click', openStoryEnvelope);
  stEnv.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openStoryEnvelope();
    }
  });
  $('st-gift').addEventListener('click', function () {
    fillStoryGalaxy();
    showStage('galaxy');
  });
  stGalaxy.addEventListener('click', burstGalaxy);
  $('st-tap').addEventListener('click', burstGalaxy);
  $('st-again').addEventListener('click', function () { showStage('letter'); });
  $('st-close').addEventListener('click', function () {
    story.hidden = true;
    document.body.style.overflow = '';
  });

  var recvMatch = /^#(?:open|c)-([a-z0-9]{8,40})$/.exec(location.hash);
  if (recvMatch) loadLetter(recvMatch[1]);

  // Editor submit: there is no backend in this demo, so it only previews the letter.
  $('editor').addEventListener('submit', function (e) {
    e.preventDefault();
    renderLetter();
    envelope.classList.add('open');
    envelope.setAttribute('aria-pressed', 'true');
    envelope.setAttribute('aria-label', 'Cerrar sobre');
    setText('note', 'Vista previa lista para Chanty. Para guardar el enlace y publicarlo, conecta aquí tu backend.');
    envelope.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  // Galaxy: words in several languages on orbits around the center.
  var galaxy = $('galaxy');
  var words = [
    'I love you', 'Te quiero', 'Je t’aime', 'Ich liebe dich', 'Ti amo',
    'Eu te amo', '我爱你', '사랑해', '愛してる', 'Ya tebya lyublyu',
    'Seni seviyorum', 'أحبك', 'Ik hou van je', 'Kocham cię', 'मैं तुमसे प्यार करता हूँ'
  ];
  var total = 60;
  var GOLDEN_ANGLE = 137.5;

  for (var i = 0; i < total; i++) {
    var span = document.createElement('span');
    span.textContent = words[i % words.length];
    span.style.setProperty('--a', ((i * GOLDEN_ANGLE) % 360) + 'deg');
    span.style.setProperty('--d', (40 + (i / total) * 160) + 'px');
    span.style.setProperty('--s', (13 + (i % 3) * 4) + 'px');
    galaxy.appendChild(span);
  }

  galaxy.addEventListener('click', function () {
    galaxy.classList.toggle('still');
  });

  renderLetter();
  updateCount();
})();
