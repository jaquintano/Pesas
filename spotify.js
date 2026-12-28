// Mando a distancia de Spotify: la música suena en la app de Spotify y Pesas elige la lista,
// la pausa y la reanuda. Necesita Spotify Premium y un "Client ID" propio (no es secreto).
const LISTAS = {
  fuerte: [
    { id: '37i9dQZF1DX76Wlfdnj7AP', n: 'Beast Mode' }, { id: '37i9dQZF1DX70RN3TfWWJh', n: 'Workout' },
    { id: '37i9dQZF1DXdxcBWuJkbcy', n: 'Gym Hits' }, { id: '37i9dQZF1DWSJHnPb1f0X3', n: 'Cardio' },
  ],
  calma: [
    { id: '37i9dQZF1DX9uKNf5jGX6m', n: 'Yoga & Meditation' }, { id: '37i9dQZF1DX3Ogo9pFvBkY', n: 'Ambient Relaxation' },
  ],
};
const idDeLista = texto => /playlist[/:]([A-Za-z0-9]{22})/.exec(texto)?.[1] ?? null;

const Spotify = (() => {
  const CUENTAS = 'https://accounts.spotify.com', API = 'https://api.spotify.com/v1/me/player';
  const PERMISOS = 'user-modify-playback-state user-read-playback-state';
  const mem = {
    get(k) { try { return JSON.parse(localStorage.getItem('pesas.spotify.' + k)); } catch { return null; } },
    set(k, v) { v === null ? localStorage.removeItem('pesas.spotify.' + k) : localStorage.setItem('pesas.spotify.' + k, JSON.stringify(v)); },
  };
  const fallo = (tipo, detalle = '') => Object.assign(new Error(tipo + ' ' + detalle), { tipo });
  const vuelta = () => location.origin + location.pathname.replace(/index\.html$/, '');
  const base64 = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const alAzar = n => base64(crypto.getRandomValues(new Uint8Array(n)));

  // Spotify solo acepta https o 127.0.0.1 como dirección de vuelta.
  const sirveAqui = () => location.protocol === 'https:' || location.hostname === '127.0.0.1';

  async function conectar(cliente) {
    const clave = alAzar(64), estado = alAzar(16);
    const reto = base64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(clave))));
    mem.set('entrada', { cliente, clave, estado });
    location.href = `${CUENTAS}/authorize?` + new URLSearchParams({
      client_id: cliente, response_type: 'code', redirect_uri: vuelta(), scope: PERMISOS,
      state: estado, code_challenge_method: 'S256', code_challenge: reto,
    });
  }

  async function pedirToken(datos) {
    let r;
    try { r = await fetch(`${CUENTAS}/api/token`, { method: 'POST', body: new URLSearchParams(datos) }); } catch { throw fallo('red'); }
    if (!r.ok) {
      const { error } = await r.json().catch(() => ({}));
      if (error === 'invalid_grant') mem.set('token', null);
      throw fallo(error === 'invalid_grant' ? 'sesion' : 'token', error);
    }
    const t = await r.json();
    mem.set('token', { acceso: t.access_token, renovar: t.refresh_token ?? datos.refresh_token, caduca: Date.now() + (t.expires_in - 60) * 1000, cliente: datos.client_id });
  }

  // Al volver de la pantalla de permiso. Devuelve null si no se venía de allí.
  async function volver() {
    const q = new URLSearchParams(location.search), entrada = mem.get('entrada');
    if (!q.has('state') || !(q.has('code') || q.has('error'))) return null;
    history.replaceState(null, '', vuelta());
    mem.set('entrada', null);
    if (!entrada || q.get('state') !== entrada.estado) throw fallo('estado');
    if (!q.has('code')) throw fallo('denegado');
    await pedirToken({ grant_type: 'authorization_code', code: q.get('code'), redirect_uri: vuelta(), client_id: entrada.cliente, code_verifier: entrada.clave });
    return true;
  }

  async function llamar(metodo, ruta, cuerpo, repetir = true) {
    let t = mem.get('token');
    if (!t) throw fallo('sesion');
    if (Date.now() > t.caduca) { await pedirToken({ grant_type: 'refresh_token', refresh_token: t.renovar, client_id: t.cliente }); t = mem.get('token'); }
    let r;
    try {
      r = await fetch(API + ruta, { method: metodo, headers: { Authorization: 'Bearer ' + t.acceso, ...(cuerpo && { 'Content-Type': 'application/json' }) }, body: cuerpo && JSON.stringify(cuerpo) });
    } catch { throw fallo('red'); }
    if (r.status === 401 && repetir) { mem.set('token', { ...t, caduca: 0 }); return llamar(metodo, ruta, cuerpo, false); }
    if (r.status === 404) throw fallo('dispositivo');
    if (!r.ok) throw fallo(r.status === 403 ? 'permiso' : r.status === 401 ? 'sesion' : 'api', r.status);
    return metodo === 'GET' ? r.json() : null;
  }

  async function dispositivos() {
    const { devices = [] } = await llamar('GET', '/devices');
    return devices.filter(d => d.id && !d.is_restricted);
  }
  // Spotify no dice cuál es "este" aparato: se usa el elegido en Ajustes o, si no hay, el único móvil.
  // Nunca se manda la música a otro sitio por estar ya activo.
  const TIPOS = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) ? ['Smartphone', 'Tablet'] : ['Computer'];
  async function dispositivo() {
    const libres = await dispositivos(), a = mem.get('altavoz');
    if (a) {
      const d = libres.find(x => x.id === a.id) ?? libres.find(x => x.name === a.n && x.type === a.tipo);
      if (!d) throw fallo('dispositivo');
      return d;
    }
    const aqui = libres.filter(x => TIPOS.includes(x.type));
    if (!aqui.length) throw fallo('dispositivo');
    if (aqui.length > 1) throw fallo('elegir');
    return aqui[0];
  }
  const espera = ms => new Promise(ok => setTimeout(ok, ms));

  // "quiere" es lo último pedido; las órdenes van de una en una para que no se crucen.
  let quiere = { lista: null, suena: false }, tiene = { lista: null, suena: false }, ocupado = false, donde = null, avisar = () => {};
  async function poner(cambio) {
    quiere = { ...quiere, ...cambio };
    if (ocupado) return;
    ocupado = true;
    try {
      while (quiere.suena !== tiene.suena || (quiere.suena && quiere.lista !== tiene.lista)) {
        const meta = { ...quiere };
        if (!meta.suena) { await llamar('PUT', '/pause' + (donde ? '?device_id=' + encodeURIComponent(donde) : '')); tiene.suena = false; continue; }
        const d = await dispositivo(), en = '?device_id=' + encodeURIComponent(d.id);
        donde = d.id;
        if (!d.is_active) await llamar('PUT', '', { device_ids: [d.id] }); // trae la música desde otro aparato
        if (meta.lista === tiene.lista) await llamar('PUT', '/play' + en);
        else {
          await llamar('PUT', '/play' + en, { context_uri: 'spotify:playlist:' + meta.lista });
          await llamar('PUT', '/shuffle' + en + '&state=true').catch(() => {});
        }
        tiene = meta;
        if (!d.is_active) { // a veces Spotify sigue en el otro aparato: se comprueba y se insiste una vez
          await espera(1500);
          const otro = await dispositivos().then(l => l.some(x => x.is_active && x.id !== d.id)).catch(() => false);
          if (otro && quiere.suena) await llamar('PUT', '', { device_ids: [d.id], play: true }).catch(() => {});
        }
      }
    } catch (e) {
      const pausando = !quiere.suena, sonaba = tiene.suena;
      quiere = { lista: null, suena: false }; tiene = { lista: null, suena: false };
      if (!pausando) avisar(e.tipo ?? 'api', sonaba);
    } finally { ocupado = false; }
  }

  return {
    conectar, volver, vuelta, sirveAqui, dispositivo, dispositivos,
    get altavoz() { return mem.get('altavoz'); },
    elegir(d) { mem.set('altavoz', d && { id: d.id, n: d.name, tipo: d.type }); },
    get conectado() { return !!mem.get('token'); },
    desconectar() { mem.set('token', null); mem.set('altavoz', null); },
    sonar: lista => poner({ lista, suena: true }),
    pausar: () => poner({ suena: false }),
    seguir: () => { if (quiere.lista) poner({ suena: true }); },
    alFallar(f) { avisar = f; },
  };
})();
