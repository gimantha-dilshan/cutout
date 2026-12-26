# Cutout

A browser-only background remover. Run `npm ci` and `npm run dev` with Node 22.12+.

Build with `npm run build`. Serve the contents of `dist/` at the root of a static HTTP server with WebAssembly support. Opening index.html directly from disk won't load module workers.

For the browser test, run `npm run preview` in one terminal and `node test.mjs` in another. The test uses installed Google Chrome. It checks the layout, keyboard controls, image selection, synthetic drop and paste events, downloaded PNG alpha values and invalid input.

## Processing

The first selection loads the chosen model and WebAssembly runtime from the same origin. Image pixels stay in the browser. High quality runs IS-Net at 1024 × 1024 (44.4 MB). Fast runs U²-NetP at 320 × 320 (4.6 MB). Both use an 11.2 MB runtime. Switching modes releases the previous worker on the next run. The browser scales the mask to the output resolution and preserves existing transparency. The dog comparison uses precomputed masks to avoid loading the engine on page open.

Enable the headers from vite.config.js on your static server for multithreaded inference. Without cross-origin isolation the worker uses one thread. High quality needs more memory and may take tens of seconds on a CPU.

The model selects a prominent foreground subject. Fine strands, translucent objects, busy backgrounds and multiple subjects can produce imperfect edges. Large outputs are capped at 16 megapixels and 8192 pixels per side. Use static raster images supported by your browser.

## Credits

- [IS-Net](https://github.com/xuebinqin/DIS) by Xuebin Qin and collaborators, ECCV 2022. [Quantized ONNX weights](https://huggingface.co/SacredNoir/isnet-general-use-onnx) from SacredNoir under Apache 2.0, included in public/Apache-2.0.txt.

- [U²-Net](https://github.com/xuebinqin/U-2-Net) by Xuebin Qin and collaborators. Compact [ONNX model distributed by rembg](https://github.com/danielgatis/rembg/releases/download/v0.0.0/u2netp.onnx).
- [ONNX Runtime Web](https://github.com/microsoft/onnxruntime) from Microsoft.
- Figtree variable font, SIL Open Font License in public/OFL.txt.
- Generated sample photographs.

