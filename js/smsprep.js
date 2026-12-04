/* =========================================================
   SMS préparés : on prépare un lot sur l'ordinateur (textes personnalisés),
   la sauvegarde Dropbox l'emmène sur le téléphone, on envoie un par un depuis le téléphone.
   D.envoisPrep = [{ id, nom, modele, cree, par, items: [{ pid, nom, tel, texte, envoye }] }]
   ========================================================= */
'use strict';
const SmsPrep = {
  lots() { return (D.envoisPrep = D.envoisPrep || []); },
  restants() { return SmsPrep.lots().reduce((n, l) => n + l.items.filter(i => !i.envoye).length, 0); },
  preparer() {
    const st = Comm.st, mo = D.modeles.find(m => m.id === st.mo) || {};
    const items = st.cible.map(p => ({ pid: p.id, nom: P.full(p), tel: phoneIntl(mobileDe(p) || p.telPortable || p.telFixe), texte: Comm.corps(p), envoye: '' })).filter(i => i.tel);
    if (!items.length) return UI.toast('Aucun numéro de portable', 'r');
    const lot = { id: uid(), nom: (mo.nom || 'SMS') + ' – ' + fmtDate(todayISO()), modele: mo.id || '', cat: mo.cat || '', cree: nowISO(), par: ME.id, items };
    SmsPrep.lots().unshift(lot); save(); UI.renderNav(); log('SMS préparés', lot.nom + ' : ' + items.length + ' SMS');
    UI.close();
    UI.modal('SMS préparés pour le téléphone', `<p><b>${items.length + ' SMS'}</b> prêts dans « SMS préparés ».</p>
      <ol class="small"><li>Sur cet ordinateur : <b>sauvegarde sur Dropbox</b> (bouton ci-dessous).</li><li>Sur ton téléphone : ouvre l'application ; elle te propose de <b>reprendre la sauvegarde plus récente</b> : accepte.</li><li>Menu <b>Communication → SMS préparés</b> : un bouton par personne ouvre ta messagerie avec le texte prêt ; il ne reste qu'à appuyer sur Envoyer.</li></ol>
      <p class="small mut">Ne modifie pas les données sur le téléphone avant d'avoir repris la sauvegarde de l'ordinateur.</p>`,
      [{ label: 'Plus tard' }, { label: '☁ Sauvegarder sur Dropbox', onClick: () => { setTimeout(() => Sauv.versDropbox(), 50); } }]);
  },
  lien(i) { return 'sms:' + i.tel + (/iPhone|iPad|Mac/.test(navigator.userAgent) ? '&' : '?') + 'body=' + encodeURIComponent(i.texte); },
  marquer(lid, k, on) {
    const l = SmsPrep.lots().find(x => x.id === lid); if (!l) return; const i = l.items[k]; if (!i) return;
    i.envoye = on ? nowISO() : '';
    const p = on && P.get(i.pid);
    if (p) {
      p.messages = p.messages || []; p.messages.push({ id: uid(), canal: 'sms', sens: 'envoye', date: new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16), de: i.tel, objet: 'SMS préparé : ' + l.nom, contenu: i.texte, par: ME.id });
      if (l.cat === 'elections' && p.vote) p.vote.contacts.push({ id: uid(), date: todayISO(), canal: 'sms', resultat: 'SMS type envoyé : ' + l.nom, par: ME.id });
      P.touch(p);
    }
    save(); UI.renderNav();
  },
  envoyer(lid, k) { SmsPrep.marquer(lid, k, true); setTimeout(() => SmsPrep.page(), 400); },
  /* ---------- modifier un lot : trier par caractéristiques, retirer, déplacer, ajouter ---------- */
  item(p, mo) { return { pid: p.id, nom: P.full(p), tel: phoneIntl(mobileDe(p) || p.telPortable || p.telFixe), texte: Comm.remplir(mo.corps || '', p), envoye: '' }; },
  ajouter(lid, ids) {
    const l = SmsPrep.lots().find(x => x.id === lid); if (!l) return; const mo = D.modeles.find(m => m.id === l.modele) || { corps: (l.items[0] || {}).texte || '' };
    const deja = new Set(l.items.map(i => i.pid)); let n = 0;
    ids.map(P.get).filter(p => p && !deja.has(p.id) && mobileDe(p)).forEach(p => { l.items.push(SmsPrep.item(p, mo)); n++; });
    save(); UI.renderNav(); UI.close(); UI.toast(plural(n, 'destinataire') + ' ajouté(s) au lot', 'g'); App.go('sms-prepares');
  },
  trier(lid) {
    const l = SmsPrep.lots().find(x => x.id === lid); if (!l) return;
    SmsPrep._t = { lid, sel: {} };
    UI.modal('Trier les destinataires du lot', `<p class="small mut" style="margin-top:0">« ${esc(l.nom)} » : seuls les SMS <b>pas encore envoyés</b> sont concernés. Coche des caractéristiques (même logique que « Choisir les destinataires »), puis choisis quoi faire des personnes trouvées.</p><div id="tri_box"></div>`, [{ label: 'Fermer' }], { wide: true, nofocus: true });
    SmsPrep.renderTri();
  },
  _trouves() {
    const t = SmsPrep._t, l = SmsPrep.lots().find(x => x.id === t.lid); if (!l) return [];
    const g = Object.entries(t.sel).filter(([, s]) => s.length); if (!g.length) return [];
    return l.items.filter(i => !i.envoye).filter(i => { const p = P.get(i.pid); return p && g.every(([k, s]) => s.some(v => Dest.test[k](p, v))); });
  },
  renderTri() {
    const box = $('#tri_box'); if (!box) return; const t = SmsPrep._t, l = SmsPrep.lots().find(x => x.id === t.lid);
    const att = l.items.filter(i => !i.envoye).map(i => P.get(i.pid)).filter(Boolean), tr = SmsPrep._trouves();
    const autres = D.modeles.filter(m => m.canal === 'sms' && m.id !== l.modele);
    box.innerHTML = Dest.GROUPES().map(([k, ti, opts]) => { opts = opts.filter(([v]) => att.some(p => Dest.test[k](p, v))); return opts.length ? `<fieldset style="border:1px solid #e3e6ee;border-radius:10px;padding:.4rem .7rem;margin:0 0 .5rem"><legend class="small"><b>${esc(ti)}</b></legend><div style="display:flex;flex-wrap:wrap;gap:.25rem .9rem">${opts.map(([v, lab]) => `<label class="chk" style="white-space:nowrap"><input type="checkbox" ${(t.sel[k] || []).includes(v) ? 'checked' : ''} onchange="(()=>{const s=new Set(SmsPrep._t.sel['${k}']||[]);this.checked?s.add('${esc(v)}'):s.delete('${esc(v)}');SmsPrep._t.sel['${k}']=[...s];SmsPrep.renderTri()})()"> ${esc(lab)} <span class="mut small">(${att.filter(p => Dest.test[k](p, v)).length})</span></label>`).join('')}</div></fieldset>` : ''; }).join('')
      + `<div style="position:sticky;bottom:0;background:#fff;border-top:2px solid #601080;padding:.5rem 0 .2rem"><b>${plural(tr.length, 'personne trouvée', 'personnes trouvées')}</b> sur ${att.length} SMS en attente ${tr.length ? `<span class="small mut">: ${esc(tr.slice(0, 8).map(i => i.nom).join(', '))}${tr.length > 8 ? '…' : ''}</span>` : ''}
        <div style="display:flex;flex-wrap:wrap;gap:.4rem;margin-top:.45rem">
          <button class="btn sm red" ${tr.length ? '' : 'disabled'} onclick="SmsPrep.appliquer('retirer')">Retirer ces ${tr.length} du lot</button>
          <button class="btn sm sec" ${tr.length ? '' : 'disabled'} onclick="SmsPrep.appliquer('garder')">Ne garder qu'eux</button></div>
        <div style="display:flex;flex-wrap:wrap;gap:.4rem;align-items:center;margin-top:.45rem"><span class="small">ou les retirer et leur préparer un autre SMS :</span><select id="tri_mo" style="flex:1 1 200px">${UI.opts(autres.map(m => [m.id, m.nom]), (autres.find(m => /retr/.test(m.id)) || {}).id || '')}</select><button class="btn sm" ${tr.length && autres.length ? '' : 'disabled'} onclick="SmsPrep.appliquer('deplacer')">Préparer ce SMS pour eux</button></div></div>`;
  },
  appliquer(action) {
    const t = SmsPrep._t, l = SmsPrep.lots().find(x => x.id === t.lid), tr = new Set(SmsPrep._trouves()); if (!l || !tr.size) return;
    if (action === 'garder') l.items = l.items.filter(i => i.envoye || tr.has(i));
    else {
      l.items = l.items.filter(i => !tr.has(i));
      if (action === 'deplacer') {
        const mo = D.modeles.find(m => m.id === $('#tri_mo').value); if (!mo) return UI.toast('Choisis un modèle', 'r');
        const items = Array.from(tr).map(i => P.get(i.pid)).filter(Boolean).map(p => SmsPrep.item(p, mo));
        SmsPrep.lots().unshift({ id: uid(), nom: mo.nom + ' – ' + fmtDate(todayISO()), modele: mo.id, cat: mo.cat || '', cree: nowISO(), par: ME.id, items });
      }
    }
    log('SMS préparés modifiés', l.nom + ' : ' + action + ' ' + plural(tr.size, 'personne'));
    save(); UI.renderNav(); UI.close(); UI.toast(action === 'deplacer' ? 'Nouveau lot préparé pour ' + plural(tr.size, 'personne') : 'Lot mis à jour', 'g'); SmsPrep.page();
  },
  retirerUn(lid, k) { const l = SmsPrep.lots().find(x => x.id === lid); if (!l) return; l.items.splice(k, 1); save(); UI.renderNav(); SmsPrep.page(); },
  supprimer(lid) { UI.confirm('Supprimer ce lot de SMS préparés ?', 'Supprimer').then(ok => { if (!ok) return; D.envoisPrep = SmsPrep.lots().filter(l => l.id !== lid); save(); SmsPrep.page(); }); },
  page() {
    const lots = SmsPrep.lots(), mobile = /Android|iPhone|iPad|Mobi/i.test(navigator.userAgent);
    $('#main').innerHTML = `<div class="pagehead"><div><h1>SMS préparés</h1><div class="mut small">${SmsPrep.restants() + ' SMS'} à envoyer</div></div></div>
      ${mobile ? '' : `<div class="alert small">Tu es sur un ordinateur : les SMS s'envoient depuis le <b>téléphone</b>. Sauvegarde sur Dropbox, puis reprends cette sauvegarde sur ton téléphone.</div>`}
      ${lots.map(l => { const n = l.items.filter(i => i.envoye).length; return `<details class="card" ${n < l.items.length ? 'open' : ''}><summary style="cursor:pointer"><b>${esc(l.nom)}</b> <span class="tag ${n === l.items.length ? 'ok' : 'w'}">${n} / ${l.items.length} envoyés</span></summary>
        <div class="small mut" style="margin:.3rem 0">Préparé le ${fmtDT(l.cree)}. Touche « Envoyer » : ta messagerie s'ouvre avec le texte ; appuie sur Envoyer, puis reviens ici pour le suivant.</div>
        ${l.items.map((i, k) => `<div style="display:flex;gap:.5rem;align-items:center;flex-wrap:wrap;padding:.4rem 0;border-top:1px solid #eee;${i.envoye ? 'opacity:.55' : ''}"><div style="flex:1 1 200px;min-width:0"><b>${esc(i.nom)}</b> <span class="small mut nowrap">${esc(i.tel)}</span><div class="small" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(i.texte)}</div></div>
          ${i.envoye ? `<span class="small">✓ ${fmtDT(i.envoye)}</span> <a href="#" class="small" onclick="SmsPrep.marquer('${l.id}',${k},false);SmsPrep.page();return false">annuler</a>` : `<a class="btn sm" href="${esc(SmsPrep.lien(i))}" onclick="SmsPrep.envoyer('${l.id}',${k})">📱 Envoyer</a> <a href="#" class="small mut" title="Retirer du lot" onclick="SmsPrep.retirerUn('${l.id}',${k});return false">✕</a>`}</div>`).join('')}
        <div style="margin-top:.5rem;display:flex;gap:.4rem;flex-wrap:wrap"><button class="btn sm sec" onclick="SmsPrep.trier('${l.id}')">⚙ Trier les destinataires</button><button class="btn sm sec" onclick="Dest.ouvrir('${l.id}')">➕ Ajouter des destinataires</button><button class="btn sm ghost" onclick="SmsPrep.supprimer('${l.id}')">Supprimer le lot</button></div></details>`; }).join('') || '<div class="card mut">Aucun SMS préparé. Pour en préparer : « ✉ Mail / SMS type » → onglet SMS → « Préparer pour le téléphone ».</div>'}`;
  }
};
App.routes['sms-prepares'] = () => SmsPrep.page();
