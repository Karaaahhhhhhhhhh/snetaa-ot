/* Récupération de la liste d'émargement affichée sur le portail du bureau de vote :
   lit le tableau à l'écran, passe aux pages suivantes (comme un clic sur la flèche),
   puis télécharge un fichier CSV à importer dans l'application (« Qui a voté ? »).
   Rien n'est envoyé ailleurs : tout se passe dans ton navigateur. */
(async () => {
  if (window.__recupEmarg) { alert('La récupération est déjà en cours.'); return; }
  window.__recupEmarg = 1;
  const pause = ms => new Promise(r => setTimeout(r, ms));
  const txt = c => (c.innerText || c.textContent || '').replace(/\s+/g, ' ').trim();
  const table = () => [...document.querySelectorAll('table, [role=table], [role=grid]')].filter(t => /\bNom\b/i.test(t.innerText) && /Pr[ée]nom/i.test(t.innerText) && !t.querySelector('table')).sort((x, y) => y.querySelectorAll('tr').length - x.querySelectorAll('tr').length)[0];
  const lignes = t => [...t.querySelectorAll('tr, [role=row]')].filter(r => !r.querySelector('input, select, textarea'));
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
  const t0 = table(); if (!t0) { box.remove(); window.__recupEmarg = 0; alert('Aucun tableau « Nom / Prénom » trouvé. Lance d\'abord la recherche (case « Emargé » cochée), attends l\'affichage du tableau, puis reclique sur le favori.'); return; }
  let entetes = null; const vues = new Map(); let page = 0;
  while (true) {
    page++;
    const t = table(); if (!t) break;
    const ls = lignes(t);
    if (!entetes) { const h = ls.find(r => r.querySelector('th')) || ls[0]; entetes = [...h.querySelectorAll('th, td, [role=columnheader]')].map(txt); }
    ls.forEach(r => { if (r.querySelector('th')) return; const v = [...r.querySelectorAll('td, [role=cell], [role=gridcell]')].map(txt); if (v.filter(Boolean).length >= 2) vues.set(v.join('\u0001'), v); });
    info(`Page ${page} lue · ${vues.size} personnes`);
    if (stop) break;
    const n = suivant(); if (!n || inactif(n)) break;
    const avant = ls.filter(r => !r.querySelector('th')).map(txt).join('|');
    n.click();
    let ok = false; for (let i = 0; i < 40; i++) { await pause(250); const tt = table(); const ap = tt ? lignes(tt).filter(r => !r.querySelector('th')).map(txt).join('|') : ''; if (ap && ap !== avant) { ok = true; break; } }
    if (!ok) break;           // la page ne change plus : c'était la dernière
    if (/captcha|je ne suis pas un robot|not a robot|trop de requ[êe]tes|too many requests/i.test(document.body.innerText)) { info('Vérification demandée par le portail : arrêt.'); break; } // jamais de contournement
    const att = 3000 + Math.random() * 4000 + (page % 15 === 0 ? 8000 + Math.random() * 7000 : 0); // 3 à 7 s, et une pause plus longue de temps en temps
    for (let w = att; w > 0 && !stop; w -= 250) { info(`Page ${page} lue · ${vues.size} personnes · suivante dans ${Math.ceil(w / 1000)} s`); await pause(250); }
    if (stop) break;
    if (page > 3000) break;
  }
  const q = s => '"' + String(s == null ? '' : s).replace(/"/g, '""') + '"';
  const csv = '﻿' + [entetes, ...vues.values()].map(r => r.map(q).join(';')).join('\r\n');
  const a = document.createElement('a'), d = new Date();
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = 'emargement_' + d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + '_' + String(d.getHours()).padStart(2, '0') + 'h' + String(d.getMinutes()).padStart(2, '0') + '.csv';
  document.body.appendChild(a); a.click(); a.remove();
  info(`Terminé : ${vues.size} personnes sur ${page} page(s). Fichier téléchargé.`);
  box.querySelector('#__re_s').textContent = 'Fermer'; box.querySelector('#__re_s').onclick = () => box.remove();
  window.__recupEmarg = 0;
})();
