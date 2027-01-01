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
  }

  inName.addEventListener('input', renderLetter);
  inMsg.addEventListener('input', renderLetter);

  // Envelope: click or press Enter/Space to open it.
  var envelope = $('envelope');

  function toggleEnvelope() {
    var open = envelope.classList.toggle('open');
    envelope.setAttribute('aria-pressed', String(open));
    envelope.setAttribute('aria-label', open ? 'Cerrar sobre' : 'Abrir sobre');
  }

  envelope.addEventListener('click', toggleEnvelope);
  envelope.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggleEnvelope();
    }
  });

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
})();
