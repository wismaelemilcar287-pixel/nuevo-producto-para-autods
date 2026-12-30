// Entrada: solo el CSS y la pantalla de carga (pequeña, sin three ni gsap). El resto del sitio (el 3D y todo el motion)
// es un fragmento aparte que la carga descarga contando los bytes y solo entonces importa.
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/geist-mono';

import './styles/tokens.css';
import './styles/base.css';
import './sections/intro.css';
import './sections/nav.css';
import './sections/hero.css';
import './sections/mergulho.css';
import './sections/switch.css';
import './sections/digite.css';
import './sections/lote.css';
import './sections/ficha.css';
import './sections/duvidas.css';
import './sections/foot.css';

import { carga } from './motion/loader.js';

history.scrollRestoration = 'manual';
scrollTo(0, 0);
carga.load(() => import('./app.js'));
