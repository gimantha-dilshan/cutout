const $ = id => document.getElementById(id)
const picker = $('file')
const slider = $('compare')
let worker, job = 0, source, output, loaded = false

$('help').onclick = () => document.querySelector('dialog').showModal()
$('theme').onclick = () => $('theme').setAttribute('aria-pressed', document.body.classList.toggle('dark'))
if (/Mac|iPhone|iPad/.test(navigator.platform)) document.querySelector('kbd').textContent = 'Cmd'
slider.oninput = () => {
  $('preview').style.setProperty('--split', slider.value + '%')
  const labels = document.querySelectorAll('.label')
  labels[0].hidden = slider.value < 26
  labels[1].hidden = slider.value > 74
}

function show(id) {
  for (const key of ['busy','upload','result']) $(key).hidden = key !== id
  document.querySelector('.samples').inert = id === 'busy'
  $({busy:'cancel', upload:'pick', result:'download'}[id]).focus({preventScroll:true})
}

function reset() {
  job++
  if (!$('busy').hidden) {
    worker?.terminate()
    worker = null
    loaded = false
  }
  if (source) URL.revokeObjectURL(source)
  if (output) URL.revokeObjectURL(output)
  source = output = null
  $('before').src = $('after').src = '/dog.webp'
  $('after').style.mask = ''
  $('after').alt = 'Golden retriever in sunglasses with background removed'
  $('download').removeAttribute('href')
  $('error').textContent = ''
  slider.value = 48
  slider.oninput()
  show('upload')
}

function infer(pixels, side) {
  worker ??= new Worker(new URL('./worker.js', import.meta.url), {type:'module'})
  return new Promise((resolve, reject) => {
    worker.onerror = reject
    worker.onmessage = ({data}) => {
      if (data === 'ready') {
        loaded = side
        $('status').textContent = 'Removing background…'
      } else if (data) resolve(data)
      else reject(Error('Inference failed'))
    }
    worker.postMessage({pixels, side},[pixels.buffer])
  })
}

function canvas(width,height) {
  const el = document.createElement('canvas')
  el.width = width
  el.height = height
  return el.getContext('2d')
}

async function processImage(file) {
  if (!file || !$('busy').hidden) return
  reset()
  const current = job
  show('busy')
  $('status').textContent = 'Opening image…'
  let message = 'Cannot open this image. Try a JPG, PNG or WebP file.'
  try {
    if (file.type.includes('svg')) throw Error('Vector image')
    const image = new Image()
    source = URL.createObjectURL(file)
    image.src = source
    await image.decode()
    if (current !== job) return
    const w = image.naturalWidth, h = image.naturalHeight
    const scale = Math.min(1, 8192/Math.max(w,h), Math.sqrt(16e6/(w*h)))
    const width = Math.max(1,Math.round(w*scale)), height = Math.max(1,Math.round(h*scale))
    const side = Number(document.querySelector('input[name="quality"]:checked').value)
    const high = side === 1024
    if (loaded && loaded !== side) {
      worker.terminate()
      worker = null
      loaded = false
    }
    const sample = canvas(side,side)
    sample.imageSmoothingQuality = 'high'
    sample.drawImage(image,0,0,side,side)
    const frame = sample.getImageData(0,0,side,side)
    $('status').textContent = loaded ? 'Removing background…' :
      high ? 'Loading high quality engine (56 MB)…' : 'Loading fast engine (16 MB)…'
    message = high ? 'High quality failed. Try Fast mode or a clearer subject.' :
      'Removal failed. Reload the page or try a photo with a clearer subject.'
    const mask = await infer(frame.data.slice(),side)
    if (current !== job) return
    for (let i=0;i<mask.length;i++) frame.data[4*i+3] = mask[i]
    sample.putImageData(frame,0,0)
    const result = canvas(width,height)
    result.drawImage(image,0,0,width,height)
    result.globalCompositeOperation = 'destination-in'
    result.imageSmoothingQuality = 'high'
    result.drawImage(sample.canvas,0,0,width,height)
    message = 'Cannot export this image. Try a smaller photo.'
    const blob = await new Promise(resolve => result.canvas.toBlob(resolve))
    if (current !== job) return
    output = URL.createObjectURL(blob)
    $('before').src = source
    $('after').style.mask = 'none'
    $('after').src = output
    $('after').alt = 'Your image with the background removed'
    $('download').href = output
    $('download').download = (file.name || 'image').replace(/\.[^.]+$/,'') + '-cutout.png'
    $('info').textContent = width + ' × ' + height + ' px · Transparent PNG'
    slider.value = 0
    slider.oninput()
    show('result')
  } catch (error) {
    if (current !== job) return
    reset()
    $('error').textContent = message
  }
}

$('cancel').onclick = $('reset').onclick = reset
$('pick').onclick = () => picker.click()
picker.onchange = () => {
  processImage(picker.files[0])
  picker.value = ''
}
window.ondragover = event => {
  event.preventDefault()
  document.body.classList.add('drag')
}
window.ondragleave = () => document.body.classList.remove('drag')
window.ondrop = event => {
  event.preventDefault()
  window.ondragleave()
  processImage(event.dataTransfer.files[0])
}
document.addEventListener('paste', event => {
  const item = [...event.clipboardData.items].find(item => item.type.startsWith('image/'))
  processImage(item?.getAsFile())
})
for (const button of document.querySelectorAll('.samples button')) {
  button.onclick = async () => {
    const img = button.firstElementChild
    try {
      const data = await (await fetch(img.src)).blob()
      processImage(new File([data], img.alt+'.webp', {type:data.type}))
    } catch {
      $('error').textContent = 'Cannot open this sample. Choose another image.'
    }
  }
}
