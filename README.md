<h1 align="center"><img src="docs/logo.svg" alt="" width="36" height="36" align="absmiddle"> Cutout</h1>

<p align="center">
  Remove image backgrounds in your browser and save a transparent PNG.<br>
  <strong>Your photos stay on your device.</strong>
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="#quality-modes">Quality modes</a> ·
  <a href="#mobile-preview">Mobile preview</a> ·
  <a href="#deployment">Deployment</a>
</p>

![Cutout on desktop showing a draggable comparison of a golden retriever against the sky and a transparent background](docs/screenshots/desktop.webp)

## Quick start

Use **Node.js 22.12+** and npm.

```sh
git clone https://github.com/gimantha-dilshan/cutout.git
cd cutout
npm ci
npm run dev
```

Open the local URL printed by Vite. Try a sample photo or drop, paste, or select a JPG, PNG, or WebP image. Drag the divider to compare the original with the cutout, then select **Download PNG**.

## Quality modes

| Mode | Best for | Model | Model input | Download |
| --- | --- | --- | --- | ---: |
| **High quality** · default | Hair, fur, and gaps between leaves | IS-Net | 1024 × 1024 | 44.4 MB |
| **Fast** | Quick previews and devices with limited memory | U²-NetP | 320 × 320 | 4.6 MB |

[See four side-by-side comparisons](comparison.webp) · Fast on the left, High quality on the right.

The first image loads the selected model and an 11.2 MB WebAssembly runtime. The opening demo uses precomputed masks. High quality can take tens of seconds on a CPU.

> [!TIP]
> Choose a photo with one clear subject. Glass, fine strands, and busy scenes can leave imperfect edges. The model input size is separate from the PNG size. Cutout preserves existing transparency and scales large exports to fit within 16 megapixels and 8192 pixels per side.

## Mobile preview

<p align="center">
  <img src="docs/screenshots/portrait.webp" width="38%" alt="Dark mode on mobile showing a portrait cutout ready to download">
  &nbsp;&nbsp;
  <img src="docs/screenshots/plant.webp" width="38%" alt="Light mode on mobile showing a plant cutout with transparent gaps between the leaves">
</p>

## Deployment

```sh
npm run build
npm run preview
```

Publish the contents of `dist/` at the root of a static site. Serve `.wasm` files as `application/wasm`. Opening `index.html` directly from disk prevents module workers from loading.

<details>
<summary><strong>Enable multithreaded processing</strong></summary>

Set the same response headers as [the Vite configuration](vite.config.js) on your host.

```http
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```

When cross-origin isolation is available, the [worker](worker.js) uses up to four threads. Otherwise, it uses one. Switching modes releases the previous worker when the next image starts processing.

</details>

<details>
<summary><strong>Run browser tests</strong></summary>

Install Google Chrome and leave the preview server running. In a second terminal, run the following command.

```sh
node test.mjs
```

The [test suite](test.mjs) checks desktop and mobile layouts, keyboard interaction, file selection, simulated drop and paste events, PNG transparency, mode switching, and invalid input.

</details>

## Credits

- [IS-Net](https://github.com/xuebinqin/DIS) by Xuebin Qin and collaborators, ECCV 2022. [Quantized ONNX weights](https://huggingface.co/SacredNoir/isnet-general-use-onnx) by SacredNoir under [Apache 2.0](public/Apache-2.0.txt).
- [U²-Net](https://github.com/xuebinqin/U-2-Net) by Xuebin Qin and collaborators. [Compact ONNX weights](https://github.com/danielgatis/rembg/releases/download/v0.0.0/u2netp.onnx) distributed by rembg.
- [ONNX Runtime Web](https://github.com/microsoft/onnxruntime) by Microsoft.
- Figtree variable font under the [SIL Open Font License](public/OFL.txt).
- Generated sample photographs.
