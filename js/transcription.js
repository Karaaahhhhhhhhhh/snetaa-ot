/* =========================================================
   Transcription d'un vocal (WhatsApp, SMS, dictaphone…) dans une étape d'intervention.
   Whisper tourne dans le navigateur (js/transcr-worker.js) : l'audio ne quitte pas l'appareil.
   Le texte obtenu est ajouté au champ « Texte » de l'étape, pour être relu avant d'enregistrer.
   ========================================================= */
'use strict';
const Transcr = {
  MODELES: [
    ['onnx-community/whisper-base', 'Rapide (modèle ≈ 80 Mo)'],
    ['onnx-community/whisper-small', 'Précise (modèle ≈ 250 Mo, plus lente)']
  ],
  ACCEPT: 'audio/*,.opus,.ogg,.oga,.m4a,.mp3,.wav,.aac,.amr,.3gp,.webm,.mp4',
  w: null, enCours: false,
  pret() { return typeof Worker !== 'undefined' && typeof WebAssembly !== 'undefined' && !!(window.AudioContext || window.webkitAudioContext); },
  modele() { try { return localStorage.getItem('snetaa_tr_modele') || Transcr.MODELES[0][0]; } catch (e) { return Transcr.MODELES[0][0]; } },
  zone() {
    if (!Transcr.pret()) return '';
    const m = Transcr.modele();
    return `<div class="f" id="tr_z" style="border:1px dashed var(--line);border-radius:8px;padding:.45rem .6rem">
      <div style="display:flex;flex-wrap:wrap;gap:.4rem;align-items:center">
        <button type="button" class="btn sec sm" id="tr_b" onclick="Transcr.choisir()">🎙 Transcrire un vocal (WhatsApp, SMS…)</button>
        <select id="tr_m" style="width:auto" onchange="try{localStorage.setItem('snetaa_tr_modele',this.value)}catch(e){}" title="Qualité de la transcription">${Transcr.MODELES.map(([v, l]) => `<option value="${v}"${v === m ? ' selected' : ''}>${l}</option>`).join('')}</select>
        <label class="chk small"><input type="checkbox" id="tr_pj"> joindre aussi le fichier audio</label></div>
      <div id="tr_st" class="small mut" style="margin-top:.3rem">La transcription se fait sur cet appareil : le vocal n'est envoyé nulle part. Le texte s'ajoute ci-dessus, à relire avant d'enregistrer.</div></div>`;
  },
  st(h, cls) { const e = $('#tr_st'); if (e) { e.innerHTML = h; e.className = 'small' + (cls ? '' : ' mut'); e.style.color = cls === 'err' ? '#C80030' : cls === 'ok' ? '#2e7d32' : ''; } },
  async choisir() {
    if (Transcr.enCours) return;
    const f = await pickFile(Transcr.ACCEPT, false); if (!f) return;
    let audio, duree;
    Transcr.st('Lecture du fichier audio…');
    try {
      const AC = window.AudioContext || window.webkitAudioContext, ctx = new AC({ sampleRate: 16000 });
      const b = await ctx.decodeAudioData(await f.arrayBuffer());
      duree = b.duration;
      if (b.numberOfChannels > 1) { const a = b.getChannelData(0), c = b.getChannelData(1); audio = new Float32Array(a.length); for (let i = 0; i < a.length; i++) audio[i] = (a[i] + c[i]) / 2; }
      else audio = new Float32Array(b.getChannelData(0));
      if (ctx.close) ctx.close();
    } catch (e) {
      Transcr.st(`Ce fichier (${esc(f.name)}) ne peut pas être lu par le navigateur. ${/\.(amr|3gp)$/i.test(f.name) ? 'Le format .amr des anciens MMS n\'est pas pris en charge : transfère plutôt le vocal par WhatsApp ou convertis-le en .mp3.' : 'Essaie un fichier .opus, .m4a, .mp3 ou .wav.'}`, 'err'); return;
    }
    const dur = Math.floor(duree / 60) + ' min ' + String(Math.round(duree % 60)).padStart(2, '0') + ' s';
    const modele = ($('#tr_m') || {}).value || Transcr.modele(), joindre = ($('#tr_pj') || {}).checked;
    Transcr.enCours = true; const btn = $('#tr_b'); if (btn) btn.disabled = true;
    const t0 = Date.now();
    Transcr.st(`Préparation de la transcription (${dur} d'audio)…`);
    if (!Transcr.w) Transcr.w = new Worker('js/transcr-worker.js', { type: 'module' });
    Transcr.w.onerror = e => { Transcr.fin(); Transcr.w = null; Transcr.st('Le moteur de transcription n\'a pas pu démarrer' + (e && e.message ? ' : ' + esc(e.message) : '') + '. Actualise la page (Ctrl + F5) et réessaie.', 'err'); };
    Transcr.w.onmessage = async e => {
      const d = e.data;
      if (d.type === 'dl') Transcr.st(`Téléchargement du modèle de transcription (première fois seulement${d.mo ? ', ' + d.mo + ' Mo' : ''}) : <b>${d.pct} %</b>`);
      else if (d.type === 'run') Transcr.st(`Transcription en cours (${dur} d'audio)… ⏳ Cela peut prendre environ la durée du vocal. Tu peux continuer à écrire.`);
      else if (d.type === 'err') { Transcr.fin(); Transcr.st(d.etape === 'lib' ? 'Impossible de charger le moteur de transcription : ' + esc(d.msg) + '. Actualise la page (Ctrl + F5) et réessaie.' : /fetch|network|load/i.test(d.msg) ? 'Le modèle de transcription n\'a pas pu être téléchargé : une connexion internet est nécessaire la première fois. Réessaie une fois connecté.' : 'Échec de la transcription : ' + esc(d.msg), 'err'); }
      else if (d.type === 'ok') {
        Transcr.fin();
        if (!d.texte) { Transcr.st('Aucune parole reconnue dans ce vocal.', 'err'); return; }
        const x = $('#e_x'); if (!x) return;
        const ent = `[Transcription automatique d'un vocal (${dur}) — à relire]\n`;
        x.value = (x.value.trim() ? x.value.trim() + '\n\n' : '') + ent + d.texte;
        const s = $('#e_qs'); if (s && /^(Réponse apportée|Note interne)$/.test(s.value) && Interv.QUOI.includes('Message vocal reçu')) { s.value = 'Message vocal reçu'; s.dispatchEvent(new Event('change')); }
        if (typeof Part !== 'undefined') Part.auteurVocal();
        if (joindre) {
          if (f.size > Pieces.MAX) UI.toast('Fichier audio trop lourd pour être joint (3 Mo maximum) : seul le texte est gardé', 'w');
          else { Pieces.cur.push({ id: uid(), type: 'fichier', nom: f.name || 'vocal', data: await readFile(f, 'dataurl') }); Pieces.maj(); }
        }
        Transcr.st(`✔ Transcription ajoutée au texte en ${Math.max(1, Math.round((Date.now() - t0) / 1000))} s. <b>Relis-la et corrige-la</b> avant d'enregistrer (noms propres, sigles…).`, 'ok');
        x.focus();
      }
    };
    Transcr.w.postMessage({ audio, modele }, [audio.buffer]);
  },
  fin() { Transcr.enCours = false; const b = $('#tr_b'); if (b) b.disabled = false; }
};
if (typeof module !== 'undefined') module.exports = Transcr;
