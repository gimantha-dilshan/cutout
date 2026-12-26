import {chromium} from 'playwright-core'
import sharp from 'sharp'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
mkdirSync('.taste-skill', {recursive:true})

const browser = await chromium.launch({channel:'chrome'})
try {
  const page = await browser.newPage({viewport:{width:1400,height:880}})
  page.on('pageerror', console.error)
  page.on('console', msg=>console.log(msg.text().slice(0,200)))
  await page.goto(process.argv[2] || 'http://localhost:4173')
  await page.evaluate(()=>document.fonts.ready)
  for (const width of [1400,390]) {
    await page.setViewportSize({width,height:860})
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    await page.screenshot({path:'.taste-skill/'+width+'.png',fullPage:true})
  }
  await page.click('#help')
  await page.keyboard.press('Escape')
  assert(await page.locator('#help').evaluate(el=>document.activeElement===el))
  await page.focus('#compare')
  await page.keyboard.press('ArrowRight')
  assert.equal(await page.inputValue('#compare'),'49')
  for (const name of ['dog','portrait','shoe','plant','dog-fast']) {
    if (name === 'dog-fast') await page.click('.quality label:last-child')
    if (name === 'dog-fast') await page.setInputFiles('#file','public/dog.webp')
    else if (name==='dog') await page.setInputFiles('#file','public/dog.webp')
    else if (name === 'portrait') await page.click('.samples img[alt="Portrait"]')
    else await page.evaluate(async name => {
      const transfer = new DataTransfer()
      const image = await (await fetch('/'+name+'.webp')).blob()
      transfer.items.add(new File([image], name+'.webp',{type:image.type}))
      if (name === 'shoe') window.dispatchEvent(new DragEvent('drop',{dataTransfer:transfer}))
      else document.dispatchEvent(new ClipboardEvent('paste',{clipboardData:transfer}))
    }, name)
    await page.waitForSelector('#busy:visible,#download:visible,#error:not(:empty)',{timeout:5000})
    await page.waitForSelector('#download:visible,#error:not(:empty)',{timeout:180000})
    assert.equal(await page.textContent('#error'),'')
    const download = page.waitForEvent('download')
    await page.click('#download')
    const png = sharp(await (await download).path())
    assert.equal((await png.metadata()).format,'png')
    const alpha = (await png.stats()).channels[3]
    assert.equal(alpha.min,0)
    assert.equal(alpha.max,255)
    await png.clone().flatten({background:'#242424'}).resize(420).png().toFile('.taste-skill/'+name+'-export.png')
    console.log(name,alpha.mean)
    await page.click('#reset')
  }
  await page.setInputFiles('#file','package.json')
  await page.waitForSelector('#error:not(:empty)')
} finally { await browser.close() }
