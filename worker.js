// Hand tracking runs here, off the main thread, so drawing never waits for it.
let landmarker = null;
const CONF = {numHands: 1, runningMode: "VIDEO", minHandDetectionConfidence: .3, minHandPresenceConfidence: .3, minTrackingConfidence: .3};
self.onmessage = async e => {
  const m = e.data;
  if (m.type === "init") {
    try {
      const mod = await import(m.bundle);
      const vision = await mod.FilesetResolver.forVisionTasks(m.wasm);
      let model;
      try {
        const r = await fetch(m.model);
        if (!r.ok) throw new Error("no local model");
        model = {modelAssetBuffer: new Uint8Array(await r.arrayBuffer())};
      } catch (_) { model = {modelAssetPath: m.fallbackModel}; }
      landmarker = await mod.HandLandmarker.createFromOptions(vision, {baseOptions: {...model, delegate: m.delegate}, ...CONF});
      postMessage({type: "ready", delegate: m.delegate});
    } catch (err) {
      postMessage({type: "error", fatal: true, message: String(err && err.message || err)});
    }
  } else if (m.type === "frame") {
    const t0 = performance.now();
    try {
      const r = landmarker.detectForVideo(m.bitmap, m.ts);
      const lm = r.landmarks && r.landmarks[0] ? r.landmarks[0].map(p => [p.x, p.y, p.z]) : null;
      postMessage({type: "result", ts: m.ts, ms: performance.now() - t0, lm});
    } catch (err) {
      postMessage({type: "error", fatal: false, message: String(err && err.message || err), ts: m.ts});
    } finally { try { m.bitmap.close(); } catch (_) {} }
  }
};
