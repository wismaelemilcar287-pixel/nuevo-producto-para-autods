import { defineConfig } from 'vite';

// Manifiesto de la pantalla de carga: el build escribe en el index.html la lista de lo que necesita la primera pantalla,
// con el tamaño de cada archivo (el fragmento del 3D, el CSS y las fuentes latinas). motion/loader.js descarga el JS por
// stream contando los bytes y marca el CSS y las fuentes con el Resource Timing: el contador muestra KB reales, nunca un
// tiempo fingido.
const carga = () => {
  let base = '/';
  return {
    name: 'carga',
    apply: 'build',
    configResolved(c) { base = c.base; },
    transformIndexHtml: {
      order: 'post',
      handler(html, { bundle }) {
        const list = [];
        const size = (x) => (typeof x === 'string' ? Buffer.byteLength(x) : x.byteLength);
        // lo que la entrada importa directo ya llegó cuando la carga corre (es ella misma): queda fuera
        const loaded = new Set();
        const walk = (name) => { if (loaded.has(name)) return; loaded.add(name); bundle[name]?.imports?.forEach(walk); };
        Object.values(bundle).filter((f) => f.type === 'chunk' && f.isEntry).forEach((f) => walk(f.fileName));
        for (const f of Object.values(bundle)) {
          if (f.type === 'chunk' && !loaded.has(f.fileName)) list.push({ u: base + f.fileName, b: size(f.code), k: 'js' });
          else if (f.type === 'asset' && /\.css$/.test(f.fileName)) list.push({ u: base + f.fileName, b: size(f.source), k: 'css' });
          else if (f.type === 'asset' && /(archivo|geist-mono)-latin-w.*\.woff2$/.test(f.fileName)) list.push({ u: base + f.fileName, b: size(f.source), k: 'font' });
        }
        return { html, tags: [{ tag: 'script', attrs: { type: 'application/json', id: 'carga' }, children: JSON.stringify(list), injectTo: 'head' }] };
      },
    },
  };
};

export default defineConfig({
  plugins: [carga()],
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
});
