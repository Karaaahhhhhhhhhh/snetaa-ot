/* =========================================================
   Participants d'une étape d'intervention
   Chaque étape peut nommer les personnes qui y ont pris part : une fiche de l'application
   (adhérent, sympathisant, militant…) ou une personne extérieure, avec son rôle
   (ex. auteur·rice du vocal transcrit, accompagnateur·rice à l'audience…).
   e.participants = [{ id, pid?, nom, role }]
   ========================================================= */
'use strict';
const Part = {
  ROLES: ['Auteur·rice du message (vocal, mail…)', 'Accompagnateur·rice (SNETAA-FO)', 'Militant·e SNETAA-FO', 'Collègue concerné·e', 'Témoin',
    'Représentant·e de l\'administration', 'Chef·fe d\'établissement', 'Inspecteur·rice', 'Médecin', 'Avocat·e', 'Autre syndicat'],
  AUTEUR: 'Auteur·rice du message (vocal, mail…)',
  cur: [],
  lib(p) { return P.full(p) + ' — ' + ([REF.categories[p.categorie], P.etab(p)].filter(Boolean).join(', ') || 'fiche'); },
  zone() {
    const l = (D.personnes || []).filter(p => !p.supprime).slice().sort((a, b) => P.full(a).localeCompare(P.full(b), 'fr'));
    Part._map = new Map(l.map(p => [Part.lib(p), p.id]));
    return `<div class="f"><label>Participants à cette étape</label>
      <div id="pa_l" style="display:flex;flex-wrap:wrap;gap:.3rem;margin-bottom:.35rem"></div>
      <div style="display:flex;flex-wrap:wrap;gap:.35rem;align-items:center">
        <input id="pa_q" list="pa_dl" placeholder="Nom d'un adhérent, d'un militant… ou d'une personne extérieure" style="flex:2 1 240px" onkeydown="if(event.key==='Enter'){event.preventDefault();Part.ajouter()}">
        <datalist id="pa_dl">${l.map(p => `<option value="${esc(Part.lib(p))}">`).join('')}</datalist>
        <select id="pa_r" style="flex:1 1 200px;width:auto" onchange="document.getElementById('pa_rx').style.display=this.value==='__autre'?'':'none'">${Part.ROLES.map(r => `<option>${esc(r)}</option>`).join('')}<option value="__autre">Autre rôle (préciser)…</option></select>
        <input id="pa_rx" placeholder="Préciser le rôle" style="flex:1 1 160px;display:none">
        <button type="button" class="btn sec sm" onclick="Part.ajouter()">+ Ajouter</button></div>
      <div class="small mut" style="margin-top:.25rem">Choisis une fiche dans la liste proposée, ou tape le nom (et la fonction) d'une personne extérieure.</div></div>`;
  },
  armer(init) { Part.cur = (init || []).map(x => Object.assign({}, x)); Part.maj(); },
  maj() {
    const e = $('#pa_l'); if (!e) return;
    e.innerHTML = Part.cur.map((x, i) => `<span class="piece">${x.pid ? '👤' : '🏛'} <b>${esc(x.nom)}</b> <span class="small mut">${esc(x.role || '')}${x.pid ? '' : ' · extérieur'}</span> <button type="button" class="btn ghost sm" title="Retirer" onclick="Part.cur.splice(${i},1);Part.maj()">✕</button></span>`).join('') || '<span class="small mut">Aucun participant indiqué.</span>';
  },
  ajouter() {
    const q = $('#pa_q'), v = (q.value || '').trim(); if (!v) { q.focus(); return; }
    const s = $('#pa_r'), role = s.value === '__autre' ? ($('#pa_rx').value || '').trim() : s.value;
    const pid = (Part._map && Part._map.get(v)) || '';
    const p = pid && P.get(pid);
    if (Part.cur.some(x => (pid && x.pid === pid && x.role === role) || (!pid && x.nom.toLowerCase() === v.toLowerCase() && x.role === role))) { UI.toast('Déjà dans la liste', 'w'); return; }
    Part.cur.push({ id: uid(), pid, nom: p ? P.full(p) : v, role });
    q.value = ''; Part.maj(); q.focus();
  },
  /* après une transcription : rôle « auteur du message » présélectionné, pour indiquer qui l'a envoyé */
  auteurVocal() {
    const s = $('#pa_r'); if (!s || Part.cur.some(x => x.role === Part.AUTEUR)) return;
    s.value = Part.AUTEUR; s.dispatchEvent(new Event('change'));
    const q = $('#pa_q'); if (q) { q.placeholder = 'Qui a envoyé ce vocal ? (adhérent, militant ou personne extérieure)'; }
  },
  /* affichage dans la chronologie du dossier */
  html(l) {
    if (!l || !l.length) return '';
    return `<div class="small" style="margin:.15rem 0">👥 ${l.map(x => {
      const p = x.pid && P.get(x.pid);
      const n = p ? `<a href="#/fiche/${p.id}">${esc(P.full(p))}</a>` : esc(x.nom) + ' <span class="mut">(extérieur)</span>';
      return n + (x.role ? ' <span class="mut">— ' + esc(x.role) + '</span>' : '');
    }).join(' · ')}</div>`;
  },
  texte(l) { return (l || []).map(x => { const p = x.pid && P.get(x.pid); return (p ? P.full(p) : x.nom + ' (extérieur)') + (x.role ? ' — ' + x.role : ''); }).join(' · '); }
};
if (typeof module !== 'undefined') module.exports = Part;
