import * as ort from 'onnxruntime-web/wasm'
import wasm from './node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm?url'
import mjs from './node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.mjs?url'
import {predict} from './mask.js'

ort.env.wasm.numThreads = self.crossOriginIsolated
  ? Math.min(4, navigator.hardwareConcurrency || 1) : 1
ort.env.wasm.wasmPaths = {
  wasm: new URL(wasm, self.location.href).href,
  mjs: new URL(mjs, self.location.href).href
}
let session
self.onmessage = async ({data}) => {
  try {
    const {pixels, side} = data
    session ??= await ort.InferenceSession.create(side === 1024 ? '/isnet-q8.onnx' : '/u2netp.onnx')
    self.postMessage('ready')
    const mask = await predict(ort, session, pixels, side)
    self.postMessage(mask, [mask.buffer])
  } catch (error) {
    console.error(error)
    self.postMessage(null)
  }
}
