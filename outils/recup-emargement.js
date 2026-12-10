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
  const selPage = [...document.querySelectorAll('select')].find(x => x.options.length > 1 && [...x.options].every((o, i) => +o.text.trim() === i + 1) && (() => { let e = x; for (let i = 0; i < 4 && e; i++, e = e.parentElement) if (/Pages?\s*:/i.test(e.innerText || '')) return true; return false; })());
  const attendreChangement = async av => { for (let i = 0; i < 300; i++) { await pause(200); const tt = table(); if (tt && donnees(tt).map(txt).join('|') !== av) return true; } return false; };
  const contenu = () => (table() ? donnees(table()).map(txt).join('|') : '');
  /* nombre de lignes par page : le plus grand proposé (moins de pages = plus rapide et plus sûr) */
  const selTaille = [...document.querySelectorAll('select')].find(x => x !== selPage && x.options.length > 1 && x.options.length <= 10 && [...x.options].every(o => [5, 10, 15, 20, 25, 30, 40, 50, 75, 100, 150, 200, 250, 500, 1000].includes(+o.text.trim())) && Math.max(...[...x.options].map(o => +o.text.trim())) >= 25);
  if (selTaille) { let mi = 0; [...selTaille.options].forEach((o, i) => { if (+o.text.trim() > +selTaille.options[mi].text.trim()) mi = i; }); if (selTaille.selectedIndex !== mi) { info('Affichage du maximum de lignes par page…'); const av = contenu(); selTaille.selectedIndex = mi; selTaille.dispatchEvent(new Event('change', { bubbles: true })); await attendreChangement(av); } }
  /* page de départ : page 1, ou reprise là où une lecture précédente s'est arrêtée */
  const selP = () => [...document.querySelectorAll('select')].find(x => x.options.length > 1 && [...x.options].every((o, i) => +o.text.trim() === i + 1) && (() => { let e = x; for (let i = 0; i < 4 && e; i++, e = e.parentElement) if (/Pages?\s*:/i.test(e.innerText || '')) return true; return false; })());
  let sp = selP(); const suite = window.__recupSuite || 0;
  if (sp && suite > 1 && suite <= sp.options.length && confirm('La lecture précédente s\'est arrêtée avant la fin. Reprendre à la page ' + suite + ' sur ' + sp.options.length + ' ?\n(OK = reprendre, Annuler = tout relire depuis la page 1)')) {
    info('Aller à la page ' + suite + '…'); const av = contenu(); sp.selectedIndex = suite - 1; sp.dispatchEvent(new Event('change', { bubbles: true })); await attendreChangement(av);
  } else if (sp && sp.selectedIndex > 0) {
    info('Retour à la page 1…'); const av = contenu(); sp.selectedIndex = 0; sp.dispatchEvent(new Event('change', { bubbles: true })); await attendreChangement(av);
  }
  sp = selP(); const pageDebut = sp ? sp.selectedIndex + 1 : 1;
  const t0 = table(); if (!t0) { box.remove(); window.__recupEmarg = 0; alert('Aucun tableau « Nom / Prénom » trouvé. Lance d\'abord la recherche (case « Emargé » cochée), attends l\'affichage du tableau, puis reclique sur le favori.'); return; }
  let entetes = null; const vues = new Map(); let page = 0; let incomplet = '';
  const nbPages = sp ? sp.options.length : 0; const derniere = () => pageDebut + page - 1;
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
    for (let i = 0; i < 400; i++) { await pause(150 + Math.random() * 100); const tt = table(); const ap = tt ? donnees(tt).map(txt).join('|') : ''; if (ap && ap !== avant) { ok = true; break; } if (stop) break; if (i % 20 === 19) info(`Page ${derniere()} lue · ${vues.size} personnes · le portail est lent, attente de la page ${derniere() + 1}…`); }
    if (!ok) { if (nbPages && derniere() < nbPages) incomplet = `arrêt page ${derniere()} sur ${nbPages} (le portail ne répondait plus)`; break; }
    if (/captcha|je ne suis pas un robot|not a robot|trop de requ[êe]tes|too many requests/i.test(document.body.innerText)) { info('Vérification demandée par le portail : arrêt.'); break; } // jamais de contournement
    const att = Math.round(3000 + Math.random() * 4000 + (page % 15 === 0 ? 8000 + Math.random() * 7000 : 0)); // en millisecondes // 3 à 7 s, et une pause plus longue de temps en temps
    const fin = performance.now() + att; // durée au millième près (ex. 3,256 s), sans arrondi
    for (let r = att; r > 0 && !stop; r = fin - performance.now()) { info(`Page ${page} lue · ${vues.size} personnes · suivante dans ${(r / 1000).toFixed(1).replace('.', ',')} s`); await pause(Math.min(200 + Math.random() * 100, r)); }
    if (stop) break;
    if (page > 3000) break;
  }
  const q = s => '"' + String(s == null ? '' : s).replace(/"/g, '""') + '"';
  const csv = '﻿' + [entetes, ...vues.values()].map(r => r.map(q).join(';')).join('\r\n');
  if (!incomplet && nbPages && derniere() < nbPages && !stop) incomplet = `lu jusqu'à la page ${derniere()} sur ${nbPages}`;
  if (stop && nbPages && derniere() < nbPages) incomplet = `interrompu à la page ${derniere()} sur ${nbPages}`;
  window.__recupSuite = incomplet ? derniere() + 1 : 0;
  const a = document.createElement('a'), d = new Date();
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = 'emargement_' + d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + '_' + String(d.getHours()).padStart(2, '0') + 'h' + String(d.getMinutes()).padStart(2, '0') + (pageDebut > 1 || incomplet ? '_p' + pageDebut + '-' + derniere() : '') + (incomplet ? '_INCOMPLET' : '') + '.csv';
  document.body.appendChild(a); a.click(); a.remove();
  info(incomplet ? `⚠ LISTE INCOMPLÈTE (${incomplet}) : ${vues.size} personnes. Fichier téléchargé. Reclique sur le favori : il proposera de reprendre à la page ${derniere() + 1}, puis importe les deux fichiers ensemble.` : `Terminé : ${vues.size} lignes, pages ${pageDebut} à ${derniere()}${nbPages ? ' sur ' + nbPages + (pageDebut === 1 ? ' (liste complète)' : ' (fin de la liste)') : ''}. Fichier téléchargé.`);
  box.querySelector('#__re_s').textContent = 'Fermer'; box.querySelector('#__re_s').onclick = () => box.remove();
  window.__recupEmarg = 0;
})();
