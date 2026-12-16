/* Transcription des vocaux (Whisper) dans le navigateur, hors de la page :
   l'audio ne quitte jamais l'appareil. Seul le modèle est téléchargé (une fois,
   puis gardé en cache par le navigateur). */
import { pipeline, env } from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js';

env.allowLocalModels = false;
let asr = null, courant = '';

self.onmessage = async e => {
  const { audio, modele } = e.data;
  try {
    if (!asr || courant !== modele) {
      const fichiers = {};
      asr = await pipeline('automatic-speech-recognition', modele, {
        dtype: 'q8', device: 'wasm',
        progress_callback: p => {
          if (p.status === 'progress' && p.file) {
            fichiers[p.file] = { l: p.loaded || 0, t: p.total || 0 };
            const v = Object.values(fichiers), l = v.reduce((a, x) => a + x.l, 0), t = v.reduce((a, x) => a + x.t, 0);
            self.postMessage({ type: 'dl', pct: t ? Math.round(100 * l / t) : 0, mo: Math.round(t / 1048576) });
          }
        }
      });
      courant = modele;
    }
    self.postMessage({ type: 'run' });
    const out = await asr(audio, { language: 'french', task: 'transcribe', chunk_length_s: 30, stride_length_s: 5 });
    self.postMessage({ type: 'ok', texte: (Array.isArray(out) ? out.map(x => x.text).join(' ') : out.text || '').trim() });
  } catch (err) {
    asr = null; courant = '';
    self.postMessage({ type: 'err', msg: String((err && err.message) || err) });
  }
};
