// Lee un comentario en vivo desde el sitio donde se publicó y marca por qué se clasificó así.
// Usa las mismas reglas que el robot (datos/codigos.json). No guarda ni envía nada.
(() => {
  const L = window.DATOS.codigos, R = L.reglas;
  const armar = (rs) => new RegExp(`\\b(?:${rs.join('|')})(?!\\w)`, 'g');
  const todo = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, armar(v.r || v)]));
  const TONO = todo(L.tono), TEMAS = todo(L.temas), FUNCIONES = todo(L.funciones);
  const FRASE = new RegExp(R.frase, 'g'), INTERROGA = new RegExp(R.interroga), PREGUNTA = new RegExp(R.pregunta), NIEGA = new RegExp(R.niega);

  const texto = (h) => new DOMParser().parseFromString(h.replace(/<[^>]+>/g, ' '), 'text/html').documentElement.textContent.replace(/[^\S\n]+/g, ' ').trim();
  // El texto sin tildes ni mayúsculas, y de qué letra del original sale cada una.
  function plano(t) {
    let s = '';
    const de = [];
    for (let i = 0; i < t.length; i += 1) for (const c of t[i].toLowerCase().replace(/[’‘]/, "'").normalize('NFD').replace(/\p{M}/gu, '')) { s += c; de.push(i); }
    return { s, de };
  }
  const esPregunta = (f) => {
    const x = f.replace(/[ .\n]+$/, '');
    if (!x.slice(-6).includes('?')) return false;
    return x.includes('¿') || (/[a-z]/.test(x) && !((x.search(TONO.positivo) >= 0 || x.includes('gracias')) && /[ !.]\?+$|\?\?$/.test(x) && !INTERROGA.test(x)));
  };
  const hallar = (r, s) => [...s.matchAll(r)].filter((m) => m[0]).map((m) => [m.index, m.index + m[0].length]);
  const firmes = (r, s) => hallar(r, s).filter(([a]) => !NIEGA.test(s.slice(Math.max(0, a - 24), a)));

  function codificar(s) {
    const frases = [...s.matchAll(FRASE)].filter((m) => m[0].trim()).map((m) => ({ t: m[0], a: m.index, q: esPregunta(m[0]) }));
    // Las preguntas se tapan con espacios: así cada hallazgo conserva su lugar en el texto.
    let dicho = s;
    frases.filter((f) => f.q).forEach((f) => { dicho = dicho.slice(0, f.a) + ' '.repeat(f.t.length) + dicho.slice(f.a + f.t.length); });
    const pos = firmes(TONO.positivo, dicho), neg = firmes(TONO.negativo, dicho), marcas = [...pos.map((x) => [...x, 'positivo']), ...neg.map((x) => [...x, 'negativo'])];
    const temas = Object.keys(TEMAS).filter((k) => hallar(TEMAS[k], s).length), funciones = [];
    for (const k in FUNCIONES) { const h = hallar(FUNCIONES[k], s); if (h.length) { funciones.push(k); marcas.push(...h.map((x) => [...x, k])); } }
    const suelta = PREGUNTA.exec(s);
    if (frases.some((f) => f.q) || suelta) { temas.push('duda'); frases.filter((f) => f.q).forEach((f) => marcas.push([f.a + f.t.search(/\S/), f.a + f.t.trimEnd().length, 'duda'])); if (!frases.some((f) => f.q)) marcas.push([suelta.index, suelta.index + suelta[0].length, 'duda']); }
    return { tono: pos.length && neg.length ? 'mixto' : pos.length ? 'positivo' : neg.length ? 'negativo' : 'neutro', temas, funciones, marcas };
  }

  // Trozos del original: [texto, código]. Donde dos marcas se pisan, gana la más corta.
  function marcar(t, tope = 420) {
    const { s, de } = plano(t), c = codificar(s), color = Array(t.length).fill('');
    c.marcas.sort((a, b) => (b[1] - b[0]) - (a[1] - a[0])).forEach(([a, b, k]) => { for (let i = de[a]; i <= de[b - 1]; i += 1) color[i] = k; });
    // Si es largo, se muestra la parte donde está lo que decidió la clasificación.
    let ini = 0, fin = t.length;
    if (t.length > tope) {
      const una = color.findIndex(Boolean);
      if (una > tope * .6) ini = t.indexOf(' ', una - 120) + 1;
      fin = t.lastIndexOf(' ', ini + tope);
      if (fin <= ini) fin = ini + tope;
    }
    const partes = [];
    for (let i = ini; i < fin; i += 1) { const u = partes.at(-1); u && u[1] === color[i] ? u[0] += t[i] : partes.push([t[i], color[i]]); }
    return { ...c, partes, antes: ini > 0, sigue: fin < t.length };
  }

  async function traer(url, consulta) {
    const r = await fetch(`${url}/wp-json/wp/v2/comments${consulta}`, { credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (!r.ok) throw new Error(r.status);
    const d = await r.json(), x = Array.isArray(d) ? d[0] : d;
    if (!x) throw new Error('vacío');
    return { t: texto(x.content.rendered), anio: +x.date.slice(0, 4), link: x.link };
  }
  window.LECTOR = { texto, plano, codificar, marcar, traer };
})();
