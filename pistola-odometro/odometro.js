// Odómetro del primer lote (pieza 06 de Tecla°, sin GSAP). El número sigue al scroll; cada dígito gira con una
// transición CSS de tiempo fijo (.odo__strip), así nunca se queda a medio giro. Los números son ilustrativos.
(function () {
  var root = document.getElementById('odo');
  var sec = document.getElementById('lote-odo');
  if (!root || !sec) return;

  var RAYAS = 300, ENCENDIDAS = 212, ULTIMO = 128;
  var cols = Array.prototype.slice.call(root.querySelectorAll('.odo__col'));
  cols.forEach(function (col) {
    var s = document.createElement('span');
    s.className = 'odo__strip';
    for (var d = 0; d < 10; d++) {
      var n = document.createElement('span');
      n.textContent = String(d);
      s.appendChild(n);
    }
    col.appendChild(s);
    col.strip = s;
    col.d = -1;
  });

  var bar = root.querySelector('.lbar');
  var rayas = [];
  for (var i = 0; i < RAYAS; i++) {
    var t = document.createElement('i');
    bar.appendChild(t);
    rayas.push(t);
  }

  var num = -1, lit = -1;
  function clamp(v) { return Math.min(1, Math.max(0, v)); }

  function setNumber(n) {
    if (n === num) return;
    num = n;
    var str = String(n).padStart(cols.length, '0');
    cols.forEach(function (col, j) {
      var d = Number(str.charAt(j));
      if (d !== col.d) {
        col.d = d;
        col.strip.style.transform = 'translate3d(0,' + (-d * 10) + '%,0)';
      }
    });
  }

  function setBars(m) {
    if (m === lit) return;
    lit = m;
    for (var k = 0; k < RAYAS; k++) rayas[k].classList.toggle('on', k < m);
  }

  function update() {
    queued = false;
    var r = sec.getBoundingClientRect();
    // progreso de la sección mientras cruza la pantalla: 0 al entrar por abajo, 1 al salir por arriba
    var p = clamp((innerHeight - r.top) / (innerHeight + r.height));
    var k = clamp((p - 0.25) / 0.5);
    setNumber(Math.min(ULTIMO, 1 + Math.round(k * (ULTIMO - 1))));
    setBars(Math.round(k * ENCENDIDAS));
  }

  var queued = false;
  function queue() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  }
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  update();
})();
