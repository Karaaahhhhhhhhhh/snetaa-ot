/* Transcription des vocaux (Whisper) dans le navigateur, hors de la page :
   l'audio ne quitte jamais l'appareil. Seul le modèle est téléchargé (une fois,
   puis gardé en cache par le navigateur). */
/* bibliothèque (transformers.js 4.3.2) et moteur de calcul (onnxruntime-web) hébergés avec l'application :
   seul le modèle Whisper vient de Hugging Face (une fois, puis en cache) */
const LIB = new URL('vendor/transformers.min.js', self.location).href;
const ORT = { mjs: new URL('vendor/ort/ort-wasm-simd-threaded.mjs', self.location).href, wasm: new URL('vendor/ort/ort-wasm-simd-threaded.wasm', self.location).href };
let T = null, asr = null, courant = '';

self.onmessage = async e => {
  const { audio, modele } = e.data;
  try {
    if (!T) {
      try { T = await import(LIB); T.env.allowLocalModels = false; T.env.backends.onnx.wasm.wasmPaths = ORT; }
      catch (x) { self.postMessage({ type: 'err', etape: 'lib', msg: 'bibliothèque de transcription non chargée (' + ((x && x.message) || x) + ')' }); return; }
    }
    if (!asr || courant !== modele) {
      const fichiers = {};
      asr = await T.pipeline('automatic-speech-recognition', modele, {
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
