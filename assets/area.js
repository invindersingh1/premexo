/* Premexo – area riservata (Supabase Auth + Storage) */
(function () {
  const URL_SB = 'https://bjkyihxtxptelirshaeo.supabase.co';
  const KEY = 'sb_publishable_q2Eph5DMWYlX7bhhlhvmdg_ELUdWk2i';
  const BUCKET = 'documenti';
  const HERE = location.origin + location.pathname;
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const root = $('#ar');
  if (!root || !window.supabase) { if (root) root.innerHTML = '<p class="arm bad">Servizio di accesso non disponibile. Riprova più tardi.</p>'; return; }
  const sb = window.supabase.createClient(URL_SB, KEY, { auth: { persistSession: true, detectSessionInUrl: true, flowType: 'implicit' } });
  const hashType = new URLSearchParams(location.hash.slice(1)).get('type');
  let mode = (hashType === 'invite' || hashType === 'recovery') ? 'setpw' : null;

  const LINKS = [
    ['Posta info@', 'info@premexo.it – informazioni generali', 'https://webmail.aruba.it', 'info@premexo.it'],
    ['Posta assistenza@', 'assistenza@premexo.it – richieste di intervento', 'https://webmail.aruba.it', 'assistenza@premexo.it'],
    ['Posta amministrazione@', 'amministrazione@premexo.it – fatture e pagamenti', 'https://webmail.aruba.it', 'amministrazione@premexo.it'],
    ['Gestionale Premexo', 'Offerte, rapporti di intervento, anagrafiche', 'https://gestionale-premexo.netlify.app'],
    ['Scheda Google', 'Google Business Profile (account info@premexo.it)', 'https://business.google.com'],
    ['Search Console', 'Indicizzazione del sito su Google', 'https://search.google.com/search-console?resource_id=sc-domain%3Apremexo.it'],
    ['Web3Forms', 'Modulo contatti del sito', 'https://app.web3forms.com'],
    ['Pannello Aruba', 'Dominio, DNS, caselle email', 'https://admin.aruba.it'],
    ['Utenti area riservata', 'Invita o rimuovi tecnici (Supabase)', 'https://supabase.com/dashboard/project/bjkyihxtxptelirshaeo/auth/users'],
    ['Sito su GitHub', 'File pubblicati di www.premexo.it', 'https://github.com/invindersingh1/premexo']
  ];

  function msg(t, ok) { const m = $('#arm'); if (m) { m.textContent = t || ''; m.className = 'arm ' + (t ? (ok ? 'good' : 'bad') : ''); } }
  function busy(f, on) { f.querySelectorAll('button,input').forEach(x => x.disabled = on); }

  function loginView() {
    root.innerHTML = `<form id="arl" class="arbox" novalidate><h2>Accedi</h2>
<label>Email<input id="ar-e" type="email" autocomplete="username" required></label>
<label>Password<input id="ar-p" type="password" autocomplete="current-password" required></label>
<button class="btn p" type="submit">Accedi</button>
<button class="arlink" type="button" id="ar-forgot">Password dimenticata?</button>
<p id="arm" class="arm" role="status"></p>
<p class="arnote">L'accesso è riservato a Premexo e ai suoi collaboratori. Per avere un account scrivete a <a href="mailto:info@premexo.it">info@premexo.it</a>.</p></form>`;
    $('#arl').onsubmit = async e => {
      e.preventDefault(); const f = e.target, em = $('#ar-e').value.trim(), pw = $('#ar-p').value;
      if (!em || !pw) return msg('Inserite email e password.');
      busy(f, true); msg('');
      const { error } = await sb.auth.signInWithPassword({ email: em, password: pw });
      busy(f, false);
      if (error) msg(/invalid/i.test(error.message) ? 'Email o password non corretti.' : 'Accesso non riuscito: ' + error.message);
    };
    $('#ar-forgot').onclick = async () => {
      const em = $('#ar-e').value.trim();
      if (!em) return msg('Scrivete la vostra email nel campo qui sopra, poi premete di nuovo "Password dimenticata?".');
      const { error } = await sb.auth.resetPasswordForEmail(em, { redirectTo: HERE });
      msg(error ? 'Invio non riuscito: ' + error.message : 'Se l\'email è registrata, riceverete un link per scegliere una nuova password.', !error);
    };
  }

  function setPwView(user) {
    root.innerHTML = `<form id="ars" class="arbox" novalidate><h2>Scegliete la password</h2><p>Account: <b>${esc(user.email)}</b></p>
<label>Nuova password (almeno 10 caratteri)<input id="ar-n1" type="password" autocomplete="new-password" minlength="10" required></label>
<label>Ripetete la password<input id="ar-n2" type="password" autocomplete="new-password" minlength="10" required></label>
<button class="btn p" type="submit">Salva password</button><p id="arm" class="arm" role="status"></p></form>`;
    $('#ars').onsubmit = async e => {
      e.preventDefault(); const a = $('#ar-n1').value, b = $('#ar-n2').value;
      if (a.length < 10) return msg('La password deve avere almeno 10 caratteri.');
      if (a !== b) return msg('Le due password non coincidono.');
      busy(e.target, true);
      const { error } = await sb.auth.updateUser({ password: a });
      busy(e.target, false);
      if (error) return msg('Salvataggio non riuscito: ' + error.message);
      mode = null; history.replaceState(null, '', HERE); show();
    };
  }

  async function homeView(user) {
    const { data: prof } = await sb.from('profiles').select('nome,ruolo').eq('id', user.id).maybeSingle();
    const admin = prof?.ruolo === 'admin';
    root.innerHTML = `<div class="arhead"><div><small>${admin ? 'Amministratore' : 'Tecnico'}</small><h2>Benvenuto${prof?.nome ? ', ' + esc(prof.nome) : ''}</h2><p>${esc(user.email)}</p></div><button class="btn" id="ar-out">Esci</button></div>
${admin ? `<h3>Accesso rapido</h3><div class="arlinks">${LINKS.map(([t, d, h, m]) => `<a href="${h}" target="_blank" rel="noopener"${m ? ` data-mail="${m}"` : ''}><b>${esc(t)}</b><span>${esc(d)}</span>${m ? '<em>Indirizzo copiato al clic: nella webmail premete Ctrl+V nel campo email</em>' : ''}</a>`).join('')}</div>` : ''}
<h3>Documenti di lavoro</h3>
${admin ? `<form id="arup" class="arup"><input type="file" id="ar-f" multiple><input id="ar-dir" placeholder="Cartella (facoltativa, es. Manuali)"><button class="btn p" type="submit">Carica</button></form>` : ''}
<div id="ardocs"><p class="arnote">Caricamento…</p></div><p id="arm" class="arm" role="status"></p>`;
    root.querySelectorAll('[data-mail]').forEach(a => a.addEventListener('click', () => {
      const t = a.dataset.mail, ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (e) {} ta.remove();
      if (navigator.clipboard) navigator.clipboard.writeText(t).catch(() => {});
      msg(ok ? 'Copiato ' + t + ': nella webmail premete Ctrl+V nel campo email.' : 'Nella webmail scrivete ' + t, true);
    }));
    $('#ar-out').onclick = async () => { await sb.auth.signOut(); show(); };
    if (admin) $('#arup').onsubmit = async e => {
      e.preventDefault(); const files = [...$('#ar-f').files]; if (!files.length) return msg('Scegliete almeno un file.');
      const dir = $('#ar-dir').value.trim().replace(/[^\w\- àèéìòù]/gi, '').replace(/\s+/g, ' ');
      busy(e.target, true); msg('Caricamento in corso…', true);
      for (const f of files) {
        const name = f.name.replace(/[^\w.\- ]/g, '_');
        const { error } = await sb.storage.from(BUCKET).upload((dir ? dir + '/' : '') + name, f, { upsert: true });
        if (error) { busy(e.target, false); return msg('Caricamento di ' + f.name + ' non riuscito: ' + error.message); }
      }
      busy(e.target, false); e.target.reset(); msg(files.length + ' file caricati.', true); docs(admin);
    };
    docs(admin);
  }

  async function list(prefix) {
    const { data, error } = await sb.storage.from(BUCKET).list(prefix, { limit: 1000, sortBy: { column: 'name', order: 'asc' } });
    if (error) throw error; return (data || []).filter(x => x.name !== '.emptyFolderPlaceholder');
  }
  async function docs(admin) {
    const box = $('#ardocs');
    try {
      const top = await list('');
      const groups = [['', top.filter(x => x.id)]];
      for (const d of top.filter(x => !x.id)) groups.push([d.name, (await list(d.name)).filter(x => x.id)]);
      const rows = groups.filter(([, l]) => l.length).map(([g, l]) => `<div class="argrp">${g ? `<h4>${esc(g)}</h4>` : ''}<ul>${l.map(f => {
        const p = (g ? g + '/' : '') + f.name, kb = Math.max(1, Math.round((f.metadata?.size || 0) / 1024));
        return `<li><button class="arlink" data-dl="${esc(p)}">${esc(f.name)}</button><span>${kb} KB</span>${admin ? `<button class="arx" data-rm="${esc(p)}" aria-label="Elimina ${esc(f.name)}">Elimina</button>` : ''}</li>`;
      }).join('')}</ul></div>`).join('');
      box.innerHTML = rows || '<p class="arnote">Non ci sono ancora documenti.</p>';
      box.querySelectorAll('[data-dl]').forEach(b => b.onclick = async () => {
        const { data, error } = await sb.storage.from(BUCKET).createSignedUrl(b.dataset.dl, 120, { download: true });
        if (error) return msg('Download non riuscito: ' + error.message); location.href = data.signedUrl;
      });
      box.querySelectorAll('[data-rm]').forEach(b => b.onclick = async () => {
        if (!confirm('Eliminare definitivamente "' + b.dataset.rm + '"?')) return;
        const { error } = await sb.storage.from(BUCKET).remove([b.dataset.rm]);
        if (error) return msg('Eliminazione non riuscita: ' + error.message); msg('Documento eliminato.', true); docs(admin);
      });
    } catch (e) { box.innerHTML = '<p class="arm bad">Impossibile leggere i documenti: ' + esc(e.message) + '</p>'; }
  }

  async function show() {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) return loginView();
    if (mode === 'setpw') return setPwView(session.user);
    homeView(session.user);
  }
  sb.auth.onAuthStateChange((ev, session) => {
    if (ev === 'PASSWORD_RECOVERY') { mode = 'setpw'; }
    if (ev === 'SIGNED_IN' || ev === 'SIGNED_OUT' || ev === 'PASSWORD_RECOVERY') setTimeout(show, 0);
  });
  show();
})();
