const headers = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp'
}
export default {
  server: {headers},
  preview: {headers},
  worker: {format:'es'},
  optimizeDeps: {exclude:['onnxruntime-web']}
}
