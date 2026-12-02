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
    const items = st.cible.map(p => ({ pid: p.id, nom: P.full(p), tel: phoneIntl(p.telPortable || p.telFixe), texte: Comm.corps(p), envoye: '' })).filter(i => i.tel);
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
  supprimer(lid) { UI.confirm('Supprimer ce lot de SMS préparés ?', 'Supprimer').then(ok => { if (!ok) return; D.envoisPrep = SmsPrep.lots().filter(l => l.id !== lid); save(); SmsPrep.page(); }); },
  page() {
    const lots = SmsPrep.lots(), mobile = /Android|iPhone|iPad|Mobi/i.test(navigator.userAgent);
    $('#main').innerHTML = `<div class="pagehead"><div><h1>SMS préparés</h1><div class="mut small">${SmsPrep.restants() + ' SMS'} à envoyer</div></div></div>
      ${mobile ? '' : `<div class="alert small">Tu es sur un ordinateur : les SMS s'envoient depuis le <b>téléphone</b>. Sauvegarde sur Dropbox, puis reprends cette sauvegarde sur ton téléphone.</div>`}
      ${lots.map(l => { const n = l.items.filter(i => i.envoye).length; return `<details class="card" ${n < l.items.length ? 'open' : ''}><summary style="cursor:pointer"><b>${esc(l.nom)}</b> <span class="tag ${n === l.items.length ? 'ok' : 'w'}">${n} / ${l.items.length} envoyés</span></summary>
        <div class="small mut" style="margin:.3rem 0">Préparé le ${fmtDT(l.cree)}. Touche « Envoyer » : ta messagerie s'ouvre avec le texte ; appuie sur Envoyer, puis reviens ici pour le suivant.</div>
        ${l.items.map((i, k) => `<div style="display:flex;gap:.5rem;align-items:center;flex-wrap:wrap;padding:.4rem 0;border-top:1px solid #eee;${i.envoye ? 'opacity:.55' : ''}"><div style="flex:1 1 200px;min-width:0"><b>${esc(i.nom)}</b> <span class="small mut nowrap">${esc(i.tel)}</span><div class="small" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(i.texte)}</div></div>
          ${i.envoye ? `<span class="small">✓ ${fmtDT(i.envoye)}</span> <a href="#" class="small" onclick="SmsPrep.marquer('${l.id}',${k},false);SmsPrep.page();return false">annuler</a>` : `<a class="btn sm" href="${esc(SmsPrep.lien(i))}" onclick="SmsPrep.envoyer('${l.id}',${k})">📱 Envoyer</a>`}</div>`).join('')}
        <div style="margin-top:.5rem"><button class="btn sm ghost" onclick="SmsPrep.supprimer('${l.id}')">Supprimer le lot</button></div></details>`; }).join('') || '<div class="card mut">Aucun SMS préparé. Pour en préparer : « ✉ Mail / SMS type » → onglet SMS → « Préparer pour le téléphone ».</div>'}`;
  }
};
App.routes['sms-prepares'] = () => SmsPrep.page();
