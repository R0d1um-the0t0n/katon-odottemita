/* =====================================================================
   KATON ODOTTEMITA — LOGIKA UTAMA
   Isi: sakura, navbar, render event/setlist/galeri/video dari CONFIG,
   filter galeri, lightbox, counter, animasi reveal.
   Tanpa library, tanpa localStorage/sessionStorage.
   ===================================================================== */
(function () {
  "use strict";

  var CONFIG = window.CONFIG || {};
  var EVENTS = (CONFIG.EVENTS || []).slice();
  var SETLIST = CONFIG.SETLIST || [];
  var PHOTOS = CONFIG.PHOTOS || [];
  var VIDEOS = CONFIG.VIDEOS || [];

  var reduceMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  var ALL = "Semua";

  /* ------------------------------------------------------------------
     Helper umum
     ------------------------------------------------------------------ */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  // Cegah HTML injection dari teks config
  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  // Link dianggap placeholder bila kosong atau masih mengandung kata "GANTI"
  function isPlaceholder(url) { return !url || /GANTI/i.test(url); }

  // "2026-07-05" → objek Date lokal (hindari geser zona waktu UTC)
  function parseDate(str) {
    var p = String(str).split("-");
    return new Date(+p[0], +p[1] - 1, +p[2]);
  }

  function findEvent(name) {
    for (var i = 0; i < EVENTS.length; i++) if (EVENTS[i].name === name) return EVENTS[i];
    return null;
  }

  function slugify(str) {
    return String(str).toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  }

  function smoothScrollTo(el) {
    if (!el) return;
    el.scrollIntoView({ behavior: reduceMotionQuery.matches ? "auto" : "smooth", block: "start" });
  }

  // Nonaktifkan link secara halus (placeholder belum diganti)
  function disableLink(a, reason) {
    a.classList.add("is-disabled");
    a.setAttribute("aria-disabled", "true");
    a.setAttribute("tabindex", "-1");
    a.removeAttribute("href");
    if (reason) a.setAttribute("title", reason);
  }
  function enableLink(a, href) {
    a.classList.remove("is-disabled");
    a.removeAttribute("aria-disabled");
    a.removeAttribute("tabindex");
    a.removeAttribute("title");
    a.setAttribute("href", href);
  }

  var fmtFull = new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  var fmtMonth = new Intl.DateTimeFormat("id-ID", { month: "short" });

  var ICON = {
    calendar: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 2h2v2h6V2h2v2h3a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h3V2zm12 8H5v9h14v-9zM5 8h14V6H5v2z"/></svg>',
    pin: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a7 7 0 0 1 7 7c0 5-7 13-7 13S5 14 5 9a7 7 0 0 1 7-7zm0 4.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z"/></svg>',
    photo: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm1 12h14l-4.5-6-3.5 4.5-2.5-3L5 17zM8 10a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z"/></svg>',
    download: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 3h2v9.6l3.3-3.3 1.4 1.4L12 16.4l-5.7-5.7 1.4-1.4 3.3 3.3V3zM4 18h16v2H4z"/></svg>',
    youtube: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12 31 31 0 0 0 1 16.8a3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8zM9.7 15.1V8.9L15.5 12l-5.8 3.1z"/></svg>'
  };

  /* ------------------------------------------------------------------
     Placeholder SVG gradasi (dipakai bila foto asli belum ada)
     GANTI DENGAN FOTO ASLI: cukup taruh file di /assets/foto/ sesuai
     "src" di config.js — placeholder ini otomatis tidak dipakai lagi.
     ------------------------------------------------------------------ */
  var GRADIENTS = [
    ["#ff6fae", "#b05cff"], ["#b05cff", "#5fd4ff"], ["#5fd4ff", "#ff6fae"],
    ["#ffd23f", "#ff6fae"], ["#7b5cff", "#ff8fc7"], ["#ff8fc7", "#ffd23f"]
  ];
  function placeholderSVG(w, h, title, sub, idx) {
    var g = GRADIENTS[idx % GRADIENTS.length];
    var fs = Math.round(Math.min(w, h) / 12);
    var svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + " " + h + '">' +
      '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + g[0] + '"/><stop offset="1" stop-color="' + g[1] + '"/></linearGradient>' +
      '<pattern id="d" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="9" cy="9" r="2.2" fill="#fff" fill-opacity=".18"/></pattern></defs>' +
      '<rect width="100%" height="100%" fill="url(#g)"/><rect width="100%" height="100%" fill="url(#d)"/>' +
      '<text x="50%" y="44%" text-anchor="middle" font-family="sans-serif" font-weight="700" font-size="' + fs * 2 + '" fill="#fff" fill-opacity=".85">踊</text>' +
      '<text x="50%" y="62%" text-anchor="middle" font-family="sans-serif" font-weight="700" font-size="' + fs * 0.62 + '" fill="#fff">' + esc(title) + "</text>" +
      '<text x="50%" y="70%" text-anchor="middle" font-family="sans-serif" font-size="' + fs * 0.45 + '" fill="#fff" fill-opacity=".85">' + esc(sub) + "</text>" +
      "</svg>";
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }

  /* ------------------------------------------------------------------
     1. Kelopak sakura jatuh (dimatikan bila prefers-reduced-motion)
     ------------------------------------------------------------------ */
  var sakuraBox = $(".sakura");
  function rand(min, max) { return Math.random() * (max - min) + min; }

  function startSakura() {
    if (!sakuraBox || reduceMotionQuery.matches) return;
    sakuraBox.innerHTML = "";
    var count = window.innerWidth < 768 ? 14 : 26;
    var frag = document.createDocumentFragment();
    for (var i = 0; i < count; i++) {
      var p = document.createElement("span");
      p.className = "petal";
      p.style.left = rand(-5, 100) + "vw";
      p.style.setProperty("--size", rand(9, 18).toFixed(1) + "px");
      p.style.setProperty("--dur", rand(9, 18).toFixed(1) + "s");
      p.style.setProperty("--delay", (-rand(0, 18)).toFixed(1) + "s"); // negatif → langsung tersebar
      p.style.setProperty("--drift", rand(-60, 160).toFixed(0) + "px");
      p.style.setProperty("--spin", rand(240, 720).toFixed(0) + "deg");
      p.style.setProperty("--op", rand(0.55, 0.95).toFixed(2));
      frag.appendChild(p);
    }
    sakuraBox.appendChild(frag);
  }
  function stopSakura() { if (sakuraBox) sakuraBox.innerHTML = ""; }

  function onMotionChange() { if (reduceMotionQuery.matches) stopSakura(); else startSakura(); }
  if (reduceMotionQuery.addEventListener) reduceMotionQuery.addEventListener("change", onMotionChange);
  else if (reduceMotionQuery.addListener) reduceMotionQuery.addListener(onMotionChange);

  /* ------------------------------------------------------------------
     2. Navbar: efek scroll, hamburger, link aktif
     ------------------------------------------------------------------ */
  function initNavbar() {
    var navbar = $("#navbar");
    var burger = $("#hamburger");
    var menu = $("#nav-menu");

    function onScroll() { navbar.classList.toggle("is-scrolled", window.scrollY > 10); }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    function setMenu(open) {
      menu.classList.toggle("is-open", open);
      burger.setAttribute("aria-expanded", String(open));
      burger.setAttribute("aria-label", open ? "Tutup menu" : "Buka menu");
    }
    burger.addEventListener("click", function () {
      setMenu(burger.getAttribute("aria-expanded") !== "true");
    });
    // Tutup menu setelah link diklik
    menu.addEventListener("click", function (e) { if (e.target.closest(".nav-link")) setMenu(false); });
    // Tutup dengan tombol Esc
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && menu.classList.contains("is-open")) { setMenu(false); burger.focus(); }
    });
    window.addEventListener("resize", function () { if (window.innerWidth >= 1024) setMenu(false); });

    // Tandai link aktif sesuai section yang sedang terlihat
    var links = $$(".nav-link");
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var id = entry.target.id;
          links.forEach(function (l) {
            var active = l.getAttribute("href") === "#" + id;
            l.classList.toggle("is-active", active);
            if (active) l.setAttribute("aria-current", "true"); else l.removeAttribute("aria-current");
          });
        });
      }, { rootMargin: "-45% 0px -50% 0px" });
      $$("main section[id]").forEach(function (s) { io.observe(s); });
    }
  }

  /* ------------------------------------------------------------------
     3. Link global dari config (Instagram, download dokumentasi)
     ------------------------------------------------------------------ */
  function activeDriveEvents() {
    return EVENTS.filter(function (e) { return !isPlaceholder(e.driveUrl); });
  }

  function openDriveModal() {
    var modal = $("#drive-modal");
    var list = $("#drive-modal-list");
    if (!modal || !list) return;
    var items = activeDriveEvents();
    list.innerHTML = items.map(function (ev) {
      return (
        '<li><a class="drive-item" href="' + esc(ev.driveUrl) + '" target="_blank" rel="noopener noreferrer">' +
          '<span class="drive-item__info"><strong>' + esc(ev.name) + "</strong>" +
          "<small>" + esc(ev.venue) + ", " + esc(ev.city) + "</small></span>" +
          '<span class="drive-item__cta">' + ICON.download + " Buka Drive</span>" +
        "</a></li>"
      );
    }).join("");
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    var closeBtn = $("#drive-close");
    if (closeBtn) closeBtn.focus();
  }

  function closeDriveModal() {
    var modal = $("#drive-modal");
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.style.overflow = "";
  }

  function bindDocButton(a, url) {
    if (!isPlaceholder(url)) {
      enableLink(a, url);
      a.dataset.driveModal = "";
      return;
    }
    if (activeDriveEvents().length > 0) {
      enableLink(a, "#dokumentasi");
      a.removeAttribute("target");
      a.dataset.driveModal = "1";
    } else {
      disableLink(a, "Link dokumentasi belum tersedia");
      a.dataset.driveModal = "";
    }
  }

  function initGlobalLinks() {
    if (CONFIG.INSTAGRAM_URL) $$(".js-instagram").forEach(function (a) { a.href = CONFIG.INSTAGRAM_URL; });
    $$(".js-download-doc").forEach(function (a) {
      bindDocButton(a, CONFIG.DOWNLOAD_DOKUMENTASI_URL);
      a.addEventListener("click", function (e) {
        if (a.dataset.driveModal === "1") { e.preventDefault(); openDriveModal(); }
      });
    });

    var modal = $("#drive-modal");
    if (modal) {
      $("#drive-close").addEventListener("click", closeDriveModal);
      modal.addEventListener("click", function (e) { if (e.target === modal) closeDriveModal(); });
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && !modal.hidden) closeDriveModal();
      });
    }
  }

  /* ------------------------------------------------------------------
     4. Event: urut tanggal + label otomatis
     ------------------------------------------------------------------ */
  function renderEvents() {
    var list = $("#event-list");
    if (!list) return;
    var today = new Date();
    today.setHours(0, 0, 0, 0);

    EVENTS.sort(function (a, b) { return parseDate(a.date) - parseDate(b.date); });

    list.innerHTML = EVENTS.map(function (ev, i) {
      var d = parseDate(ev.date);
      var past = d < today;
      var statusHTML = past
        ? '<span class="status status--past">Sudah Berlalu</span>'
        : '<span class="status status--upcoming">Akan Datang</span>';
      var monthShort = fmtMonth.format(d).replace(".", "");
      return (
        '<li class="event-card reveal ' + (past ? "is-past" : "is-upcoming") + '" style="transition-delay:' + (i % 3) * 80 + 'ms">' +
          '<div class="event-card__date" aria-hidden="true">' +
            '<span class="event-card__day">' + d.getDate() + "</span>" +
            '<span class="event-card__month">' + esc(monthShort) + "</span>" +
          "</div>" +
          '<div class="event-card__body">' +
            '<div class="event-card__status">' + statusHTML + "</div>" +
            '<h3 class="event-card__name">' + esc(ev.name) + "</h3>" +
            '<p class="event-card__meta">' + ICON.calendar + '<time datetime="' + esc(ev.date) + '">' + esc(fmtFull.format(d)) + "</time></p>" +
            '<p class="event-card__meta">' + ICON.pin + "<span>" + esc(ev.venue) + ", " + esc(ev.city) + "</span></p>" +
            '<div class="event-card__actions">' +
              '<button type="button" class="btn btn--small btn--outline js-see-docs" data-event="' + esc(ev.name) + '" aria-label="Lihat dokumentasi foto ' + esc(ev.name) + '">' +
                ICON.photo + " Lihat Galeri</button>" +
              (!isPlaceholder(ev.driveUrl)
                ? '<a class="btn btn--small btn--outline" href="' + esc(ev.driveUrl) + '" target="_blank" rel="noopener noreferrer" aria-label="Download dokumentasi ' + esc(ev.name) + ' di Google Drive">' + ICON.download + " Google Drive</a>"
                : "") +
            "</div>" +
          "</div>" +
        "</li>"
      );
    }).join("");

    // Tombol "Lihat Dokumentasi" → scroll ke galeri
    list.addEventListener("click", function (e) {
      var btn = e.target.closest(".js-see-docs");
      if (!btn) return;
      smoothScrollTo($("#galeri"));
    });
  }

  /* ------------------------------------------------------------------
     5. Setlist + pencarian
     ------------------------------------------------------------------ */
  function normalize(str) { return String(str).normalize("NFKC").toLowerCase(); }

  function renderSetlist() {
    var list = $("#setlist-list");
    var input = $("#setlist-search");
    var empty = $("#setlist-empty");
    var count = $("#setlist-count");
    if (!list) return;

    list.innerHTML = SETLIST.map(function (song, i) {
      return (
        '<li class="track" data-search="' + esc(normalize(song.title + " " + song.artist)) + '">' +
          '<span class="track__num">' + String(i + 1).padStart(2, "0") + "</span>" +
          '<span class="track__info"><span class="track__title">' + esc(song.title) + "</span>" +
          '<span class="track__artist track__artist--mobile">' + esc(song.artist) + "</span></span>" +
        "</li>"
      );
    }).join("");

    // Di tablet ke atas, artis tampil di kolom terpisah (lihat CSS grid 3 kolom)
    rebuildArtistColumn();
    window.addEventListener("resize", rebuildArtistColumn);

    function updateCount(shown) {
      count.textContent = shown === SETLIST.length
        ? SETLIST.length + " lagu · dikurasi oleh Katon Odottemita"
        : "Menampilkan " + shown + " dari " + SETLIST.length + " lagu";
    }
    updateCount(SETLIST.length);

    input.addEventListener("input", function () {
      var q = normalize(input.value.trim());
      var shown = 0;
      $$(".track", list).forEach(function (row) {
        var match = !q || row.getAttribute("data-search").indexOf(q) !== -1;
        row.hidden = !match;
        if (match) shown++;
      });
      empty.hidden = shown !== 0;
      updateCount(shown);
    });
  }

  // Pindahkan nama artis ke kolom ke-3 di layar ≥ 768px, kembalikan di mobile
  function rebuildArtistColumn() {
    var wide = window.innerWidth >= 768;
    $$("#setlist-list .track").forEach(function (row) {
      var artist = row.querySelector(".track__artist");
      if (!artist) return;
      var info = row.querySelector(".track__info");
      if (wide && artist.parentNode === info) row.appendChild(artist);
      else if (!wide && artist.parentNode === row) info.appendChild(artist);
    });
  }

  /* ------------------------------------------------------------------
     6. Galeri foto + filter + tombol download
     ------------------------------------------------------------------ */
  var currentFilter = ALL;

  function renderGallery() {
    var gallery = $("#gallery");
    var filters = $("#gallery-filters");
    if (!gallery) return;

    // Tombol filter (jika ada di DOM)
    if (filters) {
      var names = [ALL].concat(EVENTS.map(function (e) { return e.name; }));
      filters.innerHTML = names.map(function (n) {
        return '<button type="button" class="filter-btn" data-filter="' + esc(n) + '" aria-pressed="' + (n === ALL) + '">' + esc(n) + "</button>";
      }).join("");
      filters.addEventListener("click", function (e) {
        var b = e.target.closest(".filter-btn");
        if (b) applyFilter(b.getAttribute("data-filter"));
      });
    }

    // Hitung nomor urut foto per event (untuk nama file download yang rapi)
    var perEvent = {};
    gallery.innerHTML = PHOTOS.map(function (ph, i) {
      var ev = findEvent(ph.event);
      var slug = ev ? ev.id : slugify(ph.event || "foto");
      perEvent[slug] = (perEvent[slug] || 0) + 1;
      var ext = (ph.src.split(".").pop() || "jpg").split("?")[0];
      var dlName = ph.download || "katon-odottemita-" + slug + "-" + String(perEvent[slug]).padStart(2, "0") + "." + ext;
      var w = ph.width || 1200, h = ph.height || 800;
      var alt = (ph.caption || "Dokumentasi") + " — " + ph.event + " oleh Katon Odottemita";
      var fallback = placeholderSVG(w, h, ph.event, "GANTI DENGAN FOTO ASLI", i);
      ph._fallback = fallback;
      ph._alt = alt;
      ph._dl = dlName;

      return (
        '<figure class="photo reveal" data-index="' + i + '" data-event="' + esc(ph.event) + '">' +
          '<button type="button" class="photo__open" aria-label="Perbesar foto dokumentasi ' + esc(ph.event) + '">' +
            '<img src="' + esc(ph.src) + '" data-fallback="' + esc(fallback) + '" alt="' + esc(alt) + '" width="' + w + '" height="' + h + '" loading="lazy" decoding="async">' +
          "</button>" +
          '<a class="photo__dl" href="' + esc(ph.src) + '" download="' + esc(dlName) + '" aria-label="Download foto dokumentasi ' + esc(ph.event) + '">' + ICON.download + "</a>" +
        "</figure>"
      );
    }).join("");

    // Jika file foto belum ada → tampilkan placeholder SVG gradasi
    $$("img[data-fallback]", gallery).forEach(function (img) {
      function useFallback() {
        if (img.dataset.failed) return;
        img.dataset.failed = "1";
        img.src = img.getAttribute("data-fallback");
        var fig = img.closest(".photo");
        if (fig) PHOTOS[+fig.dataset.index]._broken = true;
      }
      img.addEventListener("error", useFallback);
      if (img.complete && img.naturalWidth === 0 && img.currentSrc) useFallback();
    });

    // Klik foto → buka lightbox
    gallery.addEventListener("click", function (e) {
      var btn = e.target.closest(".photo__open");
      if (!btn) return;
      openLightbox(+btn.parentNode.getAttribute("data-index"));
    });

    applyFilter(ALL, true);
  }

  function applyFilter(name, silent) {
    currentFilter = name || ALL;
    var shown = 0;
    $$("#gallery .photo").forEach(function (fig) {
      var match = currentFilter === ALL || fig.getAttribute("data-event") === currentFilter;
      fig.hidden = !match;
      if (match) shown++;
    });
    $$("#gallery-filters .filter-btn").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-filter") === currentFilter));
    });
    $("#gallery-empty").hidden = shown !== 0;

    // Teks info
    var info = $("#gallery-info");
    if (info) {
      info.textContent = currentFilter === ALL
        ? "Menampilkan semua " + shown + " foto"
        : "Menampilkan " + shown + " foto dari “" + currentFilter + "”";
    }

    // Tombol "Download Semua" (link folder Google Drive atau modal daftar folder)
    var dlAll = $("#gallery-download-all");
    if (dlAll) {
      var ev = findEvent(currentFilter);
      var url = ev ? ev.driveUrl : CONFIG.DOWNLOAD_DOKUMENTASI_URL;
      dlAll.querySelector("span").textContent = ev ? "Download Semua Foto Event Ini" : "Download Semua Dokumentasi";
      bindDocButton(dlAll, url);
      if (!dlAll.dataset.modalBound) {
        dlAll.dataset.modalBound = "1";
        dlAll.addEventListener("click", function (e) {
          if (dlAll.dataset.driveModal === "1") { e.preventDefault(); openDriveModal(); }
        });
      }
    }

    // Pastikan foto yang baru tampil ikut ter-reveal
    if (!silent) observeReveal();
  }

  /* ------------------------------------------------------------------
     7. Lightbox (next/prev, close, keyboard, swipe)
     ------------------------------------------------------------------ */
  var lb = {
    el: null, img: null, caption: null, counter: null, download: null,
    list: [], pos: 0, lastFocus: null, touchX: 0, touchY: 0
  };

  function visibleIndexes() {
    return $$("#gallery .photo").filter(function (f) { return !f.hidden; })
      .map(function (f) { return +f.getAttribute("data-index"); });
  }

  function showLightbox() {
    var ph = PHOTOS[lb.list[lb.pos]];
    if (!ph) return;
    lb.img.src = ph._broken ? ph._fallback : ph.src;
    lb.img.alt = ph._alt;
    lb.img.onerror = function () { lb.img.onerror = null; ph._broken = true; lb.img.src = ph._fallback; };
    lb.caption.textContent = "";
    lb.caption.hidden = true;
    lb.counter.textContent = (lb.pos + 1) + " / " + lb.list.length;
    lb.download.href = ph.src;
    lb.download.setAttribute("download", ph._dl);
    var single = lb.list.length < 2;
    $("#lb-prev").hidden = single;
    $("#lb-next").hidden = single;
  }

  function openLightbox(index) {
    lb.list = visibleIndexes();
    lb.pos = Math.max(0, lb.list.indexOf(index));
    lb.lastFocus = document.activeElement;
    lb.el.hidden = false;
    document.body.style.overflow = "hidden";
    showLightbox();
    $("#lb-close").focus();
  }

  function closeLightbox() {
    lb.el.hidden = true;
    document.body.style.overflow = "";
    lb.img.src = "";
    if (lb.lastFocus) lb.lastFocus.focus();
  }

  function stepLightbox(dir) {
    if (lb.list.length < 2) return;
    lb.pos = (lb.pos + dir + lb.list.length) % lb.list.length;
    showLightbox();
  }

  function initLightbox() {
    lb.el = $("#lightbox");
    lb.img = $("#lb-img");
    lb.caption = $("#lb-caption");
    lb.counter = $("#lb-counter");
    lb.download = $("#lb-download");
    if (!lb.el) return;

    $("#lb-close").addEventListener("click", closeLightbox);
    $("#lb-prev").addEventListener("click", function () { stepLightbox(-1); });
    $("#lb-next").addEventListener("click", function () { stepLightbox(1); });

    // Klik area gelap di luar foto → tutup
    lb.el.addEventListener("click", function (e) {
      if (e.target === lb.el || e.target.classList.contains("lightbox__figure")) closeLightbox();
    });

    // Keyboard: Esc, panah kiri/kanan, dan jebakan fokus (Tab)
    document.addEventListener("keydown", function (e) {
      if (lb.el.hidden) return;
      if (e.key === "Escape") closeLightbox();
      else if (e.key === "ArrowLeft") stepLightbox(-1);
      else if (e.key === "ArrowRight") stepLightbox(1);
      else if (e.key === "Tab") {
        var focusables = $$("button:not([hidden]), a[href]", lb.el);
        var first = focusables[0], last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    // Swipe di HP
    lb.el.addEventListener("touchstart", function (e) {
      lb.touchX = e.changedTouches[0].clientX;
      lb.touchY = e.changedTouches[0].clientY;
    }, { passive: true });
    lb.el.addEventListener("touchend", function (e) {
      var dx = e.changedTouches[0].clientX - lb.touchX;
      var dy = e.changedTouches[0].clientY - lb.touchY;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) stepLightbox(dx < 0 ? 1 : -1);
    }, { passive: true });
  }

  /* ------------------------------------------------------------------
     8. Video YouTube (lazy load: iframe dimuat saat diklik)
     ------------------------------------------------------------------ */
  function validYoutubeId(id) { return /^[A-Za-z0-9_-]{11}$/.test(id || "") && !isPlaceholder(id); }

  function renderVideos() {
    var wrap = $("#video-list");
    if (!wrap) return;
    var docUrl = CONFIG.DOWNLOAD_DOKUMENTASI_URL;
    var docReady = !isPlaceholder(docUrl);

    wrap.innerHTML = VIDEOS.map(function (v, i) {
      var ok = validYoutubeId(v.youtubeId);
      var media = ok
        ? '<button type="button" class="video-card__play" data-id="' + esc(v.youtubeId) + '" data-title="' + esc(v.title) + '" aria-label="Putar video: ' + esc(v.title) + '">' +
            '<img src="https://img.youtube.com/vi/' + esc(v.youtubeId) + '/hqdefault.jpg" alt="Thumbnail video ' + esc(v.title) + '" width="480" height="360" loading="lazy" decoding="async">' +
            '<span class="play-icon" aria-hidden="true"></span></button>'
        : '<div class="video-card__play is-disabled" role="img" aria-label="Video ' + esc(v.title) + ' segera hadir">' +
            '<span class="video-thumb-placeholder"><span lang="ja">踊ってみた</span></span>' +
            '<span class="play-icon" aria-hidden="true"></span>' +
            '<span class="badge badge--yellow video-card__soon">Segera Hadir</span></div>';

      var watch = ok
        ? '<a class="btn btn--small btn--outline" href="https://www.youtube.com/watch?v=' + esc(v.youtubeId) + '" target="_blank" rel="noopener noreferrer">' + ICON.youtube + " Tonton di YouTube</a>"
        : '<a class="btn btn--small btn--outline is-disabled" aria-disabled="true" tabindex="-1" title="Video belum tersedia">' + ICON.youtube + " Tonton di YouTube</a>";

      var ev = findEvent(v.event);
      var cardDocUrl = (ev && !isPlaceholder(ev.driveUrl)) ? ev.driveUrl : docUrl;
      var cardDocReady = !isPlaceholder(cardDocUrl);

      var dl = cardDocReady
        ? '<a class="btn btn--small btn--yellow" href="' + esc(cardDocUrl) + '" target="_blank" rel="noopener noreferrer">' + ICON.download + " Download Dokumentasi</a>"
        : (activeDriveEvents().length > 0
          ? '<a class="btn btn--small btn--yellow js-open-drive-modal" href="#dokumentasi">' + ICON.download + " Download Dokumentasi</a>"
          : '<a class="btn btn--small btn--yellow is-disabled" aria-disabled="true" tabindex="-1" title="Link dokumentasi belum tersedia">' + ICON.download + " Download Dokumentasi</a>");

      return (
        '<article class="video-card reveal" style="transition-delay:' + (i % 3) * 80 + 'ms">' +
          '<div class="video-card__media">' + media + "</div>" +
          '<div class="video-card__body">' +
            '<span class="badge badge--purple">' + esc(v.event) + "</span>" +
            '<h3 class="video-card__title">' + esc(v.title) + "</h3>" +
            '<div class="video-card__actions">' + watch + dl + "</div>" +
          "</div>" +
        "</article>"
      );
    }).join("");

    // Klik thumbnail → ganti dengan iframe youtube-nocookie, atau buka modal Drive
    wrap.addEventListener("click", function (e) {
      var modalLink = e.target.closest(".js-open-drive-modal");
      if (modalLink) {
        e.preventDefault();
        openDriveModal();
        return;
      }
      var btn = e.target.closest("button.video-card__play");
      if (!btn) return;
      var iframe = document.createElement("iframe");
      iframe.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(btn.dataset.id) + "?autoplay=1&rel=0";
      iframe.title = btn.dataset.title;
      iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
      iframe.allowFullscreen = true;
      iframe.referrerPolicy = "strict-origin-when-cross-origin";
      btn.replaceWith(iframe);
      iframe.focus();
    });
  }

  /* ------------------------------------------------------------------
     9. Counter statistik (dihitung dari CONFIG)
     ------------------------------------------------------------------ */
  function initCounters() {
    var values = {
      first: 1,
      events: EVENTS.filter(function (e) { return parseDate(e.date).getFullYear() === 2026; }).length,
      songs: SETLIST.length
    };
    var counters = $$(".counter");
    counters.forEach(function (el) { el.dataset.target = values[el.dataset.count] || 0; });

    function animate(el) {
      var target = +el.dataset.target;
      if (reduceMotionQuery.matches || target <= 1) { el.textContent = target; return; }
      var start = null, dur = 1400;
      function tick(t) {
        if (!start) start = t;
        var p = Math.min((t - start) / dur, 1);
        var eased = 1 - Math.pow(1 - p, 3); // easeOutCubic
        el.textContent = Math.round(eased * target);
        if (p < 1) requestAnimationFrame(tick);
      }
      el.textContent = "0";
      requestAnimationFrame(tick);
    }

    if (!("IntersectionObserver" in window)) { counters.forEach(function (el) { el.textContent = el.dataset.target; }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { animate(entry.target); io.unobserve(entry.target); }
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { io.observe(el); });
  }

  /* ------------------------------------------------------------------
     10. Animasi fade-in saat scroll
     ------------------------------------------------------------------ */
  var revealIO = null;
  function observeReveal() {
    var items = $$(".reveal:not(.is-visible):not([data-observed])");
    if (!revealIO || reduceMotionQuery.matches) {
      items.forEach(function (el) { el.classList.add("is-visible"); });
      return;
    }
    items.forEach(function (el) { el.setAttribute("data-observed", ""); revealIO.observe(el); });
  }
  function initReveal() {
    if ("IntersectionObserver" in window) {
      revealIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var el = entry.target;
          el.classList.add("is-visible");
          revealIO.unobserve(el);
          // Hapus jeda animasi setelah muncul agar efek hover tetap responsif
          if (el.style.transitionDelay) setTimeout(function () { el.style.transitionDelay = ""; }, 900);
        });
      }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    }
    observeReveal();
  }

  /* ------------------------------------------------------------------
     11. Mode gelap / terang (tanpa localStorage — ikuti sistem + toggle)
     ------------------------------------------------------------------ */
  function initTheme() {
    var btn = $("#theme-toggle");
    var metaTheme = $('meta[name="theme-color"]');
    var darkQuery = window.matchMedia("(prefers-color-scheme: dark)");
    var manual = false;

    function applyTheme(dark) {
      document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
      if (btn) {
        btn.setAttribute("aria-pressed", String(dark));
        btn.setAttribute("aria-label", dark ? "Aktifkan mode terang" : "Aktifkan mode gelap");
      }
      if (metaTheme) metaTheme.setAttribute("content", dark ? "#07142e" : "#2484e0");
    }

    applyTheme(darkQuery.matches);

    if (btn) {
      btn.addEventListener("click", function () {
        manual = true;
        var isDark = document.documentElement.getAttribute("data-theme") === "dark";
        applyTheme(!isDark);
      });
    }

    function onSystemChange(e) { if (!manual) applyTheme(e.matches); }
    if (darkQuery.addEventListener) darkQuery.addEventListener("change", onSystemChange);
    else if (darkQuery.addListener) darkQuery.addListener(onSystemChange);
  }

  /* ------------------------------------------------------------------
     Jalankan semuanya
     ------------------------------------------------------------------ */
  function init() {
    initTheme();
    initNavbar();
    initGlobalLinks();
    renderEvents();
    renderSetlist();
    renderGallery();
    initLightbox();
    renderVideos();
    initCounters();
    initReveal();
    startSakura();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
