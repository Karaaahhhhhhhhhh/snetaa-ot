/* =========================================================
   Destinataires : composer une liste de personnes en cochant des catégories
   - dans un même groupe, les cases s'additionnent (OU) ;
   - d'un groupe à l'autre, elles se combinent (ET) ;
   - un groupe sans case cochée ne filtre rien.
   ========================================================= */
'use strict';
const Dest = {
  sel: {}, exclus: new Set(), ouvert: false,
  GROUPES() {
    const deps = Array.from(new Set(P.visibles().map(P.dep).filter(Boolean))).sort();
    return [
      ['profil', 'Profil', [['ajour', 'Adhérents à jour'], ['retard', 'Cotisations à relancer'], ['ancien', 'Anciens adhérents'], ['inconnu', 'Cotisation inconnue'], ['sympathisant', 'Sympathisants'], ['contact', 'Contacts'], ['externe', 'Membres extérieurs']]],
      ['situation', 'Situation', [['actif', 'En activité'], ['RETR', 'Retraités']]],
      ['mandat', 'Responsabilités', [['S1', 'Délégués S1'], ['S2', 'Secrétaires départementaux S2'], ['S3', 'Bureau académique (S3, trésorerie…)'], ['aucun', 'Sans mandat']]],
      ['dep', 'Département', deps.map(d => [d, d + ' ' + (REF.departements[d] || '')])],
      ['vote', 'Élections', [['avote', 'Ont déjà voté'], ['pasvote', 'N\'ont pas encore voté'], ...REF.intentions.filter(i => i[0]).map(i => ['int_' + i[0], i[1]]), ['int_', 'Intention non renseignée']]],
      ['joint', 'Joignables par', [['perso', 'Mail personnel'], ['acad', 'Mail académique seulement'], ['port', 'Téléphone portable'], ['injoignable', 'Ni mail ni portable']]]
    ];
  },
  test: {
    profil(p, v) { return ['sympathisant', 'contact', 'externe'].includes(v) ? p.categorie === v : p.categorie === 'adherent' && P.cotis(p) === v; },
    situation(p, v) { return v === 'RETR' ? p.statut === 'RETR' : p.statut !== 'RETR'; },
    mandat(p, v) { const l = Mandats.de(p).map(m => m.type); return v === 'aucun' ? !l.length : v === 'S3' ? l.some(t => /^(S3|BUR|TRES|REP)/.test(t)) : l.some(t => t.startsWith(v)); },
    dep(p, v) { return P.dep(p) === v; },
    vote(p, v) { const vo = p.vote || {}; return v === 'avote' ? !!vo.aVote : v === 'pasvote' ? !vo.aVote && p.statut !== 'RETR' : v.startsWith('int_') ? (vo.intention || '') === v.slice(4) : false; },
    joint(p, v) { const port = !!(p.telPortable || isMobile(p.telFixe)); return v === 'perso' ? !!Mails.perso(p) : v === 'acad' ? Mails.type(p) === 'acad' : v === 'port' ? port : !Mails.toutes(p).length && !port; }
  },
  liste() {
    const g = Object.entries(Dest.sel).filter(([, s]) => s && s.length);
    return P.visibles().filter(p => !p.archive && g.every(([k, s]) => s.some(v => Dest.test[k](p, v))));
  },
  charger() { try { const o = JSON.parse(localStorage.getItem('snetaa-dest') || '{}'); Dest.sel = o && typeof o === 'object' ? o : {}; } catch (e) { Dest.sel = {}; } },
  garder() { try { localStorage.setItem('snetaa-dest', JSON.stringify(Dest.sel)); } catch (e) { } },
  bascule(k, v, on) { const s = new Set(Dest.sel[k] || []); on ? s.add(v) : s.delete(v); Dest.sel[k] = Array.from(s); Dest.garder(); Dest.render(); },
  toutDecocher() { Dest.sel = {}; Dest.exclus = new Set(); Dest.garder(); Dest.render(); },
  ouvrir(lot) {
    if (!can('com.envoyer')) return UI.toast('Droit d\'envoi requis', 'r');
    Dest.charger(); Dest.exclus = new Set(); Dest.ouvert = true; Dest.lot = lot || null;
    UI.modal(lot ? 'Ajouter des destinataires au lot' : 'Choisir les destinataires', '<div id="dest_box"></div>', [{ label: 'Fermer' }], { wide: true, nofocus: true });
    Dest.render();
  },
  render() {
    const box = $('#dest_box'); if (!box) return;
    const l = Dest.liste(), ret = l.filter(p => !Dest.exclus.has(p.id));
    const nMail = ret.filter(p => Mails.perso(p) && !p.emailInvalide).length, nSms = ret.filter(p => p.telPortable || isMobile(p.telFixe)).length;
    const nb = k => (Dest.sel[k] || []).length;
    box.innerHTML = `<p class="small mut" style="margin-top:0">Coche les catégories voulues. Dans un même bloc, les cases <b>s'ajoutent</b> ; entre deux blocs, elles <b>se combinent</b> (ex. « Adhérents à jour » + « Anciens adhérents » et « 18 » = les adhérents à jour ou anciens du Cher). Un bloc sans case cochée ne filtre rien.</p>
      ${Dest.GROUPES().map(([k, t, opts]) => opts.length ? `<fieldset style="border:1px solid #e3e6ee;border-radius:10px;padding:.4rem .7rem;margin:0 0 .5rem"><legend class="small" style="padding:0 .3rem"><b>${esc(t)}</b>${nb(k) ? ` <a href="#" onclick="Dest.sel['${k}']=[];Dest.garder();Dest.render();return false" class="small">(tout décocher)</a>` : ''}</legend>
        <div style="display:flex;flex-wrap:wrap;gap:.25rem .9rem">${opts.map(([v, lab]) => { const on = (Dest.sel[k] || []).includes(v), n = P.visibles().filter(p => !p.archive && Dest.test[k](p, v)).length; return `<label class="chk" style="white-space:nowrap"><input type="checkbox" ${on ? 'checked' : ''} onchange="Dest.bascule('${k}','${esc(v)}',this.checked)"> ${esc(lab)} <span class="mut small">(${n})</span></label>`; }).join('')}</div></fieldset>` : '').join('')}
      <div style="position:sticky;bottom:0;background:#fff;border-top:2px solid #601080;padding:.5rem 0 .2rem;margin-top:.4rem">
        <div style="display:flex;flex-wrap:wrap;gap:.5rem;align-items:center"><b style="font-size:1.05rem">${plural(ret.length, 'destinataire')}</b>${Dest.exclus.size ? `<span class="small mut">(${Dest.exclus.size} retiré·s à la main)</span>` : ''}
          <span class="small">✉ ${nMail} par mail personnel · 📱 ${nSms} par SMS</span>
          <span style="flex:1"></span><a href="#" class="small" onclick="Dest.toutDecocher();return false">Tout décocher</a></div>
        <div style="display:flex;flex-wrap:wrap;gap:.4rem;margin-top:.4rem">${Dest.lot ? `<button class="btn" ${nSms ? '' : 'disabled'} onclick="SmsPrep.ajouter('${Dest.lot}', Dest.liste().filter(p=>!Dest.exclus.has(p.id)).map(p=>p.id))">➕ Ajouter au lot (${nSms} avec portable)</button>` : `<button class="btn" ${nMail ? '' : 'disabled'} onclick="Dest.envoyer('mail')">✉ Mail type (${nMail})</button><button class="btn" ${nSms ? '' : 'disabled'} onclick="Dest.envoyer('sms')">📱 SMS type (${nSms})</button>`}</div>
        <details style="margin-top:.4rem"><summary class="small" style="cursor:pointer">Voir la liste et retirer des personnes une à une</summary>
          <div style="max-height:35vh;overflow:auto;margin-top:.3rem">${l.slice().sort((a, b) => P.full(a).localeCompare(P.full(b), 'fr')).map(p => `<label class="chk" style="display:block;padding:.1rem 0"><input type="checkbox" ${Dest.exclus.has(p.id) ? '' : 'checked'} onchange="this.checked?Dest.exclus.delete('${p.id}'):Dest.exclus.add('${p.id}');Dest.render()"> ${esc(P.full(p))} <span class="small mut">${esc([P.dep(p), P.etab(p)].filter(Boolean).join(' · '))}</span></label>`).join('') || '<p class="mut small">Personne ne correspond.</p>'}</div></details></div>`;
  },
  envoyer(canal) {
    const ids = Dest.liste().filter(p => !Dest.exclus.has(p.id)).map(p => p.id);
    if (!ids.length) return UI.toast('Aucun destinataire', 'r');
    UI.close(); setTimeout(() => Comm.envoyerSelection(ids, canal), 50);
  }
};
