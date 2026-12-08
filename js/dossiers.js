/* ---------- Import d'un dossier de conseil syndical (préparé avec Claude) ----------
   Format texte (un ou plusieurs dossiers par fichier) :
     === DOSSIER ===
     ref: 2026-12-08-dupont-temps-partiel     (identifiant stable : réimporter = mettre à jour)
     nom: DUPONT
     prenom: Marie
     mail: marie.dupont@exemple.fr
     telephone: 06 12 34 56 78
     etablissement: Lycée Henri-Brisson, Vierzon
     categorie: adherent | sympathisant | contact   (seulement si la fiche doit être créée)
     objet: Refus de temps partiel
     type: Temps partiel / disponibilité          (liste REF.typesIntervention, sinon « Autre »)
     canal: tel | mail | sms | wa | visite | courrier | reunion | autre
     date: 2026-12-08
     suivi: en cours | clôturée
     --- ÉTAPE | 2026-12-08 | Demande du collègue
     texte de l'étape…
     --- ÉTAPE | 2026-12-09 | Réponse apportée
     …
     === FIN ===
   Accepte aussi le JSON {"type":"snetaa-dossier","version":1,"dossiers":[{ref,nom,…,etapes:[{date,quoi,texte}]}]}. */
const DossImp = {
  CHAMPS: { ref: 'ref', id: 'ref', reference: 'ref', nom: 'nom', prenom: 'prenom', mail: 'mail', email: 'mail', courriel: 'mail', telephone: 'tel', tel: 'tel', portable: 'tel', etablissement: 'etab', etab: 'etab', categorie: 'categorie', objet: 'objet', type: 'type', canal: 'canal', date: 'date', suivi: 'suivi', statut: 'suivi', discipline: 'discipline' },
  dateISO(v) { const s = String(v || '').trim(); if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s; const m = s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})$/); if (m) return (m[3].length === 2 ? '20' + m[3] : m[3]) + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0'); return ''; },
  lire(txt) {
    txt = String(txt || '').replace(/^﻿/, '').replace(/\r\n?/g, '\n').trim();
    if (/^[\[{]/.test(txt)) {
      const o = jsonSur(txt), l = Array.isArray(o) ? o : (o.dossiers || [o]);
      return l.map(d => { const r = {}; Object.keys(d || {}).forEach(k => { const c = DossImp.CHAMPS[norm(k).replace(/ /g, '')]; if (c) r[c] = String(d[k] == null ? '' : d[k]).trim(); }); r.etapes = (d.etapes || []).map(e => ({ date: DossImp.dateISO(e.date), quoi: String(e.quoi || e.titre || 'Étape').trim(), texte: String(e.texte || '').trim() })); return r; });
    }
    const l = [];
    txt.split(/^={3,}\s*DOSSIER\s*={3,}\s*$/mi).slice(1).forEach(bloc => {
      bloc = bloc.split(/^={3,}\s*FIN\s*={3,}\s*$/mi)[0];
      const morceaux = bloc.split(/^-{3,}\s*[ÉE]TAPE\b/mi), d = { etapes: [] };
      morceaux[0].split('\n').forEach(li => { const r = li.match(/^\s*([A-Za-zÀ-ÿ -]+?)\s*:\s*(.*)$/); if (r) { const c = DossImp.CHAMPS[norm(r[1]).replace(/ /g, '')]; if (c) d[c] = r[2].trim(); } });
      morceaux.slice(1).forEach(m => {
        const nl = m.indexOf('\n'), tete = (nl < 0 ? m : m.slice(0, nl)).replace(/-{3,}\s*$/, ''), texte = nl < 0 ? '' : m.slice(nl + 1).replace(/\s+$/, '').replace(/^\n+/, '');
        const parts = tete.split('|').map(s => s.trim()).filter(Boolean);
        const date = DossImp.dateISO(parts[0]);
        d.etapes.push({ date, quoi: (date ? parts.slice(1) : parts).join(' – ') || 'Étape', texte });
      });
      l.push(d);
    });
    return l;
  },
  normaliser(d) {
    const ty = REF.typesIntervention.find(t => norm(t) === norm(d.type)) || REF.typesIntervention.find(t => d.type && norm(t).includes(norm(d.type))) || 'Autre';
    const ca = (REF.canaux.find(c => norm(c[0]) === norm(d.canal) || norm(c[1]) === norm(d.canal) || (d.canal && norm(c[1]).startsWith(norm(d.canal)))) || ['autre'])[0];
    const etapes = (d.etapes || []).filter(e => e.texte || e.quoi);
    const date = DossImp.dateISO(d.date) || (etapes.map(e => e.date).filter(Boolean).sort()[0]) || todayISO();
    etapes.forEach(e => { if (!e.date) e.date = date; });
    const ref = norm(d.ref || [date, d.nom, d.prenom, d.objet].join(' ')).replace(/ /g, '-').slice(0, 70) || uid();
    const cat = REF.categories[norm(d.categorie)] && norm(d.categorie) !== 'externe' ? norm(d.categorie) : 'sympathisant';
    const clo = d.suivi ? /cl[oô]tur|termin|ferm|r[eé]gl/i.test(d.suivi) : etapes.some(e => /^cl[oô]ture/i.test(e.quoi));
    return { ref, nom: String(d.nom || '').trim(), prenom: String(d.prenom || '').trim(), mail: normEmail(d.mail), tel: normPhone(d.tel), etab: String(d.etab || '').trim(), discipline: String(d.discipline || '').trim(), categorie: cat, objet: String(d.objet || '').trim(), type: ty, canal: ca, date, suivi: clo ? 'clôturée' : 'en cours', etapes };
  },
  /* empreinte d'une étape : réimporter le même fichier ne crée pas de doublon */
  emp(e) { let h = 5381; const s = (e.date || '') + '|' + norm(e.quoi) + '|' + norm(e.texte); for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return 'de' + h.toString(36); },
  iid(d) { return ('dc_' + d.ref).replace(/[^A-Za-z0-9_.:-]/g, '-').slice(0, 80); },
  /* fiches candidates : mail, téléphone, puis nom + prénom (nom de naissance et anciens noms compris) */
  candidats(d) {
    const vis = P.visibles(), sc = new Map(), pq = new Map(), add = (p, n, r) => { sc.set(p, (sc.get(p) || 0) + n); pq.set(p, (pq.get(p) || []).concat(r)); };
    const t9 = String(d.tel || '').replace(/\D/g, '').slice(-9), nn = norm(d.nom), np = norm(d.prenom).split(' ')[0];
    vis.forEach(p => {
      if (p.categorie === 'externe') return;
      if (d.mail && Mails.toutes(p).some(m => normEmail(m) === d.mail)) add(p, 10, 'même mail');
      if (t9.length === 9 && telsDe(p).some(t => t.n.replace(/\D/g, '').slice(-9) === t9)) add(p, 8, 'même téléphone');
      if (nn) {
        const noms = [p.nom, p.nomNaissance, ...(p.nomsAutres || [])].map(norm).filter(Boolean), pr = norm(p.prenom);
        if (noms.includes(nn) && np && (pr === norm(d.prenom) || pr.split(' ')[0] === np)) add(p, 6, 'même nom et prénom');
        else if (noms.includes(nn) && !np) add(p, 3, 'même nom');
      }
    });
    return Array.from(sc.entries()).sort((a, b) => b[1] - a[1]).map(([p, s]) => ({ p, s, r: pq.get(p).join(', ') }));
  },
  /* page « Importer un dossier » */
  async ouvrir(pid) {
    if (!can('adh.modifier')) return UI.toast('Droit « Modifier les fiches » nécessaire', 'r');
    const r = await UI.modal('Importer un dossier de conseil', `<p class="small">Choisis le fichier <code>dossier_….txt</code> préparé avec Claude <b>ou</b> colle son texte. Le dossier s'ajoute aux <b>Interventions</b> de la fiche du collègue (onglet Historique). Réimporter un dossier déjà importé (même <code>ref</code>) le <b>met à jour</b> : seules les nouvelles étapes sont ajoutées.</p>
      <p><button class="btn sec" onclick="pickFile('.txt,.json,.md').then(f=>f&&readFile(f,'text')).then(t=>{if(t)document.getElementById('dc_t').value=t})">Choisir un fichier…</button></p>
      <div class="f"><textarea id="dc_t" data-nodictee="1" style="min-height:220px;font-family:monospace;font-size:.8rem" placeholder="=== DOSSIER ===
ref: …
nom: …
prenom: …
objet: …
--- ÉTAPE | 2026-12-08 | Demande du collègue
…
=== FIN ==="></textarea></div>`,
      [{ label: 'Annuler', value: null }, { label: 'Analyser', onClick: m => m.querySelector('#dc_t').value }], { wide: true });
    if (!r) return;
    let l; try { l = DossImp.lire(r).map(DossImp.normaliser).filter(d => d.objet || d.etapes.length); } catch (e) { return UI.toast('Texte illisible : ' + e.message, 'r'); }
    if (!l.length) return UI.toast('Aucun dossier trouvé (il faut un bloc « === DOSSIER === … === FIN === »)', 'r');
    DossImp._l = l.map(d => {
      const c = DossImp.candidats(d), forcee = pid && P.get(pid);
      return { d, c, choix: forcee ? pid : (c.length && (c.length === 1 || c[0].s > c[1].s) && c[0].s >= 6 ? c[0].p.id : (c.length ? '' : '_new')) };
    });
    DossImp.apercu();
  },
  optsPersonne(x) {
    const vus = new Set(), o = [];
    const opt = (p, info) => { if (!p || vus.has(p.id)) return; vus.add(p.id); o.push(`<option value="${p.id}" ${x.choix === p.id ? 'selected' : ''}>${esc(P.full(p))} — ${esc(REF.categories[p.categorie] || p.categorie)}${P.etab(p) ? ' · ' + esc(P.etab(p)) : ''}${info ? ' (' + info + ')' : ''}</option>`); };
    x.c.forEach(({ p, r }) => opt(p, r));
    (x.trouves || []).forEach(p => opt(p, 'recherche'));
    if (x.choix && x.choix !== '_new') opt(P.get(x.choix), '');
    return `<option value="" ${!x.choix ? 'selected' : ''}>— choisir la fiche —</option>${o.join('')}<option value="_new" ${x.choix === '_new' ? 'selected' : ''}>➕ Créer une fiche ${esc(REF.categories[x.d.categorie].toLowerCase())} : ${esc((x.d.nom.toUpperCase() + ' ' + x.d.prenom).trim() || '(nom manquant)')}</option>`;
  },
  optsInterv(x) {
    const p = x.choix && x.choix !== '_new' && P.get(x.choix), own = DossImp.iid(x.d);
    const l = p ? (p.interventions || []).filter(v => v.id !== own).sort((a, b) => (Interv.ouverte(b) - Interv.ouverte(a)) || (Interv.derniere(a) < Interv.derniere(b) ? 1 : -1)) : [];
    return `<option value="">${p && (p.interventions || []).some(v => v.id === own) ? '↻ Son intervention déjà importée (mise à jour)' : '➕ Une nouvelle intervention'}</option>` + l.map(v => `<option value="${v.id}" ${x.cible === v.id ? 'selected' : ''}>↳ Incorporer à : ${Interv.ouverte(v) ? '[en cours] ' : '[clôturée] '}${esc(v.objet || v.type || 'Intervention')} (${fmtDate(v.date)})</option>`).join('');
  },
  chercher(i, q) {
    const x = DossImp._l[i]; q = norm(q); if (q.length < 2) { x.trouves = []; } else x.trouves = P.visibles().filter(p => p.categorie !== 'externe' && norm(P.full(p) + ' ' + (p.nomNaissance || '') + ' ' + (p.email || '') + ' ' + P.etab(p)).includes(q)).slice(0, 15);
    const s = document.getElementById('dc_s' + i); if (s) s.innerHTML = DossImp.optsPersonne(x);
  },
  apercu() {
    const l = DossImp._l;
    UI.modal(plural(l.length, 'dossier') + ' à importer', l.map((x, i) => {
      const d = x.d, iid = Interv.alias(DossImp.iid(d));
      const deja = D.personnes.find(p => (p.interventions || []).some(v => v.id === iid));
      if (deja && !x.choix) x.choix = deja.id;
      if (deja && x.cible === undefined && iid !== DossImp.iid(d)) x.cible = iid;
      const iv = deja && deja.interventions.find(v => v.id === iid), connues = new Set(((iv && iv.etapes) || []).map(e => e.id));
      const nNew = d.etapes.filter(e => !connues.has(DossImp.emp(e))).length;
      return `<div class="card" style="margin:.4rem 0"><div><b>${esc(d.objet || d.type)}</b> <span class="tag ${d.suivi === 'en cours' ? 'w' : 'ok'}">${d.suivi === 'en cours' ? 'En cours' : 'Clôturée'}</span> <span class="small mut">${esc(d.type)} · contact le ${fmtDate(d.date)} · ${plural(d.etapes.length, 'étape')}</span></div>
        <div class="small mut">Collègue indiqué : <b>${esc((d.nom.toUpperCase() + ' ' + d.prenom).trim() || '—')}</b>${d.mail ? ' · ' + esc(d.mail) : ''}${d.tel ? ' · ' + esc(d.tel) : ''}${d.etab ? ' · ' + esc(d.etab) : ''}</div>
        ${iv ? `<div class="small"><span class="tag v">déjà importé sur la fiche de ${esc(P.full(deja))}</span> → mise à jour : ${nNew ? '<b>' + plural(nNew, 'nouvelle étape', 'nouvelles étapes') + '</b>' : 'aucune nouvelle étape'}${iv.statut !== d.suivi ? ', suivi → ' + esc(d.suivi) : ''}</div>` : ''}
        <div class="frow" style="margin-top:.3rem"><div class="f" style="flex:2"><label>Fiche du collègue</label><select id="dc_s${i}" onchange="DossImp._l[${i}].choix=this.value;DossImp._l[${i}].cible='';document.getElementById('dc_i${i}').innerHTML=DossImp.optsInterv(DossImp._l[${i}])">${DossImp.optsPersonne(x)}</select></div>
        <div class="f" style="flex:2"><label>Ranger le dossier dans</label><select id="dc_i${i}" onchange="DossImp._l[${i}].cible=this.value">${DossImp.optsInterv(x)}</select></div>
        <div class="f"><label>Chercher une autre fiche</label><input placeholder="nom, mail, établissement…" oninput="DossImp.chercher(${i},this.value)"></div></div>
        <details><summary class="small">Voir les étapes</summary><div class="timeline">${d.etapes.map(e => `<div class="it"><b>${fmtDate(e.date)} — ${esc(e.quoi)}</b>${connues.has(DossImp.emp(e)) ? ' <span class="tag">déjà là</span>' : ''}<div class="msg">${esc(e.texte)}</div></div>`).join('') || '<p class="mut small">Aucune étape.</p>'}</div></details></div>`;
    }).join('') + `<p class="small mut">Un dossier sans fiche choisie n'est pas importé. Une fiche créée ici est marquée « ajoutée depuis un dossier de conseil » ; complète-la ensuite si besoin.</p>`,
      [{ label: 'Annuler' }, { label: 'Importer', onClick: () => DossImp.importer() }], { wide: true });
  },
  importer() {
    let nD = 0, nE = 0, nF = 0, dernier = null;
    DossImp._l.forEach(x => {
      const d = x.d; let p;
      if (x.choix === '_new') {
        if (!d.nom) { UI.toast('Dossier « ' + (d.objet || d.type) + ' » : nom manquant, fiche non créée', 'r'); return; }
        p = P.nouveau({ categorie: d.categorie, nom: d.nom.toUpperCase(), prenom: cap(d.prenom), email: d.mail, telPortable: isMobile(d.tel) ? d.tel : '', telFixe: d.tel && !isMobile(d.tel) ? d.tel : '', discipline: d.discipline.toUpperCase(), affectations: d.etab ? [{ uai: '', nom: d.etab, ville: '', principal: true }] : [], notes: d.etab ? 'Établissement indiqué : ' + d.etab : '', ajoutManuel: d.categorie === 'adherent', origine: 'dossier', dateAjout: todayISO() });
        D.personnes.push(p); nF++; log('Fiche créée (dossier de conseil)', P.full(p));
      } else p = x.choix && P.get(x.choix);
      if (!p) return;
      p.interventions = p.interventions || [];
      const iid = DossImp.iid(d);
      /* un dossier déjà importé sur une autre fiche y est retiré (correction du rattachement) */
      D.personnes.forEach(o => { if (o !== p && (o.interventions || []).some(v => v.id === iid)) { o.interventions = o.interventions.filter(v => v.id !== iid); P.touch(o); } });
      /* incorporation à une intervention existante de la fiche : les étapes rejoignent ce dossier, les réimports suivants aussi */
      const cible = x.cible && p.interventions.find(v => v.id === x.cible);
      if (cible) {
        D.meta.intervFusionnees = D.meta.intervFusionnees || {}; D.meta.intervFusionnees[iid] = cible.id;
        const ancien = p.interventions.find(v => v.id === iid); if (ancien) { Interv.absorber(cible, ancien); p.interventions = p.interventions.filter(v => v !== ancien); }
        const et = Interv.versEtapes(cible); let n0 = 0;
        d.etapes.forEach(e => { const id = DossImp.emp(e); if (et.some(y => y.id === id)) return; et.push({ id, date: e.date, quoi: e.quoi, texte: e.texte, pieces: [], auteur: ME.id, origine: 'dossier ' + (d.ref || d.objet || '') }); nE++; n0++; });
        et.sort((a, b) => (a.date || '') < (b.date || '') ? -1 : 1);
        if (d.suivi === 'en cours' && !Interv.ouverte(cible)) { cible.statut = 'en cours'; cible.dateCloture = ''; }
        cible.dossiers = Array.from(new Set([...(cible.dossiers || []), d.ref || iid])); cible.majImport = todayISO();
        P.touch(p); log('Dossier de conseil incorporé', P.full(p) + ' — « ' + (cible.objet || cible.type) + ' » (' + n0 + ' étape(s))'); nD++; dernier = { p, i: cible }; return;
      }
      let i = p.interventions.find(v => v.id === iid);
      if (!i) { i = { id: iid, ref: d.ref, auteur: ME.id, etapes: [], source: 'dossier importé', importeLe: todayISO() }; p.interventions.push(i); }
      Object.assign(i, { date: i.date && i.date < d.date ? i.date : d.date, type: d.type, canal: d.canal, objet: d.objet || i.objet || '' });
      i.etapes = i.etapes || [];
      d.etapes.forEach(e => { const id = DossImp.emp(e); if (i.etapes.some(x => x.id === id)) return; i.etapes.push({ id, date: e.date, quoi: e.quoi, texte: e.texte, pieces: [], auteur: ME.id }); nE++; });
      if (d.suivi !== i.statut) { i.statut = d.suivi; i.dateCloture = d.suivi === 'clôturée' ? (d.etapes.map(e => e.date).sort().pop() || todayISO()) : ''; }
      i.majImport = todayISO();
      P.touch(p); log('Dossier de conseil importé', P.full(p) + ' — ' + (i.objet || i.type)); nD++; dernier = { p, i };
    });
    save();
    UI.toast(nD ? `${plural(nD, 'dossier importé', 'dossiers importés')} · ${plural(nE, 'nouvelle étape', 'nouvelles étapes')}${nF ? ' · ' + plural(nF, 'fiche créée', 'fiches créées') : ''}` : 'Rien d\'importé : choisis une fiche pour chaque dossier', nD ? 'g' : 'r');
    if (dernier && nD === 1) { Adh.tab = 'hist'; Interv._ouvrir = dernier.i.id; App.go('fiche/' + dernier.p.id); } else App.route();
  }
};
