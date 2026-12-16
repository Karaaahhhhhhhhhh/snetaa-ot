/* =========================================================
   Pièces justificatives du dossier d'un collègue
   Documents datés (arrêté, courrier, compte rendu de rendez-vous de carrière, contrat…)
   rangés sur la fiche, avec leur propre date (qui peut précéder la première sollicitation),
   rattachés ou non à une intervention. Ils ne créent ni intervention ni étape :
   ils n'ouvrent aucun suivi et ne modifient ni le statut ni la chronologie des échanges.
   p.piecesDossier = [{ id, date, nature, titre, iid?, fichiers:[pièce], ajoutLe, auteur }]
   ========================================================= */
'use strict';
const PDoss = {
  NATURES: ['Arrêté / décision', 'Notification', 'Courrier de l\'administration', 'Courrier ou mail du collègue', 'Mail', 'Convocation',
    'Compte rendu (rendez-vous de carrière, inspection…)', 'Contrat / avenant', 'Bulletin de salaire', 'Attestation', 'Certificat / arrêt de travail', 'Relevé / état de services', 'Autre'],
  l(p) { return (p.piecesDossier || []).slice().sort((a, b) => (a.date || '') < (b.date || '') ? 1 : -1); },
  deInterv(p, iid) { return PDoss.l(p).filter(x => x.iid === iid); },
  ligne(p, x, mod, court) {
    const iv = x.iid && (p.interventions || []).find(i => i.id === x.iid);
    return `<div class="it"><b>${fmtDate(x.date)} — ${esc(x.nature || 'Pièce')}</b>${x.titre ? ' : ' + esc(x.titre) : ''}${!court && iv ? ` <span class="tag" title="Rattachée à l'intervention">${esc(iv.objet || iv.type || 'Intervention')}</span>` : ''}
      ${mod ? ` <button class="btn sm ghost noprint" onclick="PDoss.editer('${p.id}','${x.id}')">Modifier</button>` : ''}
      <div class="small mut">Ajoutée le ${fmtDate((x.ajoutLe || '').slice(0, 10))}${x.auteur ? ' par ' + esc(userName(x.auteur)) : ''}</div>${Pieces.html(x.fichiers)}</div>`;
  },
  bloc(p) {
    const l = PDoss.l(p), mod = can('adh.modifier');
    if (!l.length && !mod) return '';
    return `<div class="card"><div style="display:flex;flex-wrap:wrap;gap:.4rem;align-items:center"><h3 style="margin:0;flex:1">📁 Pièces justificatives (${l.length})</h3>${mod ? `<button class="btn sm sec" onclick="PDoss.editer('${p.id}')">+ Ajouter une pièce</button>` : ''}</div>
      <div class="small mut" style="margin:.2rem 0 .4rem">Documents du dossier, classés par leur date (même antérieure au premier contact). Les ajouter n'ouvre aucune intervention.</div>
      ${l.length ? `<div class="timeline">${l.map(x => PDoss.ligne(p, x, mod)).join('')}</div>` : '<p class="mut small">Aucune pièce.</p>'}</div>`;
  },
  /* dans une intervention : les pièces qui lui sont rattachées */
  dansInterv(p, i) {
    const l = PDoss.deInterv(p, i.id); if (!l.length) return '';
    return `<div style="margin:.5rem 0"><b class="small">📁 Pièces justificatives rattachées (${l.length})</b><div class="timeline">${l.map(x => PDoss.ligne(p, x, false, true)).join('')}</div></div>`;
  },
  editer(pid, id, iid) {
    const p = P.get(pid); p.piecesDossier = p.piecesDossier || [];
    const x = id ? p.piecesDossier.find(y => y.id === id) : { date: '', nature: PDoss.NATURES[0], titre: '', iid: iid || '', fichiers: [] };
    const std = PDoss.NATURES.includes(x.nature);
    const ivs = (p.interventions || []).slice().sort((a, b) => (a.date || '') < (b.date || '') ? 1 : -1);
    UI.modal(id ? 'Modifier la pièce justificative' : 'Ajouter une pièce justificative', `
      <div class="frow"><div class="f"><label>Date de la pièce</label><input type="date" id="pd_d" value="${esc(x.date || '')}" max="${todayISO()}"></div>
        <div class="f" style="flex:2"><label>Nature</label><select id="pd_n" onchange="document.getElementById('pd_nx').style.display=this.value==='Autre'?'':'none'">${PDoss.NATURES.map(n => `<option${(std ? n === x.nature : n === 'Autre') ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>
          <input id="pd_nx" placeholder="Préciser la nature" value="${std ? '' : esc(x.nature || '')}" style="margin-top:.3rem;${std && x.nature !== 'Autre' ? 'display:none' : ''}"></div></div>
      <div class="f"><label>Ce que c'est</label><input id="pd_t" value="${esc(x.titre || '')}" placeholder="ex. Arrêté de refus de temps partiel signé par la DPE"></div>
      <div class="f"><label>Intervention liée (facultatif)</label><select id="pd_i"><option value="">— Aucune (pièce du dossier général)</option>${ivs.map(i => `<option value="${i.id}"${i.id === x.iid ? ' selected' : ''}>${esc((i.objet || i.type || 'Intervention') + ' — ' + fmtDate(i.date))}</option>`).join('')}</select></div>
      ${Pieces.zone()}
      <p class="small mut">La date est celle du document lui-même, pas celle de son ajout. L'ajout ne crée ni intervention ni étape.</p>`,
      [...(id ? [{ label: 'Supprimer la pièce', cls: 'red', onClick: () => { if (!confirm('Supprimer définitivement cette pièce du dossier ?')) return false; p.piecesDossier = p.piecesDossier.filter(y => y.id !== id); P.touch(p); log('Pièce justificative supprimée', P.full(p) + ' — ' + (x.titre || x.nature)); App.route(); } }] : []),
       { label: 'Annuler' },
       { label: 'Enregistrer', onClick: m => {
        const d = $('#pd_d', m).value; if (!d) { UI.toast('Indique la date de la pièce', 'r'); return false; }
        if (!Pieces.cur.length) { UI.toast('Joins le document (fichier, capture ou mail)', 'r'); return false; }
        const n = $('#pd_n', m).value === 'Autre' ? ($('#pd_nx', m).value.trim() || 'Autre') : $('#pd_n', m).value;
        Object.assign(x, { date: d, nature: n, titre: $('#pd_t', m).value.trim(), iid: $('#pd_i', m).value, fichiers: Pieces.cur });
        if (!id) { x.id = uid(); x.ajoutLe = nowISO(); x.auteur = ME.id; p.piecesDossier.push(x); }
        Pieces.cur = []; P.touch(p); log(id ? 'Pièce justificative modifiée' : 'Pièce justificative ajoutée', P.full(p) + ' — ' + n + (x.titre ? ' : ' + x.titre : '') + ' (' + fmtDate(d) + ')'); App.route();
      } }], { wide: true });
    Pieces.armer($('#modal'), x.fichiers);
  }
};
if (typeof module !== 'undefined') module.exports = PDoss;
