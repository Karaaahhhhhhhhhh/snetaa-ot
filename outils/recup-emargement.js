/* Récupération de la liste d'émargement affichée sur le portail du bureau de vote :
   lit le tableau à l'écran, passe aux pages suivantes (comme un clic sur la flèche),
   puis télécharge un fichier CSV à importer dans l'application (« Qui a voté ? »).
   Rien n'est envoyé ailleurs : tout se passe dans ton navigateur. */
(async () => {
  if (window.__recupEmarg) { alert('La récupération est déjà en cours.'); return; }
  window.__recupEmarg = 1;
  const pause = ms => new Promise(r => setTimeout(r, ms));
  const txt = c => (c.innerText || c.textContent || '').replace(/\s+/g, ' ').trim();
  /* lignes et cellules DIRECTES de chaque tableau (la pagination est parfois un petit tableau imbriqué) */
  const rangs = t => [...(t.rows || [])].filter(r => !r.querySelector('input, select, textarea'));
  const cel = r => [...(r.cells || [])].map(txt);
  const donnees = t => rangs(t).filter(r => r.cells.length >= 5 && !cel(r).some(x => /^Pr[ée]nom$/i.test(x)));
  const table = () => [...document.querySelectorAll('table')].map(t => [t, donnees(t).length]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).map(x => x[0])[0];
  const enTete = () => { for (const t of document.querySelectorAll('table')) for (const r of (t.rows || [])) { const c = cel(r); if (c.length >= 5 && c.some(x => /^Nom$/i.test(x)) && c.some(x => /^Pr[ée]nom$/i.test(x))) return c; } return null; };
  const visible = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
  const inactif = e => e.disabled || e.getAttribute('aria-disabled') === 'true' || /(^|[\s_-])(disabled|inactive)([\s_-]|$)/i.test(e.className || '') || (e.parentElement && /(^|[\s_-])disabled([\s_-]|$)/i.test(e.parentElement.className || ''));
  const suivant = () => {
    const c = [...document.querySelectorAll('button, a, [role=button], li, span.p-paginator-next')].filter(visible);
    const sig = e => [e.getAttribute('aria-label'), e.getAttribute('title'), e.className, txt(e), e.getAttribute('mattooltip')].join(' ');
    return c.find(e => /page suivante|suivant|next page|navigation-next|paginator-next|paginate_button next|pagination-next/i.test(sig(e)) && !/dernier|last/i.test(sig(e)))
      || c.find(e => /^(›|>|»|chevron_right|navigate_next|keyboard_arrow_right|arrow_forward_ios)$/i.test(txt(e)));
  };
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;z-index:2147483647;top:12px;right:12px;background:#601080;color:#fff;padding:12px 16px;border-radius:10px;font:15px sans-serif;box-shadow:0 4px 18px rgba(0,0,0,.35);max-width:320px';
  let stop = false; box.innerHTML = '<b>Récupération de la liste…</b><div id="__re_i">Lecture de la page 1</div><button id="__re_s" style="margin-top:8px;padding:4px 10px;border:0;border-radius:6px;cursor:pointer">Arrêter et télécharger</button>';
  document.body.appendChild(box); box.querySelector('#__re_s').onclick = () => { stop = true; };
  const info = t => { box.querySelector('#__re_i').textContent = t; };
  // revenir à la page 1 si on est plus loin (liste « Pages : [n] de N »)
  const selPage = [...document.querySelectorAll('select')].find(x => x.options.length > 1 && [...x.options].every(o => /^\d+$/.test(o.text.trim())) && (() => { let e = x; for (let i = 0; i < 4 && e; i++, e = e.parentElement) if (/Pages?\s*:/i.test(e.innerText || '')) return true; return false; })());
  if (selPage && selPage.selectedIndex > 0) {
    info('Retour à la page 1…');
    const av = (table() ? donnees(table()).map(txt).join('|') : ''); selPage.selectedIndex = 0; selPage.dispatchEvent(new Event('change', { bubbles: true }));
    for (let i = 0; i < 40; i++) { await pause(250); const tt = table(); if (tt && donnees(tt).map(txt).join('|') !== av) break; }
  }
  const t0 = table(); if (!t0) { box.remove(); window.__recupEmarg = 0; alert('Aucun tableau « Nom / Prénom » trouvé. Lance d\'abord la recherche (case « Emargé » cochée), attends l\'affichage du tableau, puis reclique sur le favori.'); return; }
  let entetes = null; const vues = new Map(); let page = 0; let incomplet = '';
  const nbPages = selPage ? selPage.options.length : 0;
  while (true) {
    page++;
    const t = table(); if (!t) break;
    const ls = donnees(t);
    if (!entetes) entetes = enTete() || cel(ls[0]).map((x, i) => 'Colonne ' + (i + 1));
    ls.forEach(r => { const v = cel(r); if (v.filter(Boolean).length >= 2) vues.set(v.join('\u0001'), v); });
    if (page === 1 && !vues.size) { info('Aucune ligne lue : envoie une capture à Claude.'); break; }
    info(`Page ${page} lue · ${vues.size} personnes`);
    if (stop) break;
    const n = suivant(); if (!n || inactif(n)) break;
    const avant = ls.map(txt).join('|');
    n.click();
    let ok = false;
    for (let essai = 0; essai < 2 && !ok; essai++) {
      if (essai) { info(`Page ${page + 1} lente à venir : nouvel essai…`); const n2 = suivant(); if (n2 && !inactif(n2)) n2.click(); }
      for (let i = 0; i < 300; i++) { await pause(150 + Math.random() * 100); const tt = table(); const ap = tt ? donnees(tt).map(txt).join('|') : ''; if (ap && ap !== avant) { ok = true; break; } if (!stop && i % 20 === 19) info(`Page ${page} lue · ${vues.size} personnes · attente de la page ${page + 1}…`); }
    }
    if (!ok) { if (nbPages && page < nbPages) incomplet = `arrêt page ${page} sur ${nbPages} (le portail ne répondait plus)`; break; }
    if (/captcha|je ne suis pas un robot|not a robot|trop de requ[êe]tes|too many requests/i.test(document.body.innerText)) { info('Vérification demandée par le portail : arrêt.'); break; } // jamais de contournement
    const att = Math.round(3000 + Math.random() * 4000 + (page % 15 === 0 ? 8000 + Math.random() * 7000 : 0)); // en millisecondes // 3 à 7 s, et une pause plus longue de temps en temps
    const fin = performance.now() + att; // durée au millième près (ex. 3,256 s), sans arrondi
    for (let r = att; r > 0 && !stop; r = fin - performance.now()) { info(`Page ${page} lue · ${vues.size} personnes · suivante dans ${(r / 1000).toFixed(1).replace('.', ',')} s`); await pause(Math.min(200 + Math.random() * 100, r)); }
    if (stop) break;
    if (page > 3000) break;
  }
  const q = s => '"' + String(s == null ? '' : s).replace(/"/g, '""') + '"';
  const csv = '﻿' + [entetes, ...vues.values()].map(r => r.map(q).join(';')).join('\r\n');
  if (!incomplet && nbPages && page < nbPages && !stop) incomplet = `${page} pages lues sur ${nbPages}`;
  if (stop && nbPages && page < nbPages) incomplet = `interrompu à la page ${page} sur ${nbPages}`;
  const a = document.createElement('a'), d = new Date();
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = 'emargement_' + d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + '_' + String(d.getHours()).padStart(2, '0') + 'h' + String(d.getMinutes()).padStart(2, '0') + (incomplet ? '_INCOMPLET' : '') + '.csv';
  document.body.appendChild(a); a.click(); a.remove();
  info(incomplet ? `⚠ LISTE INCOMPLÈTE (${incomplet}) : ${vues.size} personnes. Fichier téléchargé, mais relance le favori plus tard pour avoir tout le monde.` : `Terminé : ${vues.size} personnes sur ${page} page(s)${nbPages ? ' (toutes les pages)' : ''}. Fichier téléchargé.`);
  box.querySelector('#__re_s').textContent = 'Fermer'; box.querySelector('#__re_s').onclick = () => box.remove();
  window.__recupEmarg = 0;
})();
