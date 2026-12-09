// home-hs — minimal vanilla replacements for the original theme's jQuery
// behaviors (tabs, navbar collapse, contact accordion, smooth anchors,
// gallery lightbox). Scoped to the .hs-home wrapper; no external libraries.
(function () {
  'use strict'
  var root = document.querySelector('.hs-home')
  if (!root) return

  // Bootstrap-style tabs (Overview section)
  root.querySelectorAll('[data-toggle="tab"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault()
      var target = root.querySelector(a.getAttribute('href'))
      if (!target) return
      var nav = a.closest('ul')
      nav.querySelectorAll('li').forEach(function (li) { li.classList.remove('active') })
      a.closest('li').classList.add('active')
      var content = target.parentElement
      content.querySelectorAll(':scope > .tab-pane').forEach(function (p) {
        p.classList.remove('active', 'in')
      })
      target.classList.add('active', 'in')
      // pause any explainer video in the pane we just left
      content.querySelectorAll('video').forEach(function (v) {
        if (!target.contains(v)) v.pause()
      })
    })
  })

  // Navbar collapse (mobile)
  root.querySelectorAll('.navbar-toggle').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var target = root.querySelector(btn.getAttribute('data-target'))
      if (target) target.classList.toggle('in')
    })
  })

  // Navbar affix: the original theme pinned the nav with Bootstrap's affix
  // plugin, and its .navbar.affix rules (position:fixed; top:0; dropdown
  // flips downward) are still in the scoped stylesheet — only the class
  // toggle was lost in the vanilla rebuild. The navbar sits absolutely at
  // the bottom of the full-screen hero; pin it the moment its top edge
  // would leave the viewport, so the switch is position-exact (no jump).
  // position:sticky can't be used here: the ancestor .layout has
  // overflow:hidden (required by the slide-in animation styles).
  var navbar = root.querySelector('header .navbar')
  if (navbar) {
    var navTop = 0
    var onNavScroll = function () {
      navbar.classList.toggle('affix', window.pageYOffset >= navTop)
    }
    var measureNav = function () {
      navbar.classList.remove('affix')
      navTop = navbar.getBoundingClientRect().top + window.pageYOffset
      onNavScroll()
    }
    window.addEventListener('scroll', onNavScroll, { passive: true })
    window.addEventListener('resize', measureNav)
    measureNav()
  }

  // Contact accordion (single panel; keep the Bootstrap classes honest)
  root.querySelectorAll('[data-toggle="collapse"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault()
      var target = root.querySelector(a.getAttribute('href'))
      if (target) target.classList.toggle('in')
    })
  })

  // Dismiss buttons on the address alert
  root.querySelectorAll('[data-dismiss="alert"]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var alert = btn.closest('.alert')
      if (alert) alert.style.display = 'none'
    })
  })

  // Smooth in-page anchors; close the mobile menu after navigating
  root.querySelectorAll('a[href^="#"]').forEach(function (a) {
    var href = a.getAttribute('href')
    if (href.length < 2 || a.getAttribute('data-toggle')) return
    a.addEventListener('click', function (e) {
      var target = document.getElementById(href.slice(1))
      if (!target) return
      e.preventDefault()
      target.scrollIntoView({ behavior: 'smooth' })
      var open = root.querySelector('.navbar-collapse.in')
      if (open) open.classList.remove('in')
    })
  })

  // Bootstrap-style carousels (testimonials; the hero has a single slide).
  // Minimal replacement for the original theme's jQuery carousel: shows one
  // .item at a time, wires prev/next arrows, auto-advances multi-item ones.
  root.querySelectorAll('.carousel').forEach(function (carousel) {
    var items = Array.prototype.slice.call(carousel.querySelectorAll('.carousel-inner > .item'))
    if (items.length < 2) return
    var idx = Math.max(0, items.findIndex(function (i) { return i.classList.contains('active') }))
    function show(n) {
      idx = (n + items.length) % items.length
      items.forEach(function (it, i) {
        it.classList.toggle('active', i === idx)
        it.classList.toggle('in', i === idx)
      })
    }
    show(idx)
    carousel.querySelectorAll('[data-slide="prev"], .arrow-left').forEach(function (a) {
      a.addEventListener('click', function (e) { e.preventDefault(); show(idx - 1); restart() })
    })
    carousel.querySelectorAll('[data-slide="next"], .arrow-right').forEach(function (a) {
      a.addEventListener('click', function (e) { e.preventDefault(); show(idx + 1); restart() })
    })
    var timer = setInterval(function () { show(idx + 1) }, 7000)
    function restart() { clearInterval(timer); timer = setInterval(function () { show(idx + 1) }, 7000) }
  })

  // Example-gallery lightbox (replaces blueimp)
  function openLightbox(src, alt) {
    var overlay = document.createElement('div')
    overlay.id = 'hs-lightbox'
    var img = document.createElement('img')
    img.src = src
    img.alt = alt || ''
    overlay.appendChild(img)
    overlay.addEventListener('click', function () { overlay.remove() })
    document.addEventListener('keydown', function esc(e) {
      if (e.key === 'Escape') { overlay.remove(); document.removeEventListener('keydown', esc) }
    })
    document.body.appendChild(overlay)
  }
  root.querySelectorAll('.gallery a, a[data-gallery]').forEach(function (a) {
    var href = a.getAttribute('href') || ''
    if (!/\.(jpe?g|png|webp)$/i.test(href)) return
    a.addEventListener('click', function (e) {
      e.preventDefault()
      var img = a.querySelector('img')
      openLightbox(href, img && img.alt)
    })
  })
})()
