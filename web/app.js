(() => {
  // Esta página vive en GitHub y también adentro del sitio de Alberto en shinyapps.io, que le agrega un <base> con el que los enlaces #/ se irían a su servidor interno.
  document.querySelector('base')?.remove();
  const SITIO = { inicio: document.body.dataset.inicio || 'https://alberto100001.github.io/?', netflix: document.body.dataset.netflix || 'https://albertofrancoprusza.shinyapps.io/produccion/?ver=netflix&' };
  const { ingredientes: ING, platos, recetas, precios, historia: HIS, preguntas: PRE, consumo: CON, opiniones: OPI, muestra: MUE, codigos: COD, comercio: COM, estado: REV, pantalla, voz, en: EN } = window.DATOS;
  // Todo texto va de a dos: T(español, inglés). El contenido en inglés está en datos/en.json.
  const T = (es, en) => (est.idioma === 'en' ? en : es);
  const ingles = () => est.idioma === 'en';
  const { svgIng, svgPlato } = window.ARTE;
  const MAPA = window.MAPA;
  const $ = (s, d = document) => d.querySelector(s);
  const $$ = (s, d = document) => [...d.querySelectorAll(s)];
  const app = $('#app');
  const PLATO = Object.fromEntries(platos.map((p) => [p.id, p]));
  const COCINAS = [...new Set(platos.map((p) => p.cocina))];
  const PASOS = ['tengo', 'mesa', 'plato', 'compra', 'cocinar'];
  const nombrePaso = (i) => T(['Lo que tienes', 'Tu mesa', 'El plato', 'La compra', 'A cocinar'][i], ['What you have', 'Your table', 'The dish', 'Shopping', 'Cooking'][i]);
  const FORMA = (f) => T({ horno: 'Horno', freidora: 'Freidora de aire', sarten: 'Sartén' }[f], { horno: 'Oven', freidora: 'Air fryer', sarten: 'Pan' }[f]);
  const nombre = (p) => (ingles() ? EN.platos[p.id].nombre : p.nombre);
  const notaDe = (p) => (ingles() ? EN.platos[p.id].nota : p.nota);
  const pasosDe = (id) => (ingles() ? EN.platos[id].pasos : recetas[id].pasos);
  const zonaN = (k) => T(precios.regiones[k].split(' (')[0], EN.regiones[k]);
  const pais = (c) => T(c === 'Corea' ? 'Corea del Sur' : c, EN.cocinas[c]);
  const grupoN = (g) => T(g, EN.grupos[g]);
  const mes = (m) => (ingles() ? m.replace(/(\p{L}+) de (20\d\d)/gu, (_, a, b) => `${EN.meses[MESES.indexOf(a)]} ${b}`).replace('Ciudad de Buenos Aires', 'City of Buenos Aires') : m);
  const MESES = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' ');
  const mesLargo = (m) => mes(`${MESES[m.slice(5) - 1]} de ${m.slice(0, 4)}`);
  // Un dato es viejo cuando la fuente ya tendría que haber publicado el siguiente.
  const atraso = (m) => { const [a, b] = m.split(' de '), h = new Date(); return (h.getFullYear() - b) * 12 + h.getMonth() - MESES.indexOf(a); };
  const sectores = () => voz.sectores.map((s, i) => (ingles() ? { ...s, ...EN.voz.sectores[i], temas: s.temas.map((x, j) => [EN.voz.sectores[i].temas[j], x[1]]) } : s));
  const fichaVoz = () => T(voz.ficha, EN.voz.ficha);

  // ---------- lo que se guarda en este navegador ----------
  const est = { idioma: 'en', eligio: false, tengo: [], personas: 4, tiempo: 999, hornalla: true, horno: true, freidora: false, tope: 0, region: 'GBA', mios: {}, hechos: {}, forma: {}, elegido: null, lista: null, arranque: null };
  try {
    const g = JSON.parse(localStorage.getItem('que-cocino-2')) || {};
    for (const k in est) if (k in g) est[k] = g[k];
  } catch { /* primera visita */ }
  const enUrl = /[?&]lang=(en|es)\b/.exec(location.search)?.[1];
  // se lee una vez y se saca de la dirección: si no, al recargar pisaría el idioma elegido después
  // abre en inglés salvo que la persona haya elegido; antes se guardaba el español sin que nadie lo eligiera
  if (!est.eligio) est.idioma = 'en';
  if (enUrl) { est.idioma = enUrl; est.eligio = true; history.replaceState(null, '', location.pathname + location.search.replace(/([?&])lang=(en|es)&?/, '$1').replace(/[?&]$/, '') + location.hash); }
  if (!precios.regiones[est.region]) est.region = 'GBA';
  const tengo = new Set(est.tengo.length ? est.tengo.filter((k) => ING[k]) : pantalla.siempre);
  const guardar = () => { est.tengo = [...tengo]; try { localStorage.setItem('que-cocino-2', JSON.stringify(est)); } catch { /* sin permiso para guardar: sigue andando igual */ } };
  const propios = () => [...tengo].filter((k) => !pantalla.siempre.includes(k)).length;

  // ---------- palabras y números ----------
  const simple = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const corto = (k) => (ingles() ? EN.ingredientes[k].replace(/^./, (c) => c.toUpperCase()) : pantalla.cortos[k] || ING[k].nombre);
  const baja = (k) => (ingles() ? EN.ingredientes[k] : corto(k).toLowerCase());
  const pesos = (n) => T('$', 'AR$') + Math.round(n).toLocaleString(T('es-AR', 'en-US'));
  const redondo = (n) => (n < 1000 ? Math.max(10, Math.round(n / 10) * 10) : Math.round(n / 100) * 100);
  const plata = (n) => pesos(redondo(n));
  const dura = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ' ' + (m % 60) : ''}`);
  const lista = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} ${T('y', 'and')} ${a.at(-1)}`);
  const hoy = () => new Date().toLocaleDateString(T('es-AR', 'en-GB'), { day: 'numeric', month: 'numeric' });

  function fraccion(n, paso = .5) {
    const v = Math.max(paso, Math.round(n / paso) * paso), e = Math.floor(v), f = { 0: '', .25: '¼', .5: '½', .75: '¾' }[v - e];
    return { v, t: `${e || ''}${f}` };
  }
  const peso = (k, q) => {
    const u = ING[k].unidad;
    if (q >= 1000) return `${(q / 1000).toLocaleString(T('es-AR', 'en-US'), { maximumFractionDigits: 1 })} ${u === 'g' ? 'kg' : (q === 1000 ? T('litro', 'litre') : T('litros', 'litres'))}`;
    return `${q < 20 ? Math.max(1, Math.round(q)) : Math.round(q / 5) * 5} ${u}`;
  };

  // Cómo se dice una cantidad en la cocina: 2 cebollas, 3 cucharadas, 1½ tazas.
  function medida(k, q) {
    const c0 = pantalla.contables[k], cont = c0 && (ingles() ? [...EN.contables[k], 0, c0[3]] : c0), cda = pantalla.cucharada[k], taza = pantalla.taza[k];
    if (ING[k].unidad === 'un') { const n = Math.ceil(q); return { n, corta: `${n}`, larga: `${n} ${k === 'huevo' ? (n === 1 ? T('huevo', 'egg') : T('huevos', 'eggs')) : (n === 1 ? T('tapa', 'wrapper') : T('tapas', 'wrappers'))}` }; }
    if (cont) { const f = fraccion(q / cont[3]); const u = k === 'ajo' || k === 'caldo' ? ' ' + (f.v > 1 ? cont[1] : cont[0]).split(' ')[ingles() && k === 'caldo' ? 1 : 0] : ''; return { n: f.v, corta: `${f.t}${u}`, gr: peso(k, q), larga: `${f.t} ${f.v > 1 ? cont[1] : cont[0]}` }; }
    if (cda && q / cda <= 6) {
      const chica = q / cda < .9, f = fraccion(chica ? q / cda * 3 : q / cda), u = (chica ? T('cucharadita', 'teaspoon') : T('cucharada', 'tablespoon')) + (f.v > 1 ? 's' : '');
      return { corta: `${f.t} ${u}`, gr: peso(k, q), larga: `${f.t} ${u} ${T('de', 'of')} ${baja(k)}` };
    }
    if (taza && q / taza >= .4) { const f = fraccion(q / taza, q / taza < 2 ? .25 : .5), u = f.v > 1 ? T('tazas', 'cups') : T('taza', 'cup'); return { corta: `${f.t} ${u}`, gr: peso(k, q), larga: `${f.t} ${u} ${T('de', 'of')} ${baja(k)}` }; }
    return { corta: peso(k, q), larga: `${peso(k, q)} ${T('de', 'of')} ${baja(k)}` };
  }
  const contable = (k) => k !== 'ajo' && k !== 'caldo' && pantalla.contables[k];
  const unoDe = (k) => (ingles() ? EN.contables[k] : pantalla.contables[k])[0];
  const cuanto = (k, q) => { const m = medida(k, q); return m.gr ? `${contable(k) ? m.larga : m.corta} <small>(${m.gr})</small>` : m.corta; };
  const hora = (t) => new Date(t).toLocaleTimeString(T('es-AR', 'en-GB'), { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const mesDe = (m) => (m.length === 4 ? m : new Date(`${m}-15T12:00`).toLocaleDateString(T('es-AR', 'en-GB'), { month: 'short', year: 'numeric' }));
  const pct = (n) => `${Math.abs(Math.round(n * 100))}%`;
  const conPeso = (m) => (m.gr ? `${m.corta} <small>(${m.gr})</small>` : m.corta);

  // ---------- cuentas ----------
  const formasDe = (id) => Object.keys(recetas[id].cocciones);
  // Casi todos los platos hierven o saltean algo: sin hornalla quedan los que van enteros al horno.
  const puede = (id, f) => (f === 'sarten' ? est.hornalla : est[f] && (est.hornalla || !!pantalla.sin_hornalla[id]?.includes(f)));
  function forma(id) {
    const fs = formasDe(id);
    if (!fs.length) return null;
    if (fs.includes(est.forma[id])) return est.forma[id];
    return ['freidora', 'horno', 'sarten'].find((f) => fs.includes(f) && puede(id, f)) || fs[0];
  }
  const cantidades = (id) => { const k = est.personas / 4; return Object.entries({ ...PLATO[id].ingredientes, ...(recetas[id].cocciones[forma(id)] || {}) }).map(([i, q]) => [i, ING[i].unidad === 'un' ? Math.ceil(q * k) : q * k]); };

  // Precio por g, ml o unidad: primero el que cargó la persona, después el rastreado.
  function rastreado(k) {
    const p = precios.precios[k];
    if (!p) return null;
    const bs = p[est.region] ? [p[est.region]] : ['GBA', 'CABA'].map((r) => p[r]).filter(Boolean);
    if (!bs.length) return null;
    const a = Math.min(...bs.map((x) => x[0])), b = Math.max(...bs.map((x) => x[1]));
    return { c: (a + b) / 2, a, b, otra: !p[est.region], de: [...new Set(bs.flatMap((x) => x[2]))].join(' · ') };
  }
  // Cuánto cambió en un año y en tres meses, y cuánto fue la inflación de esa región.
  function cambio(k) {
    const d = HIS.series[k] || HIS.puntos[k];
    if (!d) return null;
    const reg = d[est.region] ? est.region : d.GBA ? 'GBA' : null;
    if (!reg) return null;
    const v = d[reg], i = HIS.ipc[reg], larga = !!HIS.series[k], de = larga ? v.at(-13) : v[0];
    if (!de) return null;
    return { reg, v, larga, anio: v.at(-1) / de - 1, tres: larga && v.at(-4) ? v.at(-1) / v.at(-4) - 1 : null, inf: i.at(-1) / i.at(-13) - 1 };
  }
  // Contra la inflación, con 3 puntos de margen para no llamar cambio a un redondeo.
  const rumbo = (c) => (c.anio > c.inf + .03 ? 'sube' : c.anio < c.inf - .03 ? 'baja' : 'igual');
  const movio = (x, chico = .02) => (Math.abs(x) < chico ? T('casi no cambió', 'barely moved') : x > 0 ? `${T('subió', 'rose')} ${pct(x)}` : `${T('bajó', 'fell')} ${pct(x)}`);
  const precio = (k) => { const m = est.mios[k]; return m ? { c: m.v / m.por, mio: m } : rastreado(k); };
  function base(k) {
    const u = ING[k].unidad;
    return u === 'un' ? { n: 12, t: k === 'huevo' ? T('la docena', 'a dozen') : T('las 12 tapas', 'for 12 wrappers') } : { n: 1000, t: u === 'g' ? T('el kilo', 'a kilo') : T('el litro', 'a litre') };
  }

  function mirar(p) {
    const todo = cantidades(p.id).map(([k, q]) => ({ k, q, hay: tengo.has(k), p: precio(k) }));
    const falta = todo.filter((x) => !x.hay), sin = falta.filter((x) => !x.p).length;
    return { p, todo, falta, sin, parte: 1 - falta.length / todo.length, c: falta.reduce((s, x) => s + (x.p ? x.p.c * x.q : 0), 0) };
  }
  // Presupuesto: 0 es sin límite y -1 es no gastar nada.
  const dentro = (m) => !est.tope || (est.tope < 0 ? !m.falta.length : m.c <= est.tope);
  const entra = (m) => {
    const fs = formasDe(m.p.id);
    return m.p.minutos <= est.tiempo && dentro(m) && (fs.length ? fs.some((f) => puede(m.p.id, f)) : est.hornalla);
  };
  const orden = (a, b) => a.falta.length - b.falta.length || a.sin - b.sin || a.c - b.c;
  const costo = (m) => (!m.falta.length ? T('No tienes que comprar nada', 'Nothing to buy') : m.sin === m.falta.length ? T('Sin precio rastreado todavía', 'No tracked price yet') : `${m.sin ? T('Desde', 'From') : T('Unos', 'About')} ${plata(m.c)}`);

  // ---------- dibujos chicos de la interfaz ----------
  const ico = (d, v = 24) => `<svg viewBox="0 0 ${v} ${v}" class="ico" aria-hidden="true">${d}</svg>`;
  const tr = (d) => ico(`<path d="${d}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`);
  const I = {
    olla: tr('M4 10H20V17Q20 20 17 20H7Q4 20 4 17ZM2 12H4M20 12H22M8 6Q8 4 9.500 3.500M13 6Q13 4 14.500 3.500'),
    libro: tr('M4 5Q8 3 12 6Q16 3 20 5V19Q16 17 12 20Q8 17 4 19ZM12 6V20'),
    sube: tr('M4 17L10 11L13.500 14.500L20 7M14.500 7H20V12.500'), baja: tr('M4 7L10 13L13.500 9.500L20 17M14.500 17H20V11.500'), igual: tr('M4 9.500H20M4 14.500H20'),
    grafico: tr('M4 4V20H20M8 16V12M12.500 16V8M17 16V10'), voz: tr('M4 5H20V16H11L6 20V16H4ZM8 9H16M8 12.500H13'),
    sello: tr('M12 3L14.500 5.200L17.800 5L18.400 8.300L21 10.500L19.500 13.500L20 16.800L16.800 17.700L14.800 20.500L12 19L9.200 20.500L7.200 17.700L4 16.800L4.500 13.500L3 10.500L5.600 8.300L6.200 5L9.500 5.200ZM8.500 12L11 14.500L15.500 9.500'),
    reloj: tr('M12 21A8.500 8.500 0 1 0 12 4A8.500 8.500 0 0 0 12 21ZM12 8V12.500L15 14.500M9.500 2H14.500'),
    lupa: tr('M10.500 17A6.500 6.500 0 1 0 10.500 4A6.500 6.500 0 0 0 10.500 17ZM15.500 15.500L20 20'),
    pin: tr('M12 21Q5 14 5 9.500A7 7 0 0 1 19 9.500Q19 14 12 21ZM12 12A2.500 2.500 0 1 0 12 7A2.500 2.500 0 0 0 12 12'),
    tilde: tr('M5 12.500L10 17.500L19 7'), lapiz: tr('M4 20L5 15.500L16 4.500L19.500 8L8.500 19ZM14 6.500L17.500 10'),
  };
  const esfera = (h) => { const a = h * Math.PI * 2 - Math.PI / 2; return `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="27" fill="#fff" stroke="#5B2A78" stroke-width="5"/>${h >= 1 ? '<circle cx="32" cy="32" r="20" fill="#FFC21A"/>' : `<path d="M32 32V12A20 20 0 ${h > .5 ? 1 : 0} 1 ${(32 + 20 * Math.cos(a)).toFixed(1)} ${(32 + 20 * Math.sin(a)).toFixed(1)}Z" fill="#FFC21A"/>`}<path d="M32 32V16M32 32L${(32 + 13 * Math.cos(a)).toFixed(1)} ${(32 + 13 * Math.sin(a)).toFixed(1)}" stroke="#23122D" stroke-width="4" stroke-linecap="round"/></svg>`; };
  const RELAX = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M10 24H44V42Q44 56 30 56H24Q10 56 10 42Z" fill="#5B2A78"/><path d="M44 29H49Q56 29 56 36T49 43H43" fill="none" stroke="#5B2A78" stroke-width="5"/><path d="M10 24H44V31H10Z" fill="#FFC21A"/><path d="M20 17Q16 12 20 8T20 1M33 17Q29 12 33 8T33 1" fill="none" stroke="#B9A3C7" stroke-width="4" stroke-linecap="round"/></svg>';
  const APARATO = {
    sarten: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M42 40L60 54" stroke="#5B2A78" stroke-width="7" stroke-linecap="round"/><circle cx="26" cy="28" r="22" fill="#3A2A44"/><circle cx="26" cy="28" r="16" fill="#57435F"/><path d="M17 26Q18 17 27 19Q37 20 35 29Q33 38 24 36Q16 35 17 26Z" fill="#fff"/><circle cx="26" cy="28" r="5" fill="#FFC21A"/></svg>',
    horno: '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="7" y="6" width="50" height="52" rx="6" fill="#5B2A78"/><circle cx="17" cy="14.500" r="3" fill="#FFC21A"/><circle cx="27" cy="14.500" r="3" fill="#fff"/><circle cx="37" cy="14.500" r="3" fill="#fff"/><rect x="13" y="23" width="38" height="28" rx="4" fill="#2B1238"/><path d="M16 45Q32 38 48 45V48H16Z" fill="#E2452F"/><path d="M20 41Q21 31 32 31T44 41Z" fill="#FFC21A"/></svg>',
    freidora: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M22 20L19 6M29 20V3M36 20L38 5M43 20L47 8" stroke="#FFC21A" stroke-width="6" stroke-linecap="round"/><path d="M8 26Q8 17 17 17H47Q56 17 56 26V50Q56 60 46 60H18Q8 60 8 50Z" fill="#3A2A44"/><path d="M13 31H51V49Q51 55 45 55H19Q13 55 13 49Z" fill="#6E5A7A"/><path d="M22 37Q26 33 30 37T38 37T46 37M18 45Q22 41 26 45T34 45T42 45" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".55"/><rect x="24" y="47" width="16" height="7" rx="3.500" fill="#FFC21A"/><circle cx="17" cy="24" r="2.500" fill="#E2452F"/></svg>',
  };
  const gorros = (n) => `<span class="gorros" title="${T(`Dificultad ${n} de 3`, `Difficulty ${n} of 3`)}" role="img" aria-label="${T(`Dificultad ${n} de 3`, `Difficulty ${n} of 3`)}">${[1, 2, 3].map((i) => `<svg viewBox="0 0 20 20" class="${i <= n ? 'si' : ''}"><path d="M5 17V11.500A4 4 0 0 1 6 4A4.500 4.500 0 0 1 14 4A4 4 0 0 1 15 11.500V17Z"/></svg>`).join('')}</span>`;
  const datosDe = (p) => `<span class="datos">${I.reloj}${dura(p.minutos)} ${gorros(p.dificultad)}</span>`;

  function avisar(t, plato) {
    const a = $('#aviso');
    a.innerHTML = `${plato ? `<span class="mini">${svgPlato(plato)}</span>` : ''}<span>${t}</span>`;
    a.classList.remove('ver'); void a.offsetWidth; a.classList.add('ver');
    clearTimeout(avisar.t); avisar.t = setTimeout(() => a.classList.remove('ver'), 3600);
  }

  // ---------- piezas ----------
  const diTope = () => (est.tope < 0 ? T('sin gastar', 'no spending') : T(`hasta ${pesos(est.tope)}`, `up to ${pesos(est.tope)}`));
  function camino(ahora, id) {
    const n = PASOS.indexOf(ahora);
    const plato = id || est.elegido;
    const ir = (i) => (i < 2 || (i === 2 && propios()) ? `#/${PASOS[i]}` : i > 2 && plato && (i <= n || propios()) ? `#/${PASOS[i]}/${plato}` : '');
    // Cada paso muestra lo que ya se decidió: el recorrido es el plan de la comida.
    const m = plato && PLATO[plato] ? mirar(PLATO[plato]) : null;
    const dato = (i) => {
      if (i === 0) return propios() ? [T(`${tengo.size} ingredientes`, `${tengo.size} ingredients`), est.tope ? diTope() : ''].filter(Boolean).join(', ') : '';
      if (i === 1) return n > 1 || (n === 1) ? [T(`${est.personas} ${est.personas > 1 ? 'personas' : 'persona'}`, `${est.personas} ${est.personas > 1 ? 'people' : 'person'}`), est.tiempo < 999 ? dura(est.tiempo) : ''].filter(Boolean).join(', ') : '';
      if (i === 2) return n > 2 && m ? nombre(m.p) : '';
      if (i === 3) return n > 2 && m ? gasto(plato).t : '';
      return n === 4 && m ? `${T('a la mesa', 'on the table')} ${hora(llegada(plato))}` : '';
    };
    const datos = PASOS.map((_, i) => dato(i));
    return `<ol class="camino" aria-label="${T('Tu plan', 'Your plan')}">${PASOS.map((_, i) => `<li class="${i < n ? 'pasado' : i === n ? 'ahora' : ''}"${i === n ? ' aria-current="step"' : ''}>${ir(i) && i !== n ? `<a href="${ir(i)}">` : '<span>'}<b>${i < n ? I.tilde : i + 1}</b><em>${nombrePaso(i)}${datos[i] ? `<small>${datos[i]}</small>` : ''}</em>${ir(i) && i !== n ? '</a>' : '</span>'}</li>`).join('')}</ol>${n ? `<p class="plan-movil">${datos.filter(Boolean).join(' · ')}</p>` : ''}`;
  }
  // Lo que cuesta la lista de este plato: la que se armó al elegirlo, o lo que falta hoy.
  function gasto(id) {
    const m = mirar(PLATO[id]), xs = est.lista?.id === id ? m.todo.filter((x) => est.lista.ks.includes(x.k)) : m.falta, sin = xs.filter((x) => !x.p).length;
    const c = xs.reduce((t, x) => t + (x.p ? x.p.c * x.q : 0), 0);
    return { n: xs.length, sin, c, t: diGasto(xs.length, sin, c) };
  }
  const diGasto = (n, sin, c) => (!n ? T('nada que comprar', 'nothing to buy') : sin === n ? T('sin precio', 'no price') : `${sin ? T('desde ', 'from ') : ''}${plata(c)}`);
  // El ritmo de la persona: lo que tardó de verdad contra lo que decía la receta.
  function ritmo() {
    const h = Object.values(est.hechos).filter((x) => x.real?.min && x.plan?.receta);
    return h.length ? Math.min(2, Math.max(.5, h.reduce((t, x) => t + x.real.min, 0) / h.reduce((t, x) => t + x.plan.receta, 0))) : 1;
  }
  const previsto = (p) => Math.round(p.minutos * ritmo() / 5) * 5;
  const enMarcha = (id) => est.arranque?.id === id && Date.now() - est.arranque.t < 864e5;
  const llegada = (id) => (enMarcha(id) ? est.arranque.t : Date.now()) + previsto(PLATO[id]) * 60000;
  // El anillo se completa a medida que tienes los ingredientes.
  const anillo = (m) => `<span class="anillo${m.falta.length ? '' : ' entero'}" style="--parte:${Math.round(m.parte * 100)}%">${svgPlato(m.p.id)}</span>`;
  const cabeza = (t, s = '') => `<div class="cabeza"><h1 tabindex="-1">${t}</h1>${s ? `<p>${s}</p>` : ''}</div>`;
  // Quien acompaña el recorrido: el modelo está en avatar.js.
  const AVA = window.AVATAR;
  const yo = (gesto, cosa, t, s) => `<div class="yo" data-cosa="1">${AVA.dibujar(gesto, cosa)}<div class="globo"><h1 tabindex="-1">${t}</h1><p id="dice">${s}</p></div></div>`;
  const yoDice = (gesto, cosa, t) => `<div class="yo chico">${AVA.dibujar(gesto, cosa)}<div class="globo"><p id="dice">${t}</p></div></div>`;
  let vuelve = 0;
  function decir(t, gesto = 'contento', cosa = '') {
    const y = $('.yo'), d = $('#dice');
    if (!y || !d) return;
    d.innerHTML = t; $('.yo-cara', y).outerHTML = AVA.dibujar(gesto, cosa);
    y.classList.remove('habla'); void y.offsetWidth; y.classList.add('habla');
    clearTimeout(vuelve); if (gesto === 'contento') vuelve = setTimeout(() => { const o = $('.yo .yo-cara'); if (o === $('.yo-cara', y) && y.isConnected) o.outerHTML = AVA.dibujar('cocina', cosa); }, 2600);
  }
  const diceTope = () => { const n = platos.map(mirar).filter(dentro).length; return est.tope ? (n ? `${est.tope < 0 ? T('Sin gastar nada', 'Without spending anything') : T(`Con ${pesos(est.tope)}`, `With ${pesos(est.tope)}`)} ${T(`${n === 1 ? 'entra' : 'entran'} <b>${n} de ${platos.length}</b> platos.`, `<b>${n} of ${platos.length}</b> dishes fit.`)}` : T('Todavía no llega para ninguno. Suma lo que tengas en casa.', 'Not enough for any dish yet. Add what you have at home.')) : T('Anotado: el dinero no es problema hoy.', 'Noted: money is no problem today.'); };
  const tarjeta = (m, destino, pie) => `<a class="carta" href="#/${destino}/${m.p.id}"><span class="arte">${propios() ? anillo(m) : svgPlato(m.p.id)}</span><span class="cuerpo"><strong>${nombre(m.p)}</strong>${datosDe(m.p)}<span class="cta">${pie(m)}</span></span></a>`;
  const leFalta = (m) => (!m.falta.length ? `<b class="ok">${T('Tienes todo', 'You have it all')}</b>` : m.falta.length < 4 ? `${T('Te falta', 'You need')} ${lista(m.falta.map((x) => baja(x.k)))}` : T(`Tienes ${m.todo.length - m.falta.length} de ${m.todo.length}`, `You have ${m.todo.length - m.falta.length} of ${m.todo.length}`));

  // ---------- gráficos ----------
  let trazos = [];
  // Una o dos líneas sobre el mismo eje, que arranca en cero. Al pasar el dedo o el mouse se lee cada mes.
  function curva(series, meses, fmt, etiqueta) {
    const W = innerWidth < 760 ? 340 : 640, H = 220, n = meses.length, tope = Math.max(...series.flatMap((x) => x.v)) * 1.08;
    const X = (i) => +(8 + i * (W - 16) / (n - 1)).toFixed(1), Y = (v) => +(H - 30 - v / tope * (H - 42)).toFixed(1), g = trazos.push({ series, meses, fmt, X, Y, W }) - 1;
    return `<figure class="grafico" data-g="${g}"><figcaption>${series.map((x) => `<span class="${x.c}"><i></i>${x.n} <b>${fmt(x.v.at(-1))}</b></span>`).join('')}</figcaption>
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${etiqueta}"><path class="piso" d="M8 ${H - 30}H${W - 8}"/>${series.map((x) => `<polyline class="${x.c}" points="${x.v.map((v, i) => `${X(i)},${Y(v)}`).join(' ')}"/><circle class="${x.c}" cx="${X(n - 1)}" cy="${Y(x.v.at(-1))}" r="5"/>`).join('')}
      <g class="mira" hidden><path d="M0 8V${H - 30}"/>${series.map((x) => `<circle class="${x.c}" r="6"/>`).join('')}</g>
      ${[0, Math.floor((n - 1) / 2), n - 1].map((i, j) => `<text x="${X(i)}" y="${H - 8}" text-anchor="${['start', 'middle', 'end'][j]}">${mesDe(meses[i])}</text>`).join('')}</svg><p class="lee" aria-live="off">${T(`Recorre la línea para ver cada ${meses[0].length === 4 ? 'año' : 'mes'}.`, `Move along the line to see each ${meses[0].length === 4 ? 'year' : 'month'}.`)}</p></figure>`;
  }
  function leerCurva(e) {
    const f = e.target.closest?.('.grafico');
    if (!f) return;
    const g = trazos[f.dataset.g], c = $('svg', f).getBoundingClientRect(), n = g.meses.length;
    const i = Math.max(0, Math.min(n - 1, Math.round(((e.clientX - c.left) / c.width * g.W - 8) / (g.W - 16) * (n - 1)))), mira = $('.mira', f);
    mira.removeAttribute('hidden');
    $('path', mira).setAttribute('transform', `translate(${g.X(i)} 0)`);
    $$('circle', mira).forEach((o, j) => { o.setAttribute('cx', g.X(i)); o.setAttribute('cy', g.Y(g.series[j].v[i])); });
    $('.lee', f).innerHTML = `<b>${mesDe(g.meses[i])}</b>: ${g.series.map((x) => `${x.n.toLowerCase()} ${g.fmt(x.v[i])}`).join(' · ')}`;
  }
  const lamina = (h, txt, dib, accion) => `<section class="lamina"><div class="dice"><h2>${h}</h2><p>${txt}</p>${accion ? `<div class="accion">${accion}</div>` : ''}</div><div class="muestra">${dib}</div></section>`;
  // Barras simples: [nombre, valor, texto, clase].
  const filas = (xs, max = Math.max(...xs.map((x) => x[1]))) => `<div class="barras">${xs.map(([t, v, d, c = '']) => `<div class="${c}"><span>${t}</span><b>${d}</b><i style="--n:${(v / max * 100).toFixed(1)}%"></i></div>`).join('')}</div>`;

  // La historia de un precio: contra la inflación, y contra las otras zonas.
  function historia(k) {
    const c = cambio(k), b = base(k), ipc = HIS.ipc[c.reg];
    if (!c.larga) return `<div class="historia"><p>${T(`De este corte hay tres datos: hace un año, <b>${plata(c.v[0] * b.n)}</b>; el mes pasado, <b>${plata(c.v[1] * b.n)}</b>; ahora, <b>${plata(c.v[2] * b.n)}</b>.`, `There are three data points for this cut: a year ago, <b>${plata(c.v[0] * b.n)}</b>; last month, <b>${plata(c.v[1] * b.n)}</b>; now, <b>${plata(c.v[2] * b.n)}</b>.`)}</p></div>`;
    const v = c.v.map((x) => x * b.n), zonas = Object.entries(HIS.series[k]).map(([r, x]) => [r, x.at(-1) * b.n]).sort((x, y) => x[1] - y[1]);
    return `<div class="historia"><h3>${T(`El precio desde ${mesLargo(HIS.meses[0])}`, `The price since ${mesLargo(HIS.meses[0])}`)} <small>${b.t}, ${zonaN(c.reg)}</small></h3>
      ${curva([{ n: T('Precio del INDEC', 'INDEC price'), v, c: 'uno' }, { n: T('Si hubiera seguido a la inflación', 'If it had followed inflation'), v: ipc.map((x) => v[0] * x / ipc[0]), c: 'gris' }], HIS.meses, plata, T(`Precio de ${baja(k)} mes a mes contra la inflación`, `Monthly price of ${baja(k)} against inflation`))}
      ${Math.abs(rastreado(k).c * b.n / v.at(-1) - 1) > .03 && c.reg === est.region ? `<p class="suave">${T('El precio rastreado de arriba es otro porque también promedia otras fuentes oficiales. El INDEC es el único que publica la historia completa.', 'The tracked price above differs because it also averages other official sources. INDEC is the only one that publishes the full history.')}</p>` : ''}
      ${zonas.length > 2 ? `<h3>${T('Dónde está más barato', 'Where it is cheapest')}</h3>${filas(zonas.map(([r, x]) => [zonaN(r) + (r === est.region ? ` <em>${T('tu zona', 'your area')}</em>` : ''), x, plata(x), r === est.region ? 'mia' : '']))}` : `<p class="suave">${T('El INDEC sólo publica este precio para el Gran Buenos Aires, así que no se puede comparar entre zonas.', 'The statistics office only publishes this price for Greater Buenos Aires, so areas cannot be compared.')}</p>`}</div>`;
  }

  // ---------- lo que pregunta la gente ----------
  const preguntasDe = (id) => PRE.lista.filter((q) => q.platos.includes(id)).sort((a, b) => b.vistas - a.vistas);
  const miles = (n) => n.toLocaleString(T('es-AR', 'en-US'));
  const foro = (q) => `https://cooking.stackexchange.com/q/${q.id}`;
  const lecturas = (q) => `${miles(q.vistas)} ${T('lecturas', 'views')}`;

  // ---------- pantallas ----------
  const V = {}, LEMA = () => T('Del dato al plato', 'From data to dish');
  let estante = Object.keys(pantalla.grupos)[0], busca = '', sorpresa = null, nPaso = 0, juntos = false, editando = null, viendo = null, sector = 0, tema = '';

  V.inicio = () => {
    const tira = ['bibimbap', 'empanadas_carne', 'ceviche_clasico', 'pollo_frito_coreano', 'noquis', 'arepas_reina', 'pizza', 'tonkatsu', 'pabellon', 'locro'].map((id) => `<span>${svgPlato(id)}</span>`).join('');
    const hechos = Object.keys(est.hechos).length;
    return `<section class="portada"><div class="portada-txt"><h1 tabindex="-1">${T('¿Qué cocino con lo que tengo?', 'What can I cook with what I have?')}</h1>
      <p class="lema">${T('Mi proyecto: del dato al plato', 'My project: from data to dish')}</p>
      <p>${T('Cuéntanos qué hay en tu cocina. Te decimos qué plato sale, qué te falta, cuánto cuesta y cómo se hace.', 'Tell us what is in your kitchen. We tell you what you can make, what is missing, what it costs and how to cook it.')}</p>
      <a class="boton grande" href="#/tengo">${propios() ? T('Seguir con lo mío', 'Pick up where I left off') : T('Empezar por mi cocina', 'Start with my kitchen')}</a></div>
      <div class="tira" aria-hidden="true"><div>${tira}${tira}</div></div></section>
      <section class="puertas" aria-label="${T('Secciones', 'Sections')}">
        <a href="#/recetario">${I.libro}<strong>${T('Recetario', 'Recipes')}</strong><span>${T(`${platos.length} platos, ordenados por cocina`, `${platos.length} dishes, sorted by cuisine`)}</span></a>
        <a href="#/comentarios">${I.voz}<strong>${T('Comentarios', 'Comments')}</strong><span>${T(`${PRE.lista.length} dudas de la gente sobre estos platos, con su respuesta`, `${PRE.lista.length} questions people ask about these dishes, answered`)}</span></a>
        <a href="#/datos">${I.grafico}<strong>${T('Los datos', 'The data')}</strong><span>${T('Qué subió, qué bajó y dónde conviene comprar', 'What went up, what went down and where it is cheaper')}</span></a>
        <a href="#/pasaporte">${I.sello}<strong>${T('Mi pasaporte', 'My passport')}</strong><span>${hechos ? T(`Llevas ${hechos} de ${platos.length} sellos`, `${hechos} of ${platos.length} stamps`) : T('Un sello por cada plato que cocinas', 'A stamp for every dish you cook')}</span></a>
      </section>`;
  };

  const azulejos = () => {
    const b = simple(busca.trim());
    const ks = b ? Object.keys(ING).filter((k) => simple(`${ING[k].nombre} ${corto(k)} ${EN.ingredientes[k]}`).includes(b)) : pantalla.grupos[estante];
    return ks.map((k) => `<button type="button" class="azulejo" data-k="${k}" aria-pressed="${tengo.has(k)}"><span class="ok-marca">${I.tilde}</span>${svgIng(k)}<span>${corto(k)}</span></button>`).join('') || `<p class="suave">${T('Ese ingrediente no se usa en ninguno de los 20 platos.', 'None of the 20 dishes uses that ingredient.')}</p>`;
  };
  const estantes = () => Object.entries(pantalla.grupos).map(([g, ks]) => { const c = ks.filter((k) => tengo.has(k)).length; return `<button type="button" data-estante="${g}" aria-pressed="${!busca && g === estante}">${svgIng({ Verdulería: 'zanahoria', 'Carnes y pescados': 'bife', Heladera: 'leche', Almacén: 'arroz', Condimentos: 'aceite' }[g])}<span>${grupoN(g)}</span>${c ? `<b>${c}</b>` : ''}</button>`; }).join('');

  function pista() {
    const ms = platos.map(mirar), listos = ms.filter((m) => !m.falta.length);
    if (!propios()) return { listos, t: T('Toca lo que tienes: los platos se van llenando de color.', 'Tap what you have and we will show you the closest dishes.') };
    const uno = ms.filter((m) => m.falta.length === 1), cuenta = {};
    uno.forEach((m) => { (cuenta[m.falta[0].k] ??= []).push(m.p); });
    const [k, ps] = Object.entries(cuenta).sort((a, b) => b[1].length - a[1].length)[0] || [];
    if (k) return { listos, k, t: `${T('¿Tienes', 'Do you have')} <b>${baja(k)}</b>? ${ps.length > 1 ? T(`Suma ${ps.length} platos`, `It unlocks ${ps.length} dishes`) : T(`Sale ${nombre(ps[0])}`, `You could make ${nombre(ps[0])}`)}.` };
    const m = ms.filter((x) => x.falta.length).sort(orden)[0];
    return { listos, t: m ? T('Sigue sumando: estos son los que más cerca están.', 'Keep adding: these are the closest ones.') : T(`¡Tienes para los ${platos.length} platos!`, `You can make all ${platos.length} dishes!`) };
  }
  const mesada = () => { const { listos, t, k } = pista(); return `<p class="cuenta"><strong>${listos.length}</strong> ${listos.length === 1 ? T('plato listo para cocinar', 'dish ready to cook') : T('platos listos para cocinar', 'dishes ready to cook')}</p><p class="pista">${t}${k ? ` <button type="button" class="enlace" data-k="${k}" data-pista>${T('Sí, tengo', 'Yes, I do')}</button>` : ''}</p>`; };

  const cerca = () => (propios() ? platos.map(mirar).sort(orden).slice(0, 4).map((m) => `<li>${anillo(m)}<span><strong>${nombre(m.p)}</strong>${m.falta.length ? T(`Te ${m.falta.length === 1 ? 'falta 1 cosa' : `faltan ${m.falta.length} cosas`}`, `${m.falta.length} ${m.falta.length === 1 ? 'thing' : 'things'} missing`) : `<b>${T('¡Listo!', 'Ready!')}</b>`}</span></li>`).join('') : '');
  V.tengo = () => `${camino('tengo')}${yo('pregunta', svgIng('zanahoria'), T('¿Qué hay en tu cocina?', 'What is in your kitchen?'), T('Soy Alberto. Toca lo que tienes y te digo qué sale.', 'I\'m Alberto. Tap what you have and I\'ll tell you what you can make.'))}
    <div class="cocina"><div class="alacena">
      <section class="bolsillo"><h2>${T('¿Tienes presupuesto para comprar algo?', 'Do you have a budget to buy anything?')}</h2><div class="opciones plata">${[[-1, T('No, con lo que hay', 'No, just what I have')], ...[5000, 10000, 20000].map((v) => [v, `${T('Hasta', 'Up to')} ${pesos(v)}`]), [0, T('Sin límite', 'No limit')]].map(([v, t]) => opcion('tope', v, est.tope === v, '', t)).join('')}</div></section>
      <label class="buscar">${I.lupa}<span class="oculto">${T('Buscar un ingrediente', 'Search for an ingredient')}</span><input id="buscar" type="search" placeholder="${T('Buscar un ingrediente', 'Search for an ingredient')}" autocomplete="off" value="${esc(busca)}"></label>
      <div class="estantes" id="estantes">${estantes()}</div>
      <div class="azulejos" id="azulejos">${azulejos()}</div>
      <p class="suave">${T('La sal y el agua van siempre. Aceite, azúcar y especias ya están marcados: sácalos si no tienes.', 'Salt and water are always included. Oil, sugar and spices are already ticked: untick them if you have none.')} <button type="button" class="enlace" data-acc="vaciar">${T('Empezar de cero', 'Start over')}</button></p></div>
    <aside class="mesada"><div id="mesada">${mesada()}</div>
      <ol class="cerca" id="cerca">${cerca()}</ol>
      <a class="boton ancho" id="seguir" href="#/mesa"${propios() ? '' : ' hidden'}>${T('Listo, seguir', 'Done, next')}</a>
      <button type="button" class="boton claro ancho" id="ejemplo" data-acc="ejemplo"${propios() ? ' hidden' : ''}>${T('Probar con una cocina de ejemplo', 'Try a sample kitchen')}</button></aside></div>`;

  const opcion = (acc, v, on, dib, t, s = '') => `<button type="button" class="opcion" data-acc="${acc}" data-v="${v}" aria-pressed="${on}">${dib}<strong>${t}</strong>${s ? `<span>${s}</span>` : ''}</button>`;
  const gente = (n) => `<span class="gente">${Array.from({ length: Math.min(n, 12) }, (_, i) => `<svg viewBox="0 0 24 34" aria-hidden="true"><circle cx="12" cy="8" r="7" fill="${['#E2452F', '#FFC21A', '#1E7B4C', '#2F7D9E'][i % 4]}"/><path d="M1 34Q1 17 12 17T23 34Z" fill="${['#E2452F', '#FFC21A', '#1E7B4C', '#2F7D9E'][i % 4]}"/></svg>`).join('')}</span>`;
  const cuantos = () => `<div class="cuantos"><button type="button" data-acc="menos" aria-label="${T('Una persona menos', 'One person less')}">−</button><output aria-live="polite">${est.personas}</output><button type="button" data-acc="mas" aria-label="${T('Una persona más', 'One person more')}">+</button></div>`;
  V.mesa = () => {
    const n = platos.map(mirar).filter(entra).length;
    return `${camino('mesa')}${yo('pregunta', RELAX, T('¿Quiénes se sientan a la mesa?', 'Who is coming to the table?'), T('Cuéntame eso, el tiempo y con qué cocinas. Así no te propongo cualquier cosa.', 'Tell me that, your time and what you cook with, so I suggest something that fits.'))}
    <div class="preguntas">
      <section><h2>${T('¿Cuántos comen?', 'How many are eating?')}</h2><div class="fila-gente">${cuantos()}${gente(est.personas)}</div></section>
      <section><h2>${T('¿Cuánto tiempo tienes?', 'How much time do you have?')}</h2><div class="opciones cuatro">${[[45, T('45 min', '45 min')], [60, T('1 hora', '1 hour')], [120, T('2 horas', '2 hours')], [999, T('Sin apuro', 'No rush')]].map(([v, t]) => opcion('tiempo', v, est.tiempo === v, v === 999 ? RELAX : v === 120 ? `<span class="dos">${esfera(1)}${esfera(1)}</span>` : esfera(v / 60), t)).join('')}</div></section>
      <section><h2>${T('¿Con qué cocinas?', 'What do you cook with?')}</h2><div class="opciones tres">${opcion('equipo', 'hornalla', est.hornalla, APARATO.sarten, T('Hornalla o anafe', 'Stove or hob'))}${opcion('equipo', 'horno', est.horno, APARATO.horno, FORMA('horno'))}${opcion('equipo', 'freidora', est.freidora, APARATO.freidora, FORMA('freidora'))}</div>${est.hornalla ? '' : `<p class="suave">${T('Casi todos los platos hierven o saltean algo. Sin hornalla quedan los que van enteros al horno.', 'Most dishes boil or fry something. Without a stove, only the ones cooked entirely in the oven are left.')}</p>`}</section>
      <section class="donde" id="zona"><div><h2>${T('¿Dónde compras?', 'Where do you shop?')}</h2><p class="suave">${T('Los precios cambian según la zona. Toca el mapa o elige de la lista.', 'Prices change by area. Tap the map or pick from the list.')}</p>
        <button type="button" class="boton" data-acc="ubicar">${I.pin}${T('Usar mi ubicación', 'Use my location')}</button><p class="suave">${T('Tu ubicación se usa sólo aquí, en tu navegador. No se guarda ni se envía.', 'Your location is used only here, in your browser. It is not stored or sent.')}</p>
        <div class="zonas">${Object.keys(precios.regiones).map((k) => `<button type="button" data-acc="region" data-v="${k}" aria-pressed="${k === est.region}">${zonaN(k)}</button>`).join('')}</div></div>${MAPA.svg(est.region)}</section>
    </div>
    <div class="avanzar"><p>${n ? T(`${n === 1 ? 'Entra' : 'Entran'} <b>${n} de ${platos.length}</b> platos.`, `<b>${n} of ${platos.length}</b> dishes fit.`) : T('Ningún plato entra con esto. Prueba con más tiempo o más dinero.', 'No dish fits. Try more time or a bigger budget.')}${est.tope > 0 ? T(' Lo que no tiene precio no se puede contar.', ' Items without a price cannot be counted.') : ''}</p>${n ? `<a class="boton grande" href="#/plato">${T('Ver mi plato', 'Show my dish')}</a>` : ''}</div>`;
  };

  V.plato = () => {
    if (!propios()) return `${camino('plato')}${cabeza(T('Primero cuéntanos qué tienes', 'First, tell us what you have'), T('Con eso te recomendamos un plato.', 'Then we can suggest a dish.'))}<div class="avanzar"><a class="boton grande" href="#/tengo">${T('Ir a mi cocina', 'Go to my kitchen')}</a></div>`;
    const ms = platos.map(mirar).filter(entra).sort(orden);
    if (!ms.length) return `${camino('plato')}${cabeza(T('Con esas condiciones no entra ninguno', 'Nothing fits those answers'), T('Afloja el tiempo o el gasto y vuelve a probar.', 'Allow more time or a bigger budget and try again.'))}<div class="avanzar"><a class="boton grande" href="#/mesa">${T('Cambiar las respuestas', 'Change my answers')}</a></div>`;
    const m = ms.find((x) => x.p.id === sorpresa) || ms[0], otros = ms.filter((x) => x !== m);
    const listos = otros.filter((x) => !x.falta.length), casi = otros.filter((x) => x.falta.length && x.falta.length < 4), lejos = otros.filter((x) => x.falta.length > 3);
    const t = !m.falta.length ? `${T('Hoy sale', 'Today you can make')} <br><b>${nombre(m.p)}</b>` : m.falta.length === 1 ? `${T('Estás a una cosa de', 'You are one thing away from')} <br><b>${nombre(m.p)}</b>` : `${T('Tu plato de hoy:', 'Your dish today:')} <br><b>${nombre(m.p)}</b>`;
    const grupo = (h, s, l) => (l.length ? `<section class="grupo"><h2>${h}</h2><p class="suave">${s}</p><div class="cartas">${l.map((x) => tarjeta(x, 'compra', (y) => `${leFalta(y)}${y.falta.length ? `<br><b>${costo(y)}</b>` : ''}`)).join('')}</div></section>` : '');
    return `${camino('plato')}${yoDice(m.falta.length ? 'cocina' : 'contento', svgPlato(m.p.id), !m.falta.length ? T('Con lo que tienes, yo haría este.', 'With what you have, I would make this one.') : T('Yo haría este. Es el que más cerca te queda.', 'I would make this one. It is the closest for you.'))}<section class="elegido"><span class="arte">${anillo(m)}</span><div><h1 tabindex="-1">${t}</h1>
      <p class="relato">${T(`Tienes <b>${m.todo.length - m.falta.length} de los ${m.todo.length}</b> ingredientes.`, `You have <b>${m.todo.length - m.falta.length} of the ${m.todo.length}</b> ingredients.`)} ${m.falta.length ? `${T('Te falta', 'You need')} ${lista(m.falta.map((x) => baja(x.k)))}. ` : ''}${T(`Está en <b>${dura(m.p.minutos)}</b>${forma(m.p.id) ? `, en ${FORMA(forma(m.p.id)).toLowerCase()}` : ''}, para ${est.personas}.`, `Ready in <b>${dura(m.p.minutos)}</b>${forma(m.p.id) ? `, in the ${FORMA(forma(m.p.id)).toLowerCase()}` : ''}, for ${est.personas}.`)}</p>
      ${notaDe(m.p) ? `<p class="nota">${notaDe(m.p)}</p>` : ''}<p class="precio-grande">${costo(m)}${m.sin && m.sin < m.falta.length ? `<small>${T(`y ${m.sin === 1 ? 'una cosa' : `${m.sin} cosas`} sin precio`, `plus ${m.sin} without a price`)}</small>` : ''}</p>
      ${m.falta.length ? `<p class="en-zona">${I.pin}${T('Precios de', 'Prices for')} ${zonaN(est.region)} <button type="button" class="enlace" data-acc="iraZona">${T('Cambiar', 'Change')}</button></p>` : ''}
      <div class="botones"><a class="boton grande" href="#/${m.falta.length ? 'compra' : 'cocinar'}/${m.p.id}">${m.falta.length ? T('Quiero este', 'I want this one') : T('A cocinar', 'Let\'s cook')}</a>${ms.length > 1 ? `<button type="button" class="boton claro grande" data-acc="sorpresa">${T('Sorpréndeme', 'Surprise me')}</button>` : ''}</div></div></section>
      ${grupo(T('También salen ya', 'Also ready now'), T('Con lo que tienes, sin comprar nada.', 'With what you have, nothing to buy.'), listos)}${grupo(T('Con una compra chica', 'With a small shop'), T('Te faltan entre una y tres cosas.', 'You are missing one to three things.'), casi)}${grupo(T('Para otro día', 'For another day'), T('Hay que comprar bastante.', 'These need a bigger shop.'), lejos)}`;
  };

  // ---------- la compra ----------
  function renglon(x) {
    const { k, q, p } = x, b = base(k), r = rastreado(k), c = corto(k);
    const u = ING[k].unidad, cont = contable(k), mio = est.mios[k];
    // En qué se lo puede cargar: por unidad (una palta), por kilo o por gramo.
    const us = u === 'un' ? [['un', T('unidades', 'units'), 1]] : [...(cont ? [['c', unoDe(k), cont[3]]] : []), ...(u === 'g' ? [['kg', 'kg', 1000], ['g', 'g', 1]] : [['l', T('litro', 'litre'), 1000], ['ml', 'ml', 1]])];
    const elige = mio?.u ? { u: mio.u, n: mio.n } : mio ? { u: us.at(-1)[0], n: mio.por } : cont && !r ? { u: 'c', n: 1 } : { u: us.at(-1)[0], n: pantalla.envase[k] || b.n };
    if (!mio?.u && elige.n === 1000 && us.length > 1) { elige.n = 1; elige.u = us.at(-2)[0]; }
    const envase = elige.n * us.find((x) => x[0] === elige.u)[2], c1 = cambio(k);
    const paquete = mio && (mio.u === 'c' ? `${mio.n} ${mio.n > 1 ? (ingles() ? EN.contables[k] : cont)[1] : unoDe(k)}` : u === 'un' ? mio.por : peso(k, mio.por));
    const linea = p?.mio ? `${T('Tu precio:', 'Your price:')} <b>${pesos(p.mio.v)}</b> ${T('por', 'for')} ${paquete}. ${T('Lo viste el', 'Seen on')} ${p.mio.f}.` : r ? `${T('Precio rastreado:', 'Tracked price:')} <b>${plata(r.c * b.n)}</b> ${b.t}${cont ? T(`, unos ${plata(r.c * cont[3])} por ${unoDe(k)}`, `, about ${plata(r.c * cont[3])} per ${unoDe(k)}`) : ''}` : T('Todavía no tiene precio rastreado', 'No tracked price yet.');
    const detalle = !p?.mio && r ? `<span class="fuente">${r.otra ? T('No hay precio de tu zona: es el de Buenos Aires. ', 'No price for your area: this is the one for Buenos Aires. ') : ''}${redondo(r.a * b.n) !== redondo(r.b * b.n) ? T(`Va de ${plata(r.a * b.n)} a ${plata(r.b * b.n)}. `, `Ranges from ${plata(r.a * b.n)} to ${plata(r.b * b.n)}. `) : ''}${mes(r.de)}</span>` : '';
    return `<li class="item${x.hay ? ' comprado' : ''}"><button type="button" class="check" data-acc="comprado" data-v="${k}" aria-pressed="${x.hay}" aria-label="${T('Ya tengo', 'I have')} ${baja(k)}">${I.tilde}</button>${svgIng(k)}
      <div class="que"><strong>${c}</strong><span>${cuanto(k, q)}</span></div><div class="vale">${p ? plata(p.c * q) : '—'}</div>
      <div class="de">${linea} <button type="button" class="enlace" data-acc="editar" data-v="${k}">${p ? T('Cambiar', 'Change') : T('Poner el que viste', 'Add the one you saw')}</button>${detalle}</div>
      ${c1 ? `<div class="tendencia ${rumbo(c1)}">${I[rumbo(c1)]}<p><b>${T('En un año', 'In a year')} ${movio(c1.anio)}.</b> ${{ sube: T(`Más que la inflación (${pct(c1.inf)}).`, `More than inflation (${pct(c1.inf)}).`), baja: T(`Menos que la inflación (${pct(c1.inf)}): está más barato que antes.`, `Less than inflation (${pct(c1.inf)}): cheaper than before.`), igual: T(`Parecido a la inflación (${pct(c1.inf)}).`, `Close to inflation (${pct(c1.inf)}).`) }[rumbo(c1)]}${c1.tres === null ? '' : ` ${T('En los últimos tres meses', 'Over the last three months it')} ${movio(c1.tres)}.`}</p><button type="button" class="enlace" data-acc="historia" data-v="${k}" aria-expanded="${viendo === k}">${viendo === k ? T('Cerrar', 'Close') : T('Ver la historia', 'See the history')}</button></div>${viendo === k ? historia(k) : ''}` : ''}
      ${editando === k ? `<form class="editar" data-k="${k}"><label>${T('Lo vi a', 'I saw it at')}<span>$ <input name="v" inputmode="numeric" required autocomplete="off" value="${p?.mio ? p.mio.v : r ? redondo(r.c * envase) : ''}"></span></label><label>${T('por', 'for')}<span><input name="por" inputmode="decimal" required value="${elige.n}"> ${us.length > 1 ? `<select name="u" aria-label="${T('Unidad', 'Unit')}">${us.map(([v, t]) => `<option value="${v}"${v === elige.u ? ' selected' : ''}>${t}</option>`).join('')}</select>` : us[0][1]}</span></label><button class="boton">${T('Guardar', 'Save')}</button>${p?.mio ? `<button type="button" class="enlace" data-acc="olvidar" data-v="${k}">${r ? T('Volver al rastreado', 'Back to the tracked price') : T('Borrar', 'Delete')}</button>` : ''}</form>` : ''}</li>`;
  }
  V.compra = (id) => {
    const m = mirar(PLATO[id]), xs = m.todo.filter((x) => est.lista.ks.includes(x.k));
    const con = xs.filter((x) => x.p), sin = xs.length - con.length, total = con.reduce((s, x) => s + x.p.c * x.q, 0), quedan = xs.filter((x) => !x.hay).length;
    if (!xs.length) return `${camino('compra', id)}${cabeza(T('No te falta nada', 'You have everything'), `${T('Tienes todo para', 'All set for')} ${nombre(m.p)}.`)}<div class="solo-plato">${svgPlato(id)}</div><div class="avanzar centro"><a class="boton grande" href="#/cocinar/${id}">${T('A cocinar', 'Let\'s cook')}</a></div>`;
    return `${camino('compra', id)}${yo('cocina', svgIng(xs[0].k), xs.length === 1 ? T('Te falta una sola cosa', 'You only need one thing') : T(`Te faltan ${xs.length} cosas`, `You need ${xs.length} things`), `${T('Para', 'For')} ${nombre(m.p)}. ${T('Marca lo que ya conseguiste y el anillo se completa.', 'Tick what you already got to complete the ring.')}`)}<div class="compra"><div>
      <ul class="items">${xs.map(renglon).join('')}</ul></div>
      <aside class="ticket"><span class="arte">${anillo(m)}</span>
        <p class="total"><span>${sin ? T('Desde', 'From') : T('Total aproximado', 'Estimated total')}</span><strong>${con.length ? plata(total) : T('Sin precio', 'No price')}</strong>${sin ? `<small>${T(`Falta sumar ${sin === 1 ? 'una cosa' : `${sin} cosas`} sin precio`, `Plus ${sin} without a price`)}</small>` : ''}${est.tope && total > Math.max(0, est.tope) ? `<small class="ojo">${T(`Te pasas ${plata(total - Math.max(0, est.tope))} de lo que querías gastar`, `${plata(total - Math.max(0, est.tope))} over your budget`)}</small>` : ''}</p>
        <div class="para"><span>${T('Para cuántos', 'Servings')}</span>${cuantos()}</div>
        <label class="zona"><span>${I.pin}${T('Precios de', 'Prices for')}</span><select id="region">${Object.entries(precios.regiones).map(([k]) => `<option value="${k}"${k === est.region ? ' selected' : ''}>${zonaN(k)}</option>`).join('')}</select></label>
        <a class="boton ancho" href="#/cocinar/${id}">${quedan ? T('Ver la receta', 'See the recipe') : T('¡A cocinar!', 'Let\'s cook!')}</a><button type="button" class="boton claro ancho" data-acc="copiar" data-v="${id}">${T('Copiar la lista', 'Copy the list')}</button>
        <p class="suave">${T('Es lo que gasta la receta, no el paquete entero.', 'This is what the recipe uses, not the whole package.')}</p></aside></div>`;
  };

  // ---------- la receta ----------
  function leer(t) {
    const k4 = est.personas / 4, usa = [], min = [];
    const h = t.replace(/\{t:(\d+)\}/g, (_, n) => { min.push(+n); return n === '60' ? T('1 hora', '1 hour') : n === '90' ? T('1 hora y media', '1 and a half hours') : `${n} ${n === '1' ? T('minuto', 'minute') : T('minutos', 'minutes')}`; })
      .replace(/\{(\w+)(?:=(\d+))?\}( fritos| batidos)?/g, (_, k, n, adj = '') => {
        if (k === 'agua') { const ml = Math.round(n * k4 / 10) * 10; return `<mark>${ml >= 1000 ? `${(ml / 1000).toLocaleString(T('es-AR', 'en-US'), { maximumFractionDigits: 1 })} ${ml === 1000 ? T('litro', 'litre') : T('litros', 'litres')}` : `${ml} ml`} ${T('de agua', 'of water')}</mark>`; }
        if (k === 'sal') { const f = fraccion(n * k4); return `<mark>${f.t} ${f.v > 1 ? T('cucharaditas', 'teaspoons') : T('cucharadita', 'teaspoon')} ${T('de sal', 'of salt')}</mark>`; }
        if (k === 'n') return `<mark>${Math.max(1, Math.round(n * k4))}</mark>`;
        const q = n ? n * k4 : usoTotal[k], m = medida(k, q);
        usa.push([k, m]);
        return `<mark>${m.larga}${m.gr ? ` (${m.gr})` : ''}</mark>${m.n === 1 ? adj.replace(/s$/, '') : adj}`;
      });
    return { h, usa, min };
  }
  let usoTotal = {};
  const pasoHtml = (id, s, i, n) => {
    const { h, usa, min } = leer(typeof s.texto === 'string' ? s.texto : s.texto[forma(id)]);
    return `<article class="paso"><p class="num">${T(`Paso ${i + 1} de ${n}`, `Step ${i + 1} of ${n}`)}</p><h2>${s.titulo}</h2>${usa.length ? `<div class="usa">${usa.map(([k, m]) => `<span>${svgIng(k)}<b>${m.corta}</b>${m.gr ? `<small>${m.gr}</small>` : ''}</span>`).join('')}</div>` : ''}<p class="texto">${h}</p>${min.length ? `<div class="tiempos">${min.map((x) => `<button type="button" class="boton claro" data-acc="contar" data-v="${x}" data-t="${s.titulo}">${I.reloj}${T('Contar', 'Time')} ${dura(x)}</button>`).join('')}</div>` : ''}</article>`;
  };
  // ---------- lo que opina la gente en la página de un referente ----------
  const deCien = (o, k) => Math.round(o.temas[k] / o.leidos * 100);
  const nota1 = (x) => x.toLocaleString(T('es-AR', 'en-US'), { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const estrellas = (o) => `<span class="estrellas" style="--p:${o.estrellas * 20}%" role="img" aria-label="${T(`${nota1(o.estrellas)} de 5 estrellas`, `${nota1(o.estrellas)} out of 5 stars`)}"></span>`;
  const votos = (o) => `${miles(o.votos)} ${o.votos === 1 ? T('voto', 'vote') : T('votos', 'votes')}`;
  // Un comentario leído en el momento desde su sitio. Aquí no se guarda ninguno.
  let leido = null, pedido = 0;
  const nombreCodigo = (k) => (COD.tono[k] || k === 'mixto' || k === 'neutro' ? T({ positivo: 'Elogio', negativo: 'Queja', mixto: 'Elogio y queja', neutro: 'Sin elogio ni queja' }[k], { positivo: 'Praise', negativo: 'Complaint', mixto: 'Praise and complaint', neutro: 'Neither praise nor complaint' }[k]) : k === 'duda' ? T('Pregunta algo', 'Asks something') : (COD.temas[k] || COD.funciones[k]).nombre[+ingles()]);
  function papelito() {
    const x = leido;
    if (!x || x.va) return `<p class="suave">${T('Buscando un comentario…', 'Looking for a comment…')}</p>`;
    if (x.error) return `<p class="suave">${T(`No pudimos traer el comentario desde ${x.s.nombre}. Prueba con otro.`, `We could not load the comment from ${x.s.nombre}. Try another one.`)}</p>`;
    const cs = [x.r.tono, ...x.r.temas.filter((k) => k === 'duda'), ...x.r.funciones, ...x.r.temas.filter((k) => k !== 'duda')];
    return `<blockquote lang="${x.s.idioma}">${x.r.antes ? '… ' : ''}${x.r.partes.map(([t, k]) => (k ? `<mark class="k-${k}">${esc(t)}</mark>` : esc(t))).join('')}${x.r.sigue ? '…' : ''}</blockquote>
      <p class="quien">${x.anio}, ${T('en', 'on')} ${x.s.nombre}. <a href="${esc(x.link)}" target="_blank" rel="noopener nofollow">${T('Ver el original', 'See the original')}</a></p>
      <ul class="codigos" aria-label="${T('Cómo lo clasificó el programa', 'How the program sorted it')}">${cs.map((k) => `<li class="k-${k}">${nombreCodigo(k)}</li>`).join('')}</ul>`;
  }
  async function buscarUno(s, consultas) {
    const n = pedido += 1;
    leido = { va: true }; const poner = () => { const o = $('#papelito'); if (o && n === pedido) o.innerHTML = papelito(); };
    poner();
    let x = { error: true, s };
    for (const q of consultas) { try { const d = await window.LECTOR.traer(s.url, q); if (!d.t) continue; x = { ...d, s, r: window.LECTOR.marcar(d.t) }; break; } catch { /* lo borraron o no respondió: se prueba el siguiente */ } }
    if (n === pedido) { leido = x; poner(); }
  }
  const alAzar = (xs) => xs[Math.floor(Math.random() * xs.length)];
  const leerUno = (id) => `<div class="leer-uno"><button type="button" class="boton claro" data-acc="uno" data-v="${id}">${T('Leer un comentario', 'Read a comment')}</button><div id="papelito" aria-live="polite"></div></div>`;
  function opina(id) {
    const o = OPI.platos[id], s = o && OPI.sitios[o.sitio];
    if (!o) return '';
    const otros = o.hablan.filter((h) => !h[3] && h[2] > 2), barra = (t, k) => `<div><span>${t}</span><b>${deCien(o, k)}%</b><i style="--n:${deCien(o, k)}%"></i></div>`;
    return `<section class="opina" id="opina"><h2>${T('Qué opina la gente', 'What people think')}</h2>
      <div class="puntaje"><strong>${nota1(o.estrellas)}</strong><div>${estrellas(o)}<span>${votos(o)} ${T('en', 'on')} ${s.nombre}</span></div></div>
      ${o.leidos >= 20 ? `<h3>${T(`En ${miles(o.leidos)} comentarios`, `In ${miles(o.leidos)} comments`)}</h3><div class="barras neutras">${barra(T('Cuentan que les gustó', 'Say they liked it'), 'bien')}${barra(T('Preguntan algo', 'Ask something'), 'duda')}</div><p class="suave">${T('El resto habla de otra cosa: no quiere decir que no les gustó.', 'The rest talk about something else: it does not mean they disliked it.')}</p>
      <h3>${T('De qué hablan', 'What they talk about')}</h3><ul class="hablan">${o.hablan.filter((h) => h[2] > 1).map((h) => `<li>${h[+ingles()]} <b>${h[2]}</b></li>`).join('')}</ul>${leerUno(id)}${otros.length ? `<p>${T(`Nuestra receta no lleva ${lista(otros.map((h) => h[0]))}, pero en los comentarios ${otros.length === 1 ? 'aparece' : 'aparecen'}. Una idea para variar.`, `Our recipe does not use ${lista(otros.map((h) => h[1]))}, but ${otros.length === 1 ? 'it comes' : 'they come'} up in the comments. One idea for a twist.`)}</p>` : ''}` : ''}
      <p class="suave">${T(`Las estrellas y los comentarios son sobre la receta de ${s.nombre}, no sobre la nuestra.`, `Stars and comments are about the ${s.nombre} recipe, not ours.`)} ${s.permiso ? `<a href="${s.url}${o.ruta}" target="_blank" rel="noopener">${T('Ver su receta', 'See their recipe')}${s.idioma === 'en' ? T(' (en inglés)', '') : T('', ' (in Spanish)')}</a>` : ''}</p>${s.permiso ? '' : `<p class="aviso-dato">${T(`Sólo en esta muestra: para publicarlo falta el permiso de ${s.nombre}.`, `Preview only: we still need permission from ${s.nombre} to publish this.`)}</p>`}</section>`;
  }

  V.cocinar = (id) => {
    const p = PLATO[id], m = mirar(p), R = pasosDe(id), n = R.length, fs = formasDe(id), h = est.hechos[id];
    usoTotal = Object.fromEntries(cantidades(id));
    nPaso = Math.min(nPaso, n);
    const g = gasto(id), qs = preguntasDe(id), listo = enMarcha(id), pasaron = listo ? Math.round((Date.now() - est.arranque.t) / 60000 / 5) * 5 : 0;
    const dur = R.map((s) => leer(typeof s.texto === 'string' ? s.texto : s.texto[forma(id)]).min.reduce((a, b) => a + b, 0));
    const fin = `<article class="paso fin"><span class="arte">${svgPlato(id)}</span><h2>${h ? T('Ya tienes este sello', 'You have this stamp') : T('¿Lo cocinaste?', 'Did you cook it?')}</h2><p class="texto">${h ? T(`Lo cocinaste el ${h.f}. Puedes cambiar tu comentario.`, `You cooked it on ${h.f}. You can edit your comment.`) : T('Suma el sello a tu pasaporte y anota cómo te salió.', 'Add the stamp to your passport and note how it went.')}</p>
      <form class="comentar" data-id="${id}"><fieldset><legend>${T('¿Cómo salió?', 'How was it?')}</legend>${NOTAS().map((t, i) => `<label><input type="radio" name="punt" value="${i + 1}"${(h?.punt || 2) === i + 1 ? ' checked' : ''}><span>${t}</span></label>`).join('')}</fieldset><label>${T('Tu comentario para la próxima', 'Your note for next time')}<textarea name="nota" rows="3" maxlength="300" placeholder="${T('Menos sal, más tiempo de horno…', 'Less salt, longer in the oven…')}">${esc(h?.nota || '')}</textarea></label><fieldset class="real"><legend>${T('Lo planeado y lo real', 'Planned and actual')}</legend><label>${T('¿Cuánto tardaste?', 'How long did it take?')}<span><input name="min" inputmode="numeric" autocomplete="off" value="${h?.real?.min || (pasaron >= 10 && pasaron < 600 ? pasaron : '')}"> min</span><small>${T('Plan:', 'Plan:')} ${dura(h?.plan?.min || previsto(p))}</small></label><label>${T('¿Cuánto gastaste?', 'How much did you spend?')}<span>$ <input name="gasto" inputmode="numeric" autocomplete="off" value="${h?.real?.gasto ?? ''}"></span><small>${T('Plan:', 'Plan:')} ${h?.plan ? diGasto(h.plan.n, h.plan.sin, h.plan.c) : g.t}</small></label></fieldset><button class="boton grande">${h ? T('Guardar', 'Save') : T('Quiero mi sello', 'Get my stamp')}</button></form></article>`;
    return `${camino('cocinar', id)}${yoDice(nPaso >= n && !juntos ? (h ? 'contento' : 'pregunta') : 'cocina', svgPlato(id), nPaso >= n && !juntos ? (h ? T('¡Muy bien! Ya es tuyo.', 'Well done! It is yours.') : T('¿Y? ¿Cómo salió?', 'So? How did it go?')) : nPaso ? T(`Vamos bien. ${n - nPaso === 1 ? 'Queda un paso.' : `Quedan ${n - nPaso} pasos.`}`, `Going well. ${n - nPaso} ${n - nPaso === 1 ? 'step' : 'steps'} left.`) : T('Manos a la obra. Te acompaño paso a paso.', 'Let\'s get to work. I\'ll be with you at every step.'))}<div class="receta-cab"><span class="arte">${svgPlato(id)}</span><div>${cabeza(nombre(p), `${pais(p.cocina)} · ${dura(p.minutos)}`)}${gorros(p.dificultad)}${OPI.platos[id] ? `<button type="button" class="nota-gente" data-acc="bajar" data-v="opina">${estrellas(OPI.platos[id])}<span>${nota1(OPI.platos[id].estrellas)} · ${votos(OPI.platos[id])}</span></button>` : ''}${qs.length ? `<button type="button" class="enlace" data-acc="bajar" data-v="dudas">${qs.length === 1 ? T('1 duda de la gente', '1 question from people') : T(`${qs.length} dudas de la gente`, `${qs.length} questions from people`)}</button>` : ''}</div></div>
      ${notaDe(p) ? `<p class="nota">${notaDe(p)}</p>` : ''}
      <section class="agenda"><p>${I.reloj}<span>${listo ? T(`Arrancaste a las <b>${hora(est.arranque.t)}</b>. A la mesa, <b>${hora(llegada(id))}</b>.`, `You started at <b>${hora(est.arranque.t)}</b>. On the table at <b>${hora(llegada(id))}</b>.`) : T(`Si arrancas ahora, a la mesa a las <b>${hora(llegada(id))}</b>.`, `Start now and it is on the table at <b>${hora(llegada(id))}</b>.`)}${ritmo() !== 1 ? ` <small>${T(`Contamos ${dura(previsto(p))}, según lo que vienes tardando.`, `We allow ${dura(previsto(p))}, based on your own pace.`)}</small>` : ''}</span></p>${listo ? '' : `<button type="button" class="boton" data-acc="arrancar" data-v="${id}">${T('Arrancar', 'Start')}</button>`}</section>
      <div class="ajustes"><section><h2>${T('¿Para cuántos?', 'How many servings?')}</h2>${cuantos()}</section>${fs.length > 1 ? `<section><h2>${T('¿Cómo lo haces?', 'How will you cook it?')}</h2><div class="formas">${fs.map((f) => `<button type="button" data-acc="forma" data-v="${f}" data-id="${id}" aria-pressed="${f === forma(id)}">${APARATO[f]}${FORMA(f)}</button>`).join('')}</div></section>` : ''}</div>
      <div class="receta"><div class="pasos"><div class="puntos" role="group" aria-label="${T('Pasos', 'Steps')}">${R.map((s, i) => `<button type="button" data-acc="paso" data-v="${i}" style="flex-grow:${Math.max(6, dur[i])}" aria-current="${!juntos && i === nPaso}" class="${i < nPaso ? 'hecho' : ''}" aria-label="${T('Paso', 'Step')} ${i + 1}: ${s.titulo}"></button>`).join('')}<button type="button" data-acc="paso" data-v="${n}" aria-current="${!juntos && nPaso === n}" class="ultimo" aria-label="${T('Terminar', 'Finish')}">${I.sello}</button></div>
        ${juntos ? R.map((s, i) => pasoHtml(id, s, i, n)).join('') + fin : (nPaso < n ? pasoHtml(id, R[nPaso], nPaso, n) : fin)}
        <div class="mover">${juntos ? '' : `<button type="button" class="boton claro" data-acc="paso" data-v="${nPaso - 1}"${nPaso ? '' : ' disabled'}>${T('Anterior', 'Back')}</button>${nPaso < n ? `<button type="button" class="boton" data-acc="paso" data-v="${nPaso + 1}">${nPaso === n - 1 ? T('Terminé', 'Done') : T('Siguiente', 'Next')}</button>` : ''}`}<button type="button" class="enlace" data-acc="juntos">${juntos ? T('Ver paso a paso', 'One step at a time') : T('Ver todos los pasos juntos', 'Show all steps')}</button></div>
        ${qs.length ? `<section class="dudas" id="dudas"><h2>${I.voz}${T('Lo que más pregunta la gente', 'What people ask the most')}</h2>${qs.map((q) => `<details><summary><span>${q.p[+ingles()]}</span><small>${lecturas(q)}</small></summary><p>${q.r[+ingles()]}</p><a href="${foro(q)}" target="_blank" rel="noopener">${T('Leer la conversación (en inglés)', 'Read the conversation')}</a></details>`).join('')}</section>` : ''}${opina(id)}</div>
      <aside class="ingredientes"><h2>${T('Todo lo que lleva, para', 'Everything you need, for')} ${est.personas}</h2><ul>${m.todo.map((x) => `<li class="${x.hay || !propios() ? '' : 'no'}">${svgIng(x.k)}<span>${corto(x.k)}</span><b>${conPeso(medida(x.k, x.q))}</b></li>`).join('')}</ul>${propios() && m.falta.length ? `<a href="#/compra/${id}">${T(`Te ${m.falta.length === 1 ? 'falta una cosa' : `faltan ${m.falta.length} cosas`}. Ver la compra`, `${m.falta.length} missing. See the shopping list`)}</a>` : ''}</aside></div>`;
  };

  V.recetario = () => `${cabeza(T('Recetario', 'Recipes'), T(`${platos.length} platos, ordenados por cocina. Toca una para ir directo.`, `${platos.length} dishes, sorted by cuisine. Tap one to jump to it.`))}
    <nav class="indice" aria-label="${T('Cocinas', 'Cuisines')}">${COCINAS.map((c, i) => `<button type="button" data-acc="bajar" data-v="c${i}">${svgPlato(platos.find((p) => p.cocina === c).id)}<strong>${pais(c)}</strong><span>${platos.filter((p) => p.cocina === c).length} ${T('platos', 'dishes')}</span></button>`).join('')}</nav>
    ${COCINAS.map((c, i) => `<section class="grupo" id="c${i}"><h2>${pais(c)}</h2><div class="cartas">${platos.filter((p) => p.cocina === c).map((p) => tarjeta(mirar(p), 'cocinar', (m) => (est.hechos[p.id] ? `<b class="ok">${T('Ya lo cocinaste', 'Already cooked')}</b>` : propios() ? leFalta(m) : T('Ver la receta', 'See the recipe')))).join('')}</div></section>`).join('')}`;

  // ---------- el análisis de los comentarios ----------
  let quien = '', busco = '';
  const MIRAR = { positivo: [3, 0], negativo: [3, 2], duda: [4, 'duda'], memoria: [5, 'memoria'], compartir: [5, 'compartir'], vinculo: [5, 'vinculo'] };
  const cumple = (x, k) => { const [i, v] = MIRAR[k]; return i === 3 ? x[3] === v || (v === 2 && x[3] === 1) : x[i].includes((i === 4 ? MUE.temas : MUE.funciones).indexOf(v)); };
  function sacarUno() {
    const xs = Object.keys(MUE.sitios).filter((s) => !quien || s === quien).flatMap((s) => MUE.sitios[s].c.filter((x) => (busco ? cumple(x, busco) : x[6] > 6)).map((x) => [s, x[0]]));
    if (!xs.length) return;
    const [s] = alAzar(xs), ids = xs.filter((x) => x[0] === s);
    buscarUno(OPI.sitios[s], [1, 2, 3].map(() => `/${alAzar(ids)[1]}?_fields=content,date,link`));
  }
  function analisis() {
    const C = MUE.cifras, S = MUE.sitios, ks = Object.keys(S), N = ks.reduce((t, k) => t + S[k].universo, 0), n = ks.reduce((t, k) => t + S[k].c.length, 0), q = S[quien] ? quien : '';
    const v = (g, k) => C[g][k][q], uN = q ? S[q].universo : N, un = q ? S[q].c.length : n, margen = Math.max(...MUE.tonos.map((t) => v('tono', t)[1]));
    const barras = (g, xs, c = '') => { const mx = Math.max(...xs.map((k) => v(g, k)[0] + v(g, k)[1])); return `<div class="barras error ${c}">${xs.map((k) => { const [p, e] = v(g, k); return `<div class="b-${k}"><span>${nombreCodigo(k)}</span><b>${p}% <small>± ${e}</small></b><i style="--n:${p / mx * 100}%;--a:${Math.max(0, p - e) / mx * 100}%;--z:${(p + e) / mx * 100}%"></i></div>`; }).join('')}</div>`; };
    const orden2 = (g, xs) => [...xs].sort((a, b) => v(g, b)[0] - v(g, a)[0]);
    const bien = v('tono', 'positivo')[0], mal = v('tono', 'negativo')[0] + v('tono', 'mixto')[0], K = COD.control;
    const deDiez = (x) => Math.round(x / 10), F = orden2('funciones', MUE.funciones), Q = orden2('temas', MUE.temas);

    // Lazarsfeld: la relación, y si se sostiene al mirar cada grupo por separado
    const X = C.cruce.compartir, partes = [...ks.map((k) => [k, OPI.sitios[k].nombre]), ['cortos', T('Comentarios cortos', 'Short comments')], ['largos', T('Comentarios largos', 'Long comments')]].filter(([k]) => X[k][1] >= 10);
    const firme = partes.filter(([k]) => X[k][0] > X[k][2]).length, todos = firme === partes.length;
    const pesa = ([k, t]) => { const [a, na, b] = X[k]; return `<div${Math.abs(a - b) < 9 ? ` class="juntas ${a > b ? 'si-der' : 'no-der'}"` : ''}><span>${t}${na < 30 ? ` <small>${T('pocos casos', 'few cases')}</small>` : ''}</span><i style="--x:${Math.min(a, b)}%;--y:${Math.max(a, b)}%"><u class="no" style="left:${b}%"><b>${b}</b></u><u class="si" style="left:${a}%"><b>${a}</b></u></i></div>`; };

    return `<div class="embudo"><p><strong>${miles(uN)}</strong>${T('comentarios publicados', 'comments published')}<small>${T('El universo', 'The universe')}</small></p><p><strong>${miles(un)}</strong>${T('leídos, sacados al azar', 'read, drawn at random')}<small>${T('La muestra', 'The sample')}</small></p><p><strong>± ${margen}</strong>${T('puntos de margen', 'points of margin')}<small>${T('Con 95% de confianza', 'At 95% confidence')}</small></p></div>
    <div class="solapas" role="group" aria-label="${T('De quién', 'Whose')}">${[['', T('Todos', 'All')], ...ks.map((k) => [k, OPI.sitios[k].nombre])].map(([k, t]) => `<button type="button" data-acc="quien" data-v="${k}" aria-pressed="${k === q}">${t}</button>`).join('')}</div>
    <section class="lamina lector"><div class="dice"><h2>${T('Lee uno con nosotros', 'Read one with us')}</h2><p>${T('Es un comentario de la muestra, tal como lo escribieron. En color, las palabras que usó el programa para clasificarlo.', 'A comment from the sample, just as it was written. In colour, the words the program used to sort it.')}</p>
      <div class="solapas chicas" role="group" aria-label="${T('Qué buscar', 'What to look for')}">${['', ...Object.keys(MIRAR)].map((k) => `<button type="button" data-acc="busco" data-v="${k}" aria-pressed="${k === busco}">${k ? T({ positivo: 'Elogios', negativo: 'Quejas', duda: 'Preguntas', memoria: 'Recuerdos', compartir: 'Cocinan para otros', vinculo: 'Cariño' }[k], { positivo: 'Praise', negativo: 'Complaints', duda: 'Questions', memoria: 'Memories', compartir: 'Cooking for others', vinculo: 'Affection' }[k]) : T('Cualquiera', 'Any')}</button>`).join('')}</div>
      <div class="accion"><button type="button" class="boton" data-acc="otro">${T('Otro comentario', 'Another comment')}</button></div></div><div class="muestra"><div id="papelito" class="papelito" aria-live="polite">${papelito()}</div></div></section>
    ${lamina(T(`${deDiez(bien)} de cada 10 elogian. Casi nadie se queja`, `${deDiez(bien)} in 10 praise it. Hardly anyone complains`), `${T('Quien se toma el trabajo de volver a comentar suele ser a quien le salió bien. Por eso esto no dice cuántos platos salieron mal en casa.', 'People who come back to comment are usually those whose dish turned out well. So this does not tell how many dishes went wrong at home.')} ${T(`Además, el programa reconoce mejor los elogios que las quejas: en la prueba encontró ${K.quejas[0]} de ${K.quejas[1]}. Las quejas reales son más que ${mal} de cada 100.`, `Also, the program spots praise better than complaints: in the test it found ${K.quejas[0]} of ${K.quejas[1]}. Real complaints are more than ${mal} in 100.`)}`, barras('tono', ['positivo', 'neutro', 'mixto', 'negativo']))}
    ${lamina(T('Hablan de la receta, y también de su vida', 'They talk about the recipe, and about their lives'), `${T('A la vista, un comentario evalúa o pregunta.', 'On the surface, a comment rates or asks.')} ${T('Pero también cuenta otra cosa:', 'But it also tells something else:')} ${lista(F.map((k) => `${v('funciones', k)[0]} ${T({ compartir: 'nombran a la familia o a invitados', vinculo: 'le hablan a quien cocina como a alguien cercano', memoria: 'traen un recuerdo' }[k], { compartir: 'mention family or guests', vinculo: 'talk to the cook like a friend', memoria: 'bring back a memory' }[k])}`))} ${T('de cada 100. El sociólogo Robert Merton llamó a lo primero función manifiesta y a lo segundo, latente.', 'in every 100. Sociologist Robert Merton called the first a manifest function and the second a latent one.')}`, `<h3>${T('Lo que dicen', 'What they say')}</h3>${barras('temas', Q)}<h3>${T('Lo que hay detrás', 'What lies behind')}</h3>${barras('funciones', F, 'latente')}`)}
    ${X[''][0] > X[''][2] ? lamina(T('Quien cocina para otros elogia más', 'People who cook for others praise more'), `${T(`Elogian ${X[''][0]} de cada 100 comentarios que nombran a la familia o a invitados, contra ${X[''][2]} del resto.`, `${X[''][0]} in 100 comments that mention family or guests are praise, against ${X[''][2]} of the rest.`)} ${todos ? T('Podía ser un engaño del sitio o del largo del comentario. Miramos cada grupo por separado, como enseñó Paul Lazarsfeld, y la diferencia sigue en todos.', 'It could have been an effect of the site or of comment length. We looked at each group separately, as Paul Lazarsfeld taught, and the gap holds in all of them.') : T(`Miramos cada grupo por separado, como enseñó Paul Lazarsfeld: la diferencia sigue en ${firme} de ${partes.length}.`, `We looked at each group separately, as Paul Lazarsfeld taught: the gap holds in ${firme} of ${partes.length}.`)} ${T('No prueba que una cosa cause la otra: «a mi familia le encantó» ya es las dos.', 'It does not prove that one causes the other: “my family loved it” is already both.')}`, `<h3>${T('Elogios cada 100 comentarios', 'Praise per 100 comments')}</h3><p class="clave pesas-clave"><span class="si"><i></i>${T('Cocina para otros', 'Cooks for others')}</span><span class="no"><i></i>${T('No los nombra', 'Does not mention them')}</span></p><div class="pesas">${[['', T('Todos juntos', 'All together')], ...partes].map(pesa).join('')}</div>`) : ''}
    ${corea()}
    <section class="ficha"><h2>${T('Cómo se hizo', 'How it was done')}</h2>
      <p>${T(`El universo son los comentarios publicados en ${lista(ks.map((k) => OPI.sitios[k].nombre))}, sin las respuestas. En cada sitio sorteamos 80 puntos y tomamos cinco comentarios seguidos desde cada uno. El margen ya tiene en cuenta que los vecinos se parecen. En «Todos», cada sitio pesa según cuántos comentarios tiene.`, `The universe is the comments published on ${lista(ks.map((k) => OPI.sitios[k].nombre))}, without replies. On each site we drew 80 random points and took five comments in a row from each. The margin already accounts for neighbours being alike. Under “All”, each site weighs according to how many comments it has.`)}</p>
      <p>${T('Dos veces por semana entran los comentarios nuevos, en la misma proporción, y todo se vuelve a calcular. Si alguien borra el suyo, sale. Guardamos números y códigos, nunca textos ni nombres: lo que lees arriba lo trae tu navegador desde el sitio original.', 'Twice a week new comments come in, in the same proportion, and everything is recalculated. If someone deletes theirs, it leaves. We store numbers and codes, never texts or names: what you read above is loaded by your browser from the original site.')}</p>
      <p>${T(`Para saber cuánto acierta el programa, comparamos con otra lectura de ${K.n} comentarios, hecha con ayuda de IA y sin ver el resultado. Coincidieron en ${K.tono[0]} de cada 100 al decir el tono (kappa ${nota2(K.tono[1])}) y en ${K.duda[0]} al reconocer preguntas (kappa ${nota2(K.duda[1])}). Falta que lo relea una segunda persona.`, `To know how often the program is right, we compared it with a separate reading of ${K.n} comments, done with AI help and without seeing the result. They agreed on ${K.tono[0]} in 100 for tone (kappa ${nota2(K.tono[1])}) and ${K.duda[0]} for questions (kappa ${nota2(K.duda[1])}). A second person still has to read them.`)}</p>
      <p class="suave">${T('Representa a quienes comentan en esos sitios, no a toda la gente que cocina ni al público argentino.', 'It represents people who comment on those sites, not everyone who cooks nor the Argentine public.')}</p></section>`;
  }
  const nota2 = (x) => x.toLocaleString(T('es-AR', 'en-US'), { minimumFractionDigits: 2 });
  // El gusto de quien comenta no es el argentino: se compara con lo que entra por la aduana.
  function corea(accion = '') {
    const B = MUE.sitios.bapsang?.anios, cerrado = MUE.actualizado.slice(0, 4) - 1, as = Object.keys(COM.corea).filter((a) => B?.[a] && a <= cerrado);
    if (as.length < 5) return '';
    const t = as.map((a) => COM.corea[a].fideos), m = as.map((a) => COM.mundo[a].fideos), b = as.map((a) => B[a]), i = (v) => v.map((x) => x / v[0] * 100), veces = t.at(-1) / t[0], cae = b.at(-1) / b[0] - 1, parte = (j) => Math.round(t[j] / m[j] * 100);
    const corta = (x) => x.toLocaleString(T('es-AR', 'en-US'), { maximumFractionDigits: 1 }), n0 = (x) => miles(Math.round(x)), sube = veces >= 1.5 ? T(`Argentina importa ${corta(veces)} veces los fideos coreanos de ${as[0]}`, `Argentina imports ${corta(veces)} times the Korean noodles it did in ${as[0]}`) : T('Los fideos coreanos que importa Argentina', 'Korean noodles imported by Argentina');
    return lamina(sube, `${T(`Pasó de ${n0(t[0])} a ${n0(t.at(-1))} toneladas por año.`, `From ${n0(t[0])} to ${n0(t.at(-1))} tonnes a year.`)} ${cae < -.1 ? T(`En ese tiempo, el blog coreano que leemos, escrito en inglés, recibió ${pct(cae)} menos comentarios. Su público no es el argentino: por eso no lo usamos para hablar del gusto de aquí.`, `Over the same years, the Korean blog we read, written in English, got ${pct(cae)} fewer comments. Its audience is not Argentine, so we do not use it to talk about taste here.`) : T('El blog coreano que leemos está escrito en inglés: su público no es el argentino.', 'The Korean blog we read is in English: its audience is not Argentine.')} ${parte(0) > parte(t.length - 1) ? T(`Ojo: los fideos de otros países crecieron más. De Corea venía el ${parte(0)}% y ahora, el ${parte(t.length - 1)}%.`, `Note: noodles from other countries grew more. Korea supplied ${parte(0)}% and now ${parte(t.length - 1)}%.`) : ''}`,
      `<h3>${T(`${as[0]} = 100`, `${as[0]} = 100`)}</h3>${curva([{ n: T('Fideos coreanos importados', 'Korean noodles imported'), v: i(t), c: 'uno' }, { n: T('Comentarios en Korean Bapsang', 'Comments on Korean Bapsang'), v: i(b), c: 'gris' }], as, n0, T('Fideos coreanos que importa Argentina y comentarios en el blog coreano, por año', 'Korean noodles imported by Argentina and comments on the Korean blog, by year'))}<p class="suave">${T('Fuente:', 'Source:')} <a href="${COM.url}">UN Comtrade</a>, ${T('con datos de la aduana argentina. Es el rubro donde entran los fideos instantáneos, junto con otras pastas.', 'with Argentine customs data. It is the category that includes instant noodles, along with other pasta.')}</p>`, accion);
  }

  V.comentarios = () => {
    const todas = [...PRE.lista].sort((a, b) => b.vistas - a.vistas), qs = tema ? todas.filter((q) => q.tema === tema) : todas;
    const mios = Object.entries(est.hechos).filter(([id, h]) => h.nota && PLATO[id]), total = todas.reduce((t, q) => t + q.vistas, 0);
    const parte = location.hash.split('/')[2] || 'platos', va = (k, t) => `<a href="#/comentarios${k === 'platos' ? '' : `/${k}`}"${k === parte ? ' aria-current="page"' : ''}>${t}</a>`;
    const arriba = `${cabeza(T('Lo que dice la gente', 'What people say'))}<nav class="partes" aria-label="${T('Partes', 'Parts')}">${va('platos', T('Por plato', 'By dish'))}${va('analisis', T('El análisis', 'Analysis'))}${va('preguntas', T('Preguntas', 'Questions'))}</nav>`;
    if (parte === 'analisis') return arriba + analisis();
    if (parte !== 'preguntas') return `${arriba}<p class="entrada">${T('Buscamos cada plato en la página de alguien que sabe de esa cocina. Toca uno para ver qué cuentan los que ya lo hicieron.', 'We looked up each dish on the site of someone who knows that cuisine. Tap one to see what people who cooked it say.')}</p>
${Object.entries(OPI.sitios).map(([k, s]) => { const ps = platos.filter((p) => OPI.platos[p.id]?.sitio === k); return ps.length ? `<h3 class="referente">${s.nombre} <small>${lista([...new Set(ps.map((p) => pais(p.cocina)))])}</small></h3><div class="notas-gente">${ps.map((p) => { const o = OPI.platos[p.id]; return `<a href="#/cocinar/${p.id}">${svgPlato(p.id)}<strong>${nombre(p)}</strong><span>${estrellas(o)} <b>${nota1(o.estrellas)}</b></span><small>${votos(o)}</small></a>`; }).join('')}</div>` : ''; }).join('')}
    <section class="ficha"><h2>${T('De dónde sale', 'Where this comes from')}</h2><p>${T(`Las notas y los comentarios, de ${lista(Object.values(OPI.sitios).map((s) => s.nombre))}. Guardamos cuentas, no textos ni nombres. En esas páginas casi todas las notas son altas y cada una tiene su público: no sirven para decir qué cocina es mejor.`, `Ratings and comments come from ${lista(Object.values(OPI.sitios).map((s) => s.nombre))}. We keep counts, not texts or names. Almost every rating on those sites is high and each has its own audience, so they cannot tell which cuisine is better.`)}</p></section>`;
    return `${arriba}<p class="entrada">${T(`${todas.length} dudas reales sobre estos platos, leídas ${miles(total)} veces en un foro de cocina. Abajo de cada una, un resumen de la respuesta más votada.`, `${todas.length} real questions about these dishes, viewed ${miles(total)} times on a cooking forum. Below each one, a summary of the top-voted answer.`)}</p>
    <div class="solapas" role="group" aria-label="${T('Tema', 'Topic')}">${[['', T('Todas', 'All')], ...Object.entries(PRE.temas).map(([k, t]) => [k, t[+ingles()]])].map(([k, t]) => `<button type="button" data-acc="tema" data-v="${k}" aria-pressed="${k === tema}">${t}</button>`).join('')}</div>
    <div class="charlas">${qs.map((q) => `<article><div class="de-quien">${q.platos.slice(0, 3).map((id) => `<a href="#/cocinar/${id}" title="${nombre(PLATO[id])}">${svgPlato(id)}<span class="oculto">${nombre(PLATO[id])}</span></a>`).join('')}<small>${lecturas(q)}</small></div><h2>${q.p[+ingles()]}</h2><p>${q.r[+ingles()]}</p><p class="ir"><a href="#/cocinar/${q.platos[0]}">${T('Ir a la receta', 'Go to the recipe')}</a><a href="${foro(q)}" target="_blank" rel="noopener">${T('Leer la conversación', 'Read the conversation')}</a></p></article>`).join('')}</div>
    <section class="ficha"><h2>${T('Tus notas', 'Your notes')}</h2>${mios.length ? `<div class="notas">${mios.map(([id, h]) => `<a href="#/cocinar/${id}"><span>${svgPlato(id)}</span><strong>${nombre(PLATO[id])}</strong><q>${esc(h.nota)}</q><small>${NOTAS()[h.punt - 1]} · ${h.f}</small></a>`).join('')}</div>` : `<p>${T('Cuando cocines un plato vas a poder anotar cómo te salió. Queda aquí y en la receta.', 'When you cook a dish you can note how it went. It stays here and in the recipe.')}</p>`}</section>
    <section class="ficha"><h2>${T('De dónde sale', 'Where this comes from')}</h2><p>${T('Las preguntas, de Seasoned Advice, el foro de cocina de Stack Exchange, donde la gente vota las respuestas. Elegimos las preguntas que tocan estos platos y escribimos el resumen con nuestras palabras. El texto original y sus autores están en cada enlace (licencia CC BY-SA).', 'The questions come from Seasoned Advice, the Stack Exchange cooking forum, where people vote on answers. We chose the questions that relate to these dishes and wrote the summaries ourselves. The original text and its authors are behind each link (CC BY-SA licence).')}</p><p class="suave">${T('Es un foro en inglés y de todo el mundo: no es una muestra del público argentino. Las lecturas cuentan visitas, no personas.', 'It is an international forum in English, not a sample of Argentine cooks. Views count visits, not people.')}</p></section>`;
  };

  const NOTAS = () => T(['Para mejorar', 'Rico', 'Buenísimo'], ['Needs work', 'Good', 'Great']);
  const LOGROS = () => [
    [T('Primer plato', 'First dish'), T('Cocina uno cualquiera', 'Cook any dish'), () => Object.keys(est.hechos).length > 0],
    [T('Sin salir de casa', 'Without leaving home'), T('Cocina algo sin comprar nada', 'Cook something without buying anything'), () => Object.values(est.hechos).some((h) => h.sin)],
    [T('Con paciencia', 'Patience'), T('Haz un plato de dos horas o más', 'Make a dish that takes two hours or more'), () => Object.keys(est.hechos).some((id) => PLATO[id]?.minutos >= 120)],
    [T('Vuelta al mundo', 'Around the world'), T(`Un plato de cada una de las ${COCINAS.length} cocinas`, `One dish from each of the ${COCINAS.length} cuisines`), () => COCINAS.every((c) => platos.some((p) => p.cocina === c && est.hechos[p.id]))],
    [T('Recetario completo', 'Full cookbook'), T(`Los ${platos.length} sellos`, `All ${platos.length} stamps`), () => platos.every((p) => est.hechos[p.id])]];
  const nivel = (n) => (n >= 20 ? T('Leyenda de la cocina', 'Kitchen legend') : n >= 10 ? T('Mano maestra', 'Master hand') : n >= 5 ? T('Mano firme', 'Steady hand') : n ? T('Ya prendiste el fuego', 'The stove is on') : T('Cocina por estrenar', 'Brand new kitchen'));
  function balance() {
    const hs = Object.entries(est.hechos).filter(([id, h]) => PLATO[id] && h.plan && (h.real?.min || h.real?.gasto >= 0));
    if (!hs.length) return `<section class="ficha"><h2>${T('Lo planeado y lo real', 'Planned and actual')}</h2><p>${T('Cuando cocines, anota cuánto tardaste y cuánto gastaste. Aquí vas a ver si te acercas al plan, y la próxima hora de llegada se calcula con tu ritmo.', 'When you cook, note how long it took and what you spent. You will see here how close you get to the plan, and the next arrival time will use your own pace.')}</p></section>`;
    const con = hs.filter(([, h]) => h.real.min), dif = Math.round((ritmo() - 1) * 100), g = hs.filter(([, h]) => h.real.gasto >= 0 && !h.plan.sin), gd = g.reduce((t, [, h]) => t + h.real.gasto - h.plan.c, 0);
    const par = (pl, re, f, piso) => { const mx = Math.max(pl, re, 1); return `<div class="par"><i style="--n:${pl / mx * 100}%"></i><span>${piso ? T('desde ', 'from ') : ''}${f(pl)}</span><i class="re${!piso && re > pl * 1.05 ? ' mas' : ''}" style="--n:${re / mx * 100}%"></i><span><b>${f(re)}</b></span></div>`; };
    return `<section class="ficha"><h2>${con.length ? (Math.abs(dif) < 5 ? T('Cocinas en el tiempo que dice la receta', 'You cook in the time the recipe says') : dif > 0 ? T(`Tardas ${dif}% más de lo que dice la receta`, `You take ${dif}% longer than the recipe says`) : T(`Tardas ${-dif}% menos de lo que dice la receta`, `You take ${-dif}% less than the recipe says`)) : T('Lo planeado y lo real', 'Planned and actual')}</h2><p>${con.length && Math.abs(dif) >= 5 ? T('Ya lo sumamos a la próxima receta. ', 'We have added it to your next recipe. ') : ''}${g.length < hs.filter(([, h]) => h.real.gasto >= 0).length ? T('Donde dice «desde», a algún ingrediente le faltaba el precio: ahí el plan es un piso.', 'Where it says “from”, an ingredient had no price, so the plan is a minimum.') : g.length ? (Math.abs(gd) < 100 ? T('Gastaste lo que decía el plan.', 'You spent what was planned.') : gd > 0 ? T(`Gastaste ${plata(gd)} más que el plan.`, `You spent ${plata(gd)} more than planned.`) : T(`Gastaste ${plata(-gd)} menos que el plan.`, `You spent ${plata(-gd)} less than planned.`)) : ''}</p>
      <p class="clave"><span><i></i>${T('Plan', 'Plan')}</span><span class="re"><i></i>${T('Real', 'Actual')}</span></p>
      <div class="balance">${hs.map(([id, h]) => `<div><a href="#/cocinar/${id}">${svgPlato(id)}<strong>${nombre(PLATO[id])}</strong></a>${h.real.min ? par(h.plan.min, h.real.min, dura) : `<p class="suave">${T('Sin tiempo anotado', 'No time noted')}</p>`}${h.real.gasto >= 0 ? par(h.plan.c, h.real.gasto, (x) => (x ? plata(x) : pesos(0)), h.plan.sin) : `<p class="suave">${T('Sin gasto anotado', 'No spending noted')}</p>`}</div>`).join('')}</div></section>`;
  }
  V.pasaporte = () => {
    const n = platos.filter((p) => est.hechos[p.id]).length;
    return `${cabeza(T('Mi pasaporte', 'My passport'), T('Un sello por cada plato que cocinas. Se guarda en este navegador, sin cuenta ni mail.', 'A stamp for every dish you cook. Stored in this browser, no account or email.'))}
    <section class="nivel"><div><h2>${nivel(n)}</h2><p>${T(`${n} de ${platos.length} sellos`, `${n} of ${platos.length} stamps`)}</p></div><div class="avance"><i style="width:${n / platos.length * 100}%"></i></div></section>
    ${balance()}
    <section class="grupo"><h2>${T('Logros', 'Achievements')}</h2><ul class="logros">${LOGROS().map(([t, s, f]) => `<li class="${f() ? 'si' : ''}">${I.sello}<strong>${t}</strong><span>${f() ? T('Conseguido', 'Unlocked') : s}</span></li>`).join('')}</ul></section>
    ${COCINAS.map((c) => { const ps = platos.filter((p) => p.cocina === c); return `<section class="grupo"><h2>${pais(c)} <small>${ps.filter((p) => est.hechos[p.id]).length} ${T('de', 'of')} ${ps.length}</small></h2><div class="sellos">${ps.map((p) => `<a href="#/cocinar/${p.id}" class="${est.hechos[p.id] ? 'si' : ''}">${svgPlato(p.id)}<strong>${nombre(p)}</strong><span>${est.hechos[p.id] ? est.hechos[p.id].f : T('Sin sello', 'No stamp yet')}</span></a>`).join('')}</div></section>`; }).join('')}`;
  };

  // ---------- los datos, contados ----------
  const CARRITO = { carne_picada: 1000, _pollo: 1000, papa: 2000, harina: 1000, arroz: 1000, huevo: 12, leche: 1000, aceite: 1000, azucar: 1000 };
  const deCarrito = (k) => (k === '_pollo' ? T('pollo', 'chicken') : baja(k));
  // "1 producto subió", "9 productos subieron".
  const tantos = (n, uno, varios) => `${n || T('ningún', 'no')} ${n === 1 || (!n && !ingles()) ? uno : varios}`;
  // La zona adentro de una frase: "en el Noreste", "en Cuyo".
  const enZona = (r) => T({ GBA: 'el Gran Buenos Aires', PAMPEANA: 'la región pampeana', NEA: 'el Noreste', NOA: 'el Noroeste', PATAGONIA: 'la Patagonia' }[r], { PAMPEANA: 'the Pampas region', NEA: 'the Northeast', NOA: 'the Northwest' }[r]) || zonaN(r);
  V.datos = () => {
    const M = HIS.meses, hoy = mesLargo(M.at(-1)), antes = mesLargo(M.at(-13)), REGS = Object.keys(HIS.ipc);
    const reg = HIS.ipc[est.region] ? est.region : 'GBA', inf = HIS.ipc.GBA.at(-1) / HIS.ipc.GBA.at(-13) - 1;
    const num = (x) => x.toLocaleString(T('es-AR', 'en-US'), { maximumFractionDigits: 1 });
    const sugeridos = (t, ps) => (ps.length ? `<h3>${t}</h3><div class="sugeridos">${ps.slice(0, 3).map((p) => `<a href="#/cocinar/${p.id}">${svgPlato(p.id)}<span>${nombre(p)}</span></a>`).join('')}</div>` : '');

    // 1. qué subió: Gran Buenos Aires, la única zona con todos los productos
    const cs = Object.keys(HIS.series).filter((k) => ING[k] && HIS.series[k].GBA?.at(-13)).map((k) => { const v = HIS.series[k].GBA; return { k, x: v.at(-1) / v.at(-13) - 1 }; }).sort((a, b) => b.x - a.x);
    const top = cs[0], fin = cs.at(-1), lo = Math.min(0, fin.x, inf), an = Math.max(top.x, inf, 0) - lo || 1, pos = (x) => ((x - lo) / an * 100).toFixed(1);
    const baratos = cs.filter((c) => c.x < inf - .03).map((c) => c.k), caros = cs.filter((c) => c.x > inf + .03).map((c) => c.k);
    const conviene = platos.map((p) => { const ks = Object.keys(p.ingredientes); return { p, n: ks.filter((k) => baratos.includes(k)).length - ks.filter((k) => caros.includes(k)).length }; }).filter((x) => x.n > 0).sort((a, b) => b.n - a.n).map((x) => x.p);
    const signo = (x) => (x > 0 ? '+' : x < 0 ? '−' : '') + pct(x);
    const l1 = lamina(T(`Lo que ${top.x < 0 ? 'menos bajó' : 'más subió'} en un año: ${baja(top.k)}, ${signo(top.x)}. Lo que ${fin.x < 0 ? 'más bajó' : 'menos subió'}: ${baja(fin.k)}, ${signo(fin.x)}.`, `${top.x < 0 ? 'Smallest drop' : 'Biggest rise'} in a year: ${baja(top.k)}, ${signo(top.x)}. ${fin.x < 0 ? 'Biggest drop' : 'Smallest rise'}: ${baja(fin.k)}, ${signo(fin.x)}.`),
      T(`Entre ${antes} y ${hoy}, los precios en general ${inf < 0 ? 'bajaron' : 'subieron'} <b>${pct(inf)}</b>: eso es la inflación de un año. Contra esa vara, ${tantos(caros.length, 'producto de esta lista se encareció', 'productos de esta lista se encarecieron')} y ${tantos(baratos.length, 'producto hoy rinde más', 'hoy rinden más')}.`, `Between ${antes} and ${hoy}, prices overall ${inf < 0 ? 'fell' : 'rose'} <b>${pct(inf)}</b>: that is one year of inflation. Against that mark, ${tantos(caros.length, 'product on this list got dearer', 'products on this list got dearer')} and ${tantos(baratos.length, 'product is', 'products are')} better value today.`),
      `<div class="cambios${inf - lo > an * .55 ? ' al-reves' : ''}" style="--infn:${pos(inf) / 100}"><p class="marca-inf"><span><b>${T('Inflación de un año', 'One year of inflation')}: ${inf < 0 ? '−' : ''}${pct(inf)}</b><small>${mesDe(M.at(-13))} ${T('a', 'to')} ${mesDe(M.at(-1))}</small></span></p>${cs.map((c) => `<div class="${baratos.includes(c.k) ? 'baja' : caros.includes(c.k) ? 'sube' : ''}"><span>${corto(c.k)}</span><i style="left:${pos(Math.min(0, c.x))}%;width:${(Math.abs(c.x) / an * 100).toFixed(1)}%"></i><b>${signo(c.x)}</b></div>`).join('')}</div><p class="suave">${T('Gran Buenos Aires. En rojo, lo que subió más que la inflación; en verde, lo que subió menos o bajó; en gris, lo que quedó cerca.', 'Greater Buenos Aires. In red, what rose more than inflation; in green, what rose less or fell; in grey, what stayed close to it.')}</p>`,
      sugeridos(T('Los platos que más usan lo que rinde', 'Dishes that use the best-value products'), conviene));

    // 2. el mismo carrito por zona, con los productos que tienen precio en todas
    const carrito = Object.keys(CARRITO).filter((k) => REGS.every((r) => HIS.series[k]?.[r]?.at(-1)));
    const zs = REGS.map((r) => [r, carrito.reduce((t, k) => t + HIS.series[k][r].at(-1) * CARRITO[k], 0)]).sort((a, b) => a[1] - b[1]), zMas = zs.at(-1), zMenos = zs[0];
    const l2 = lamina(T(`El mismo carrito cuesta ${pct(zMas[1] / zMenos[1] - 1)} más en ${enZona(zMas[0])} que en ${enZona(zMenos[0])}`, `The same basket costs ${pct(zMas[1] / zMenos[1] - 1)} more in ${enZona(zMas[0])} than in ${enZona(zMenos[0])}`),
      T(`Precios de ${hoy} para ${carrito.length} productos básicos: ${lista(carrito.map(deCarrito))}. Por eso la app te pregunta dónde compras.`, `Prices for ${hoy}, ${carrito.length} basic products: ${lista(carrito.map(deCarrito))}. That is why the app asks where you shop.`),
      filas(zs.map(([r, x]) => [zonaN(r) + (r === est.region ? ` <em>${T('tu zona', 'your area')}</em>` : ''), x, plata(x), r === est.region ? 'mia' : ''])),
      `<a class="boton claro" href="#/mesa" data-acc="iraZona">${I.pin}${T('Cambiar mi zona', 'Change my area')}</a>`);

    // 3. carne y pollo: el consumo es anual, el precio es mensual
    const A = CON.anios, a0 = A[0], a1 = A.at(-1), v = CON.vacuna, po = CON.pollo, ce = CON.cerdo, dif = +(v.at(-1) - po.at(-1)).toFixed(1), dif0 = +(v[0] - po[0]).toFixed(1);
    const kg = HIS.series.carne_picada[reg].map((x, i) => x / HIS.series._pollo[reg][i]), kn = num(kg.at(-1)), k0 = num(kg[0]);
    const gana = (d) => (d < 0 ? T('el pollo le sacaba a la carne vacuna', 'chicken was ahead of beef by') : T('la carne vacuna le sacaba al pollo', 'beef was ahead of chicken by'));
    const conPollo = platos.filter((p) => Object.keys(p.ingredientes).some((k) => /pollo/.test(k)));
    const l3 = lamina(dif > 0 ? (dif < dif0 ? T(`El pollo está a ${num(dif)} kilos de alcanzar a la carne vacuna`, `Chicken is ${num(dif)} kilos away from catching up with beef`) : T(`La carne vacuna le saca ${num(dif)} kilos al pollo`, `Beef is ${num(dif)} kilos ahead of chicken`)) : dif < 0 ? T('El pollo ya se come más que la carne vacuna', 'People now eat more chicken than beef') : T('Se come tanto pollo como carne vacuna', 'People eat as much chicken as beef'),
      `${T(`En ${a0} ${gana(dif0)} ${num(Math.abs(dif0))} kilos por persona al año. En ${a1}, ${dif * dif0 > 0 ? '' : `${gana(dif)} `}${num(Math.abs(dif))}.`, `In ${a0} ${gana(dif0)} ${num(Math.abs(dif0))} kilos per person per year. In ${a1}, ${dif * dif0 > 0 ? '' : `${gana(dif)} `}${num(Math.abs(dif))}.`)} ${kn === k0 ? T(`Un kilo de carne picada compra ${kn} kilos de pollo, igual que en ${mesLargo(M[0])}.`, `A kilo of ground beef buys ${kn} kilos of chicken, the same as in ${mesLargo(M[0])}.`) : T(`Con lo que sale un kilo de carne picada hoy se compran ${kn} kilos de pollo; en ${mesLargo(M[0])} eran ${k0}.`, `The price of a kilo of ground beef now buys ${kn} kilos of chicken; in ${mesLargo(M[0])} it was ${k0}.`)}${kg.at(-1) > kg[0] && dif < dif0 ? ` ${T('El precio puede ser una de las razones, no la única.', 'Price may be one of the reasons, not the only one.')}` : ''}`,
      `<h3>${T(`Kilos por persona en ${a1}`, `Kilos per person in ${a1}`)}</h3>${filas([[T('Carne vacuna', 'Beef'), v, 0], [T('Pollo', 'Chicken'), po, 1], [T('Cerdo', 'Pork'), ce, 0]].sort((x, y) => y[1].at(-1) - x[1].at(-1)).map(([t, x, mia]) => [`${t} <small>${T(`${num(x[0])} en ${a0}`, `${num(x[0])} in ${a0}`)}</small>`, x.at(-1), num(x.at(-1)), mia ? 'mia' : '']))}<p class="suave"><a href="${CON.url}" target="_blank" rel="noopener">${T(CON.fuente, 'Argentine Secretariat of Agriculture')}</a>. ${T('Sale una vez por año.', 'Published once a year.')}</p>
      <h3>${T('Kilos de pollo que se compran con uno de picada', 'Kilos of chicken one kilo of ground beef buys')} <small>${zonaN(reg)}</small></h3>${curva([{ n: T('Kilos de pollo', 'Kilos of chicken'), v: kg, c: 'uno' }], M, num, T('Kilos de pollo por el precio de un kilo de carne picada, mes a mes', 'Kilos of chicken for the price of a kilo of ground beef, by month'))}`,
      sugeridos(T('Con pollo', 'With chicken'), conPollo));

    // 4. lo que pregunta la gente
    const qs = [...PRE.lista].sort((a, b) => b.vistas - a.vistas).slice(0, 5);
    const l4 = lamina(T(`La duda más leída: «${qs[0].p[0]}»`, `The most read question: “${qs[0].p[1]}”`),
      T('Las preguntas las elegimos por los platos de la app, así que no miden qué le preocupa más a la gente. Sirven para poner cada respuesta en la receta donde hace falta.', 'We chose the questions to match the dishes in the app, so they do not measure what worries people most. They let us put each answer in the recipe where it is needed.'),
      `<h3>${T('Las más leídas', 'The most read')}</h3>${filas(qs.map((q) => [q.p[+ingles()], q.vistas, miles(q.vistas)]))}`, `<a class="boton claro" href="#/comentarios/preguntas">${T('Ver las respuestas', 'See the answers')}</a>`);

    // lo que escribe la gente: las estrellas no separan un plato de otro, las preguntas sí
    const ops = platos.filter((p) => OPI.platos[p.id]?.leidos >= 40).map((p) => ({ p, o: OPI.platos[p.id], d: deCien(OPI.platos[p.id], 'duda') })).sort((a, b) => b.d - a.d);
    const de = (x) => (ingles() ? nombre(x.p) : nombre(x.p).toLowerCase()), mas = ops[0], menos = ops.at(-1);
    const es = ops.map((x) => x.o.estrellas), leidos = Object.values(OPI.platos).reduce((t, o) => t + o.leidos, 0);
    const lo1 = ops.length < 3 ? '' : lamina(T(`La gente pregunta más por ${de(mas)} que por ${de(menos)}`, `People ask more about ${de(mas)} than about ${de(menos)}`),
      T(`Con las estrellas no alcanza: estos platos van de ${nota1(Math.min(...es))} a ${nota1(Math.max(...es))}. Lo que la gente escribe dice más. En ${de(mas)}, ${mas.d} de cada 100 comentarios traen una pregunta; en ${de(menos)}, ${menos.d}. Donde más preguntan, conviene explicar mejor la receta.`, `Stars are not enough: these dishes range from ${nota1(Math.min(...es))} to ${nota1(Math.max(...es))}. What people write says more. For ${de(mas)}, ${mas.d} in 100 comments contain a question; for ${de(menos)}, ${menos.d}. The more they ask, the clearer the recipe needs to be.`),
      `<h3>${T('Comentarios que preguntan algo, cada 100', 'Comments that ask something, per 100')}</h3>${filas(ops.map(({ p, d }) => [nombre(p), d, d]))}<p class="suave">${T('Entre dos platos vecinos de la lista, la diferencia puede ser casualidad.', 'Between two neighbouring dishes on the list, the gap may be chance.')} ${T(`${miles(leidos)} comentarios de ${lista(Object.values(OPI.sitios).map((s) => s.nombre))}, clasificados por un programa.`, `${miles(leidos)} comments from ${lista(Object.values(OPI.sitios).map((s) => s.nombre))}, sorted by a program.`)} <a href="#/comentarios/analisis">${T('Cómo los leemos', 'How we read them')}</a></p>`, `<a class="boton claro" href="#/comentarios">${T('Ver qué dice la gente', 'See what people say')}</a>`);

    // 5. el estudio de opiniones: se hizo una vez y lo dice
    const s = sectores()[sector], cada = Math.round(s.temas[0][1] / 10);
    const l5 = lamina(`${T(`Comprar por app: ${cada} de cada 10 quejas son por`, `Buying by app: ${cada} in 10 complaints are about`)} ${s.temas[0][0].toLowerCase()}`,
      `<b>${T('Estudio hecho una sola vez: no se actualiza.', 'One-off study: it is not updated.')}</b> ${s.lectura} ${T(`Son ${s.n} opiniones malas o regulares de ${s.apps}, de ${s.desde} a ${s.hasta}, con un margen de hasta ${s.margen} puntos.`, `Based on ${s.n} poor or average reviews of ${s.apps}, from ${s.desde} to ${s.hasta}, with a margin of up to ${s.margen} points.`)}`,
      `<div class="solapas" role="group" aria-label="${T('Tipo de app', 'Type of app')}">${sectores().map((x, i) => `<button type="button" data-acc="sector" data-v="${i}" aria-pressed="${i === sector}">${x.nombre}</button>`).join('')}</div>${filas(s.temas.map(([t, x]) => [t, x, `${x}%`]), 100)}`);

    const n = Object.keys(precios.precios).length, N = Object.keys(ING).length, dia = (f) => new Date(`${f}T12:00`).toLocaleDateString(T('es-AR', 'en-US'), { day: 'numeric', month: 'long', year: 'numeric' });
    const viejas = precios.fuentes.filter((f) => atraso(f.mes) > 2);
    return `${cabeza(T('Qué cuentan los datos', 'What the data says'), T(`Precios hasta ${hoy}. Los textos y los gráficos cambian solos cuando sale el dato nuevo.`, `Prices up to ${hoy}. Texts and charts update themselves when new data comes out.`))}
    ${viejas.length ? `<p class="aviso-dato">${T(`Ojo: ${viejas.map((f) => `${f.nombre} quedó en ${mes(f.mes)}`).join('; ')}. Todavía no pudimos leer algo más nuevo.`, `Note: ${viejas.map((f) => `${f.nombre} is still at ${mes(f.mes)}`).join('; ')}. We have not been able to read anything newer.`)}</p>` : ''}
    ${l1}${l2}${l3}${corea(`<a class="boton claro" href="#/recetario">${T('Ver los platos coreanos', 'See the Korean dishes')}</a>`)}${lo1}${l4}${l5}
    <div class="lectura"><h2>${T('De dónde salen los datos', 'Where the data comes from')}</h2><p>${T(`Un programa revisa las fuentes dos veces por semana. La última vez fue el ${dia(REV.revisado)}. Los precios son promedios de organismos oficiales, no los de un supermercado en particular.`, `A program checks the sources twice a week. The last time was ${dia(REV.revisado)}. Prices are averages from official bodies in Argentina, not from one supermarket.`)}</p><ul>${precios.fuentes.map((f) => `<li><a href="${f.url}">${f.nombre}</a>: ${T(f.detalle, EN.fuentes[f.id])}, ${mes(f.mes)}. ${T('Sale todos los meses.', 'Published monthly.')}</li>`).join('')}<li><a href="${CON.url}">${T(CON.fuente, 'Argentine Secretariat of Agriculture')}</a>: ${T('consumo de carnes por persona', 'meat consumption per person')}, ${a1}. ${T('Sale una vez por año.', 'Published once a year.')}</li><li><a href="https://cooking.stackexchange.com">Seasoned Advice</a>: ${T('preguntas de cocina y cuánta gente las leyó', 'cooking questions and how many people read them')}, ${dia(PRE.actualizado)}.</li><li>${Object.values(OPI.sitios).map((s) => (s.permiso ? `<a href="${s.url}">${s.nombre}</a>` : s.nombre)).join(', ')}: ${T('notas y comentarios de cada plato', 'ratings and comments for each dish')}, ${dia(OPI.actualizado)}.</li></ul><p>${T(`${n} de los ${N} ingredientes tienen precio rastreado. En los demás lo decimos y puedes poner el que viste. Queda guardado sólo en tu navegador.`, `${n} of the ${N} ingredients have a tracked price. For the rest we say so, and you can add the price you saw. It is stored only in your browser.`)}</p><details><summary>${T('Sobre las opiniones de las apps', 'About the app reviews')}</summary><ul>${fichaVoz().map((f) => `<li>${f}</li>`).join('')}</ul></details><p>${T('Los textos de las recetas y los dibujos son propios. Los tiempos cambian según tu horno o tu freidora: mira el punto de cocción, sobre todo en pollo, cerdo y pescado.', 'Recipe texts and drawings are our own. Times vary with your oven or air fryer: always check that food is cooked through, especially chicken, pork and fish.')}</p></div>`;
  };

  // ---------- navegación ----------
  let ruta = '';
  function pintar(nueva) {
    const [v0, id0] = location.hash.replace(/^#\/?/, '').split('/');
    let v = V[v0] ? v0 : 'inicio';
    const id = PLATO[id0] ? id0 : est.elegido;
    if ((v === 'compra' || v === 'cocinar')) { if (!PLATO[id]) v = 'plato'; else est.elegido = id; }
    if (v === 'compra' && (nueva || est.lista?.id !== id)) est.lista = { id, ks: mirar(PLATO[id]).falta.map((x) => x.k) };
    if (nueva && v === 'cocinar') { nPaso = 0; juntos = false; }
    if (nueva) { editando = null; viendo = null; }
    trazos = [];
    const activo = { inicio: '', recetario: 'recetario', comentarios: 'comentarios', pasaporte: 'pasaporte', datos: 'datos' }[v] ?? 'tengo';
    $('#secciones').innerHTML = [['tengo', T('Cocinar', 'Cook'), I.olla], ['recetario', T('Recetario', 'Recipes'), I.libro], ['comentarios', T('Comentarios', 'Comments'), I.voz], ['datos', T('Datos', 'Data'), I.grafico], ['pasaporte', T('Pasaporte', 'Passport'), I.sello]].map(([r, t, i]) => `<a href="#/${r}"${r === activo ? ' aria-current="page"' : ''}>${i}<span>${t}</span></a>`).join('');
    document.body.dataset.vista = v;
    app.innerHTML = V[v](id);
    document.documentElement.lang = T('es', 'en');
    $$('.idioma button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === est.idioma));
    $('#nombre').textContent = T('¿Qué cocino?', 'What can I cook?');
    $('#lema').textContent = LEMA(); $('#chapa').textContent = T('Borrador', 'Draft');
    $('#franja').innerHTML = `<a href="${SITIO.inicio}lang=${est.idioma}"><b>← Alberto Franco Prusza</b><span>${T('Volver al inicio', 'Back to home')}</span></a><a href="${SITIO.netflix}lang=${est.idioma}"><span>${T('Otro proyecto:', 'Another project:')}</span> ${T('Netflix por país', 'Netflix by country')} →</a>`;
    $('.pie a').textContent = T('De dónde salen los datos', 'Where the data comes from');
    document.title = v === 'inicio' ? $('h1', app).textContent : `${$('h1', app).textContent} · ${$('#nombre').textContent}`;
    if (nueva && ruta) { scrollTo({ top: 0, behavior: 'instant' }); $('h1', app)?.focus({ preventScroll: true }); }
    if (nueva) { leido = null; if (v === 'comentarios' && location.hash.endsWith('/analisis')) sacarUno(); }
    ruta = v; guardar();
  }
  const repintar = () => { const f = document.activeElement?.dataset, s = f?.acc ? `[data-acc="${f.acc}"][data-v="${f.v ?? ''}"]` : null; pintar(false); if (s) ($(s) || (f.v === undefined && $(`[data-acc="${f.acc}"]`)))?.focus({ preventScroll: true }); };
  addEventListener('hashchange', () => pintar(true));

  function tocar(k) {
    const antes = new Set(platos.filter((p) => !mirar(p).falta.length).map((p) => p.id));
    tengo.has(k) ? tengo.delete(k) : tengo.add(k);
    $$(`.azulejo[data-k="${k}"]`).forEach((b) => b.setAttribute('aria-pressed', tengo.has(k)));
    $('#estantes').innerHTML = estantes(); $('#mesada').innerHTML = mesada();
    $('#cerca').innerHTML = cerca();
    $('#seguir').hidden = !propios(); $('#ejemplo').hidden = !!propios();
    const nuevos = platos.filter((p) => !antes.has(p.id) && !mirar(p).falta.length);
    const usan = platos.filter((p) => mirar(p).todo.some((x) => x.k === k)).length;
    if (tengo.has(k)) decir(nuevos.length ? `${T('¡Con eso ya sale', 'With that you can make')} <b>${lista(nuevos.map(nombre))}</b>!` : T(`Anoto: <b>${baja(k)}</b>. ${usan === 1 ? 'Lo pide un plato.' : `Sirve para ${usan} platos.`}`, `Noted: <b>${baja(k)}</b>. ${usan === 1 ? 'One dish uses it.' : `It works for ${usan} dishes.`}`), 'contento', svgIng(k));
    else decir(T(`Listo, saco: ${baja(k)}.`, `OK, ${baja(k)} is out.`), 'piensa', svgIng(k));
    if (nuevos.length) avisar(`${T('¡Sale', 'You can make')} <b>${lista(nuevos.map(nombre))}</b>!`, nuevos[0].id);
    guardar();
  }

  let cuenta = null;
  function latir() {
    const s = Math.max(0, Math.round((cuenta.fin - Date.now()) / 1000));
    $('#reloj b').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    if (s) return;
    parar(); avisar(`<b>${T('¡Tiempo!', 'Time!')}</b> ${cuenta.t}`);
    try { const a = cuenta.audio; [0, .35, .7].forEach((d) => { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = 880; g.gain.value = .15; o.connect(g).connect(a.destination); o.start(a.currentTime + d); o.stop(a.currentTime + d + .2); }); } catch { /* sin sonido */ }
  }
  function parar() { clearInterval(cuenta?.cada); $('#reloj').hidden = true; }

  const ACC = {
    vaciar: () => { tengo.clear(); pantalla.siempre.forEach((k) => tengo.add(k)); est.elegido = null; pintar(false); },
    ejemplo: () => { ['papa', 'cebolla', 'huevo', 'harina', 'arroz', 'tomate_triturado', 'queso_rallado', 'ajo', 'pan_rallado', 'leche', 'manteca', 'limon', 'zanahoria'].forEach((k) => tengo.add(k)); pintar(false); avisar(`${T('¡Sale', 'You can make')} <b>${nombre(PLATO.noquis)}</b>!`, 'noquis'); },
    menos: () => { est.personas = Math.max(1, est.personas - 1); repintar(); }, mas: () => { est.personas = Math.min(12, est.personas + 1); repintar(); },
    tiempo: (v) => { est.tiempo = +v; repintar(); }, tope: (v) => { est.tope = +v; repintar(); decir(diceTope(), platos.map(mirar).some(dentro) ? 'contento' : 'piensa'); }, equipo: (v) => { est[v] = !est[v]; repintar(); },
    sorpresa: () => { const ms = platos.map(mirar).filter(entra).sort(orden).slice(0, 8).filter((m) => m.p.id !== (sorpresa || '')); sorpresa = ms[Math.floor(Math.random() * ms.length)].p.id; pintar(false); $('.elegido').classList.add('gira'); },
    comprado: (k) => { tengo.has(k) ? tengo.delete(k) : tengo.add(k); repintar(); if (!mirar(PLATO[est.elegido]).falta.length) avisar(T('¡Tienes todo! <b>A cocinar.</b>', 'You have it all! <b>Let\'s cook.</b>'), est.elegido); },
    historia: (k) => { viendo = viendo === k ? null : k; repintar(); }, tema: (v) => { tema = v; repintar(); },
    quien: (v) => { quien = v; repintar(); sacarUno(); }, busco: (v) => { busco = v; repintar(); sacarUno(); }, otro: sacarUno,
    uno: (id) => { const o = OPI.platos[id]; buscarUno(OPI.sitios[o.sitio], [1, 2, 3].map(() => `?post=${o.post}&parent=0&per_page=1&offset=${Math.floor(Math.random() * o.leidos)}&_fields=content,date,link`)); },
    arrancar: (id) => { est.arranque = { id, t: Date.now() }; repintar(); },
    editar: (k) => { editando = editando === k ? null : k; pintar(false); $('.editar input')?.select(); },
    olvidar: (k) => { delete est.mios[k]; editando = null; pintar(false); },
    copiar: async (id, b) => { const m = mirar(PLATO[id]), xs = m.todo.filter((x) => est.lista.ks.includes(x.k) && !x.hay); const t = `${nombre(m.p)} (${T('para', 'serves')} ${est.personas}):\n` + xs.map((x) => { const d = medida(x.k, x.q); return `- ${corto(x.k)}: ${d.corta}${d.gr ? ` (${d.gr})` : ''}`; }).join('\n'); try { await navigator.clipboard.writeText(t); avisar(T('Lista copiada.', 'List copied.')); } catch { avisar(T('Tu navegador no dejó copiar la lista.', 'Your browser did not allow copying.')); } },
    region: (v) => { est.region = v; repintar(); },
    iraZona: () => { location.hash = '#/mesa'; setTimeout(() => $('#zona')?.scrollIntoView(), 80); },
    ubicar: () => {
      const no = () => avisar(T('No pudimos leer tu ubicación. Elige la zona en el mapa.', 'We could not read your location. Pick your area on the map.'));
      if (!navigator.geolocation) return no();
      avisar(T('Buscando tu zona…', 'Finding your area…'));
      navigator.geolocation.getCurrentPosition(({ coords: c }) => {
        const z = MAPA.zona(c.latitude, c.longitude);
        if (!z) return avisar(T('Parece que estás fuera de Argentina. Elige una zona en el mapa.', 'You seem to be outside Argentina. Pick an area on the map.'));
        est.region = z; repintar(); avisar(`${T('Precios de', 'Prices for')} <b>${zonaN(z)}</b>`);
      }, no, { timeout: 10000, maximumAge: 600000 });
    },
    forma: (f, b) => { est.forma[b.dataset.id] = f; repintar(); },
    paso: (v) => { if (+v > nPaso && !enMarcha(est.elegido) && !est.hechos[est.elegido]) est.arranque = { id: est.elegido, t: Date.now() }; juntos = false; nPaso = Math.max(0, +v); pintar(false); $('.paso h2')?.setAttribute('tabindex', '-1'); $('.paso h2')?.focus({ preventScroll: true }); if ($('.pasos').getBoundingClientRect().top < 0) $('.pasos').scrollIntoView(); },
    juntos: () => { juntos = !juntos; repintar(); },
    contar: (v, b) => { parar(); let audio; try { audio = new AudioContext(); } catch { /* sin sonido */ } cuenta = { fin: Date.now() + v * 60000, t: b.dataset.t, audio }; $('#reloj').innerHTML = `${I.reloj}<span>${b.dataset.t}</span><b></b><button type="button" data-acc="parar">${T('Parar', 'Stop')}</button>`; $('#reloj').hidden = false; latir(); cuenta.cada = setInterval(latir, 500); },
    parar, idioma: (v) => { est.idioma = v; est.eligio = true; repintar(); }, sector: (v) => { sector = +v; repintar(); }, bajar: (v) => $(`#${v}`).scrollIntoView(),
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button, [data-acc]');
    if (!b) return;
    if (b.dataset.k) return tocar(b.dataset.k);
    if (b.dataset.estante) { estante = b.dataset.estante; busca = ''; $('#buscar').value = ''; $('#estantes').innerHTML = estantes(); $('#azulejos').innerHTML = azulejos(); $(`[data-estante="${estante}"]`).focus(); return; }
    ACC[b.dataset.acc]?.(b.dataset.v, b);
  });
  // Los ojos siguen al cursor.
  document.addEventListener('pointermove', leerCurva); document.addEventListener('pointerdown', leerCurva);
  document.addEventListener('input', (e) => { if (e.target.id === 'buscar') { busca = e.target.value; $('#estantes').innerHTML = estantes(); $('#azulejos').innerHTML = azulejos(); } });
  document.addEventListener('change', (e) => { if (e.target.id === 'region') { est.region = e.target.value; pintar(false); $('#region').focus(); } });
  document.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = new FormData(e.target), num = (n) => +String(f.get(n)).replace(/\D/g, '');
    if (e.target.matches('.editar')) { const k = e.target.dataset.k, v = num('v'), n = parseFloat(String(f.get('por')).replace(',', '.')), u = f.get('u') || 'un', por = n * ({ c: pantalla.contables[k]?.[3], kg: 1000, l: 1000 }[u] || 1); if (!v || !(por > 0)) return avisar(T('Pon el precio y la cantidad en números.', 'Enter the price and quantity as numbers.')); est.mios[k] = { v, por, n, u, f: hoy() }; editando = null; pintar(false); avisar(T('Precio guardado.', 'Price saved.')); }
    if (e.target.matches('.comentar')) {
      const id = e.target.dataset.id, ya = est.hechos[id], logros = LOGROS().filter((l) => l[2]()).length;
      const compra = gasto(id), num0 = (n) => (String(f.get(n)).trim() === '' ? undefined : num(n));
      const plan = ya?.plan || { min: previsto(PLATO[id]), receta: PLATO[id].minutos, c: Math.round(compra.c), sin: compra.sin, n: compra.n, para: est.personas };
      est.hechos[id] = { plan, real: { min: num0('min') || undefined, gasto: num0('gasto') }, f: ya?.f || hoy(), punt: +f.get('punt'), nota: String(f.get('nota')).trim(), sin: ya?.sin || (est.lista?.id !== id && !mirar(PLATO[id]).falta.length) };
      if (est.arranque?.id === id) est.arranque = null;
      guardar();
      if (ya) { pintar(false); return avisar(T('Comentario guardado.', 'Comment saved.')); }
      const g = LOGROS().filter((l) => l[2]());
      location.hash = '#/pasaporte';
      setTimeout(() => avisar(g.length > logros ? `${T('Sello nuevo y logro:', 'New stamp and achievement:')} <b>${g.at(-1)[0]}</b>` : T('Sumaste un <b>sello nuevo</b>', 'You got a <b>new stamp</b>'), id), 250);
    }
  });
  pintar(true);
})();
