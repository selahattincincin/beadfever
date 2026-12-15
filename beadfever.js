// Beadfever ana sayfası: hero telefonunda dönen ekranlar ve "Bir boncuk dene" tepsisi.
// Montessori kuralı: puan, yıldız, "Doğru!" yok. Yanlış boncuk sessizce tepsiye döner,
// örnekteki doğru boncuk kısa bir an parlar. Analitik, çerez, dış istek yok.
(() => {
  const $ = (s, r = document) => r.querySelector(s)
  const all = (s, r = document) => [...r.querySelectorAll(s)]
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const wait = ms => new Promise(r => setTimeout(r, ms))

  // ---- Hero telefonu
  const shot = $('#hero-shot'), tabs = all('.picker button[data-shot]'), pp = $('#hero-pp')
  if (shot && tabs.length && pp) {
    let cur = 0, playing = !reduced, timer = 0, token = 0
    const show = async k => {
      const my = ++token
      cur = k
      tabs.forEach((b, j) => b.setAttribute('aria-pressed', j === k))
      shot.classList.add('out')
      await wait(300)
      if (my !== token) return
      shot.src = tabs[k].dataset.shot
      shot.alt = tabs[k].textContent
      shot.classList.remove('out')
    }
    const schedule = () => { clearTimeout(timer); if (playing) timer = setTimeout(() => { show((cur + 1) % tabs.length); schedule() }, 3800) }
    const setPlaying = v => {
      playing = v
      pp.setAttribute('aria-label', v ? pp.dataset.pause : pp.dataset.play)
      pp.firstElementChild.textContent = v ? '❙❙' : '▶'
      schedule()
    }
    tabs.forEach((b, k) => b.addEventListener('click', () => { show(k); setPlaying(false) }))
    pp.addEventListener('click', () => setPlaying(!playing))
    tabs.slice(1).forEach(b => { const im = new Image(); im.src = b.dataset.shot })
    setPlaying(playing)
  }

  // ---- Sürümler: #versions ile gelinirse kapalı bölümü aç
  const openVersions = () => {
    const t = location.hash && document.getElementById(location.hash.slice(1))
    const d = t && t.closest('details')
    if (d) { d.open = true; t.scrollIntoView() }
  }
  addEventListener('hashchange', openVersions)
  openVersions()

  // ---- Bir boncuk dene
  const work = $('.work')
  if (!work) return
  const pattern = work.dataset.pattern.split(' ')
  const lace = $('.lace', work), example = $('.example', work), tray = $('.tray-col', work)
  const done = $('.done', work), status = $('.sr', work)
  const start = all('.slot', lace).filter(s => s.firstElementChild).length
  const initialTray = tray.innerHTML
  let filled = start, busy = false

  const exampleSlot = i => all('.slot', example)[i]
  const laceSlot = i => all('.slot', lace)[i]

  const fly = async (bead, from, to) => {
    if (reduced) return
    const tip = $('.tip', lace).getBoundingClientRect()
    const a = from, b = to.getBoundingClientRect()
    const ghost = bead.cloneNode(true)
    ghost.removeAttribute('aria-label')
    ghost.className += ' ghost'
    Object.assign(ghost.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px' })
    document.body.append(ghost)
    const tipX = tip.left + tip.width / 2 - a.width / 2 - a.left, tipY = tip.top - a.height - a.top
    const endX = b.left + b.width / 2 - a.width / 2 - a.left, endY = b.top + b.height / 2 - a.height / 2 - a.top
    await ghost.animate([
      { transform: 'translate(0,0) scale(1)' },
      { transform: `translate(${tipX}px,${tipY}px) scale(1.08)`, offset: 0.45 },
      { transform: `translate(${endX}px,${tipY + 6}px) scale(1)`, offset: 0.55 },
      { transform: `translate(${endX}px,${endY}px) scale(1)` }
    ], { duration: 1100, easing: 'cubic-bezier(.4,0,.3,1)' }).finished
    ghost.remove()
  }

  const finish = async () => {
    const beads = all('.slot .bd', lace)
    const svg = $('svg', done)
    all('.ring', svg).forEach(n => n.remove())
    // Kolye: ipteki boncuklar halkaya dizilir
    beads.forEach((b, i) => {
      const ang = Math.PI / 2 + (i - (beads.length - 1) / 2) * 0.42
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'foreignObject')
      g.setAttribute('class', 'ring')
      g.setAttribute('x', 100 + 70 * Math.cos(ang) - 15)
      g.setAttribute('y', 96 + 70 * Math.sin(ang) - 16)
      g.setAttribute('width', 30); g.setAttribute('height', 32)
      const s = document.createElement('span')
      s.className = b.className
      g.append(s)
      svg.append(g)
    })
    await wait(reduced ? 0 : 400)
    done.hidden = false
    work.classList.add('finished')
    status.textContent = $('.done-line', done).textContent
    $('.again', done).focus({ preventScroll: true })
  }

  const choose = async (bead, from) => {
    if (busy || filled >= pattern.length) return
    busy = true
    const want = pattern[filled]
    if (bead.dataset.c === want) {
      const slot = laceSlot(filled)
      bead.disabled = true
      bead.style.visibility = 'hidden'
      await fly(bead, from || bead.getBoundingClientRect(), slot)
      const placed = document.createElement('span')
      placed.className = bead.className.replace(/\s*(dragging|ghost)\b/g, '')
      slot.append(placed)
      // Tepside yeri boş kalır; öteki boncuklar kaymaz (uygulamadaki gözler gibi)
      bead.setAttribute('aria-hidden', 'true')
      bead.tabIndex = -1
      filled++
      status.textContent = bead.getAttribute('aria-label')
      if (filled === pattern.length) await finish()
    } else {
      // Hata kontrolü malzemede: boncuk tepsiye döner, örnekteki doğru boncuk parlar
      bead.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }],
        { duration: reduced ? 1 : 320 })
      const hint = exampleSlot(filled)
      hint.classList.add('glow')
      setTimeout(() => hint.classList.remove('glow'), 1200)
    }
    busy = false
  }

  // Dokunma, fare ve klavye: tıklama seçer; sürükleyip ipin üstüne bırakmak da seçer
  tray.addEventListener('pointerdown', e => {
    const bead = e.target.closest('button.bd')
    if (!bead || busy) return
    const r = bead.getBoundingClientRect()
    const sx = e.clientX, sy = e.clientY
    let moved = false
    bead.setPointerCapture(e.pointerId)
    const move = ev => {
      const dx = ev.clientX - sx, dy = ev.clientY - sy
      if (!moved && Math.hypot(dx, dy) < 6) return
      moved = true
      bead.classList.add('dragging')
      bead.style.transform = `translate(${dx}px,${dy}px) scale(1.1)`
    }
    const up = ev => {
      bead.removeEventListener('pointermove', move)
      bead.removeEventListener('pointerup', up)
      bead.removeEventListener('pointercancel', up)
      if (!moved) return
      bead.dataset.dragged = '1'
      const from = bead.getBoundingClientRect()
      bead.classList.remove('dragging')
      bead.style.transform = ''
      const lr = lace.getBoundingClientRect()
      const over = ev.clientX > lr.left - 30 && ev.clientX < lr.right + 30 && ev.clientY > lr.top && ev.clientY < lr.bottom
      if (over) choose(bead, from)
      else if (!reduced) bead.animate([{ transform: `translate(${from.left - r.left}px,${from.top - r.top}px)` }, { transform: 'none' }], { duration: 350, easing: 'ease-out' })
    }
    bead.addEventListener('pointermove', move)
    bead.addEventListener('pointerup', up)
    bead.addEventListener('pointercancel', up)
  })
  tray.addEventListener('click', e => {
    const bead = e.target.closest('button.bd')
    if (!bead) return
    if (bead.dataset.dragged) { delete bead.dataset.dragged; return }
    choose(bead)
  })

  $('.again', done).addEventListener('click', () => {
    all('.slot', lace).forEach((s, i) => { if (i >= start) s.replaceChildren() })
    tray.innerHTML = initialTray
    filled = start
    done.hidden = true
    work.classList.remove('finished')
    status.textContent = ''
    tray.querySelector('button').focus({ preventScroll: true })
  })
})()
