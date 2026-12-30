// Reloj de Ciudad de México (UTC−6; México no tiene horario de verano desde 2022).
// Cada [data-time] de la página muestra la hora en vivo; el texto de la ciudad va en el HTML.
const fmt = new Intl.DateTimeFormat('es-MX', {
  timeZone: 'America/Mexico_City',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export function clock(nodes) {
  const tick = () => {
    const t = fmt.format(new Date());
    nodes.forEach((n) => { if (n.textContent !== t) n.textContent = t; });
  };
  tick();
  return setInterval(tick, 1000);
}
