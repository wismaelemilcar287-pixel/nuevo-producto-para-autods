// Entrada: solo el CSS y la pantalla de carga (pequeña, sin three ni gsap). El resto del sitio (el 3D y todo el motion)
// es un fragmento aparte que la carga descarga contando los bytes y solo entonces importa.
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/geist-mono';

import './styles/tokens.css';
import './styles/base.css';
import './styles/intro.css';
import './styles/sections.css';

import { carga } from './motion/loader.js';

history.scrollRestoration = 'manual';
scrollTo(0, 0);
carga.load(() => import('./app.js'));
