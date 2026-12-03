/* =====================================================================
   KATON ODOTTEMITA — LOGIKA PANEL ADMIN (TERHUBUNG GITHUB API)
   - Tanpa localStorage/sessionStorage: token hanya disimpan di memori
     selama tab aktif dan langsung dihapus saat keluar / tutup tab.
   - Autentikasi diverifikasi langsung oleh GitHub (wajib punya izin push).
   - Perubahan di-commit ke js/config.js (dan foto baru ke assets/foto/)
     sehingga Vercel otomatis deploy ulang website publik.
   ===================================================================== */
(function () {
  "use strict";

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  // State di memori saja (tanpa storage browser)
  var state = {
    mode: null,       // "github" | "local"
    repo: "",
    branch: "main",
    basePath: "",     // contoh: "" atau "katon-odottemita/"
    token: "",
    config: null,
    pendingUploads: {}, // { "/assets/foto/nama.jpg": { base64: "...", previewUrl: "data:..." } }
    dirty: false
  };

  /* ------------------------------------------------------------------
     Helper umum
     ------------------------------------------------------------------ */
  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function cloneConfig(src) {
    var c = src || {};
    return {
      SITE_NAME: c.SITE_NAME || "Katon Odottemita",
      PENGELOLA: c.PENGELOLA || "Yamanishi",
      INSTAGRAM_URL: c.INSTAGRAM_URL || "",
      INSTAGRAM_HANDLE: c.INSTAGRAM_HANDLE || "",
      DOWNLOAD_DOKUMENTASI_URL: c.DOWNLOAD_DOKUMENTASI_URL || "",
      EVENTS: (c.EVENTS || []).map(function (e) {
        return { id: e.id || "", name: e.name || "", date: e.date || "", venue: e.venue || "", city: e.city || "", driveUrl: e.driveUrl || "" };
      }),
      SETLIST: (c.SETLIST || []).map(function (s) {
        return { title: s.title || "", artist: s.artist || "" };
      }),
      PHOTOS: (c.PHOTOS || []).map(function (p) {
        return { src: p.src || "", event: p.event || "", caption: p.caption || "", width: p.width || 1024, height: p.height || 678 };
      }),
      VIDEOS: (c.VIDEOS || []).map(function (v) {
        return { title: v.title || "", event: v.event || "", youtubeId: v.youtubeId || "" };
      })
    };
  }

  function slugify(str) {
    return String(str || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "item";
  }

  // Ambil 11 karakter ID dari link YouTube apa pun atau kembalikan apa adanya
  function extractYoutubeId(raw) {
    var s = String(raw || "").trim();
    var m = s.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([A-Za-z0-9_-]{11})/);
    return m ? m[1] : s;
  }

  // UTF-8 string → Base64 (aman untuk huruf Jepang)
  function utf8ToBase64(str) {
    var bytes = new TextEncoder().encode(str);
    var bin = "";
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }

  function base64ToUtf8(b64) {
    var bin = atob(b64.replace(/\s/g, ""));
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  function showToast(msg, type) {
    var el = $("#toast");
    el.textContent = msg;
    el.className = "toast" + (type === "error" ? " is-error" : type === "info" ? " is-info" : "");
    el.hidden = false;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function setDirty(isDirty) {
    state.dirty = isDirty;
    var ind = $("#dirty-indicator");
    var pendingCount = Object.keys(state.pendingUploads).length;
    if (!isDirty) {
      ind.textContent = "Semua perubahan sudah tersimpan.";
      ind.classList.remove("is-dirty");
    } else {
      ind.textContent = "Ada perubahan belum dipublish" + (pendingCount ? " (termasuk " + pendingCount + " foto baru)." : ".");
      ind.classList.add("is-dirty");
    }
  }

  function updateCounts() {
    $("#count-events").textContent = state.config.EVENTS.length;
    $("#count-setlist").textContent = state.config.SETLIST.length;
    $("#count-photos").textContent = state.config.PHOTOS.length;
    $("#count-videos").textContent = state.config.VIDEOS.length;
  }

  /* ------------------------------------------------------------------
     GitHub API Helper
     ------------------------------------------------------------------ */
  function ghHeaders() {
    return {
      "Authorization": "Bearer " + state.token,
      "Accept": "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json"
    };
  }

  function repoPath(relPath) {
    var clean = relPath.replace(/^\/+/, "");
    return state.basePath ? state.basePath + clean : clean;
  }

  function ghRequest(endpoint, options) {
    return fetch("https://api.github.com" + endpoint, options || { headers: ghHeaders() })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          if (!res.ok) {
            var err = new Error(data.message || ("HTTP " + res.status));
            err.status = res.status;
            throw err;
          }
          return data;
        });
      });
  }

  function ghGetFile(relPath) {
    var p = repoPath(relPath);
    return ghRequest("/repos/" + state.repo + "/contents/" + encodeURI(p) + "?ref=" + encodeURIComponent(state.branch));
  }

  function ghPutFile(relPath, base64Content, message, sha) {
    var p = repoPath(relPath);
    var body = { message: message, content: base64Content, branch: state.branch };
    if (sha) body.sha = sha;
    return ghRequest("/repos/" + state.repo + "/contents/" + encodeURI(p), {
      method: "PUT",
      headers: ghHeaders(),
      body: JSON.stringify(body)
    });
  }

  /* ------------------------------------------------------------------
     Serialisasi js/config.js yang rapi & valid
     ------------------------------------------------------------------ */
  function generateConfigFile(cfg) {
    return (
      "/* =====================================================================\n" +
      "   KATON ODOTTEMITA — FILE KONFIGURASI\n" +
      "   Diperbarui melalui Panel Admin (/admin).\n" +
      "   ===================================================================== */\n\n" +
      "window.CONFIG = " + JSON.stringify(cfg, null, 2) + ";\n"
    );
  }

  /* ------------------------------------------------------------------
     Kompres foto di browser sebelum diunggah (maks lebar 1600 px, JPEG 0.82)
     ------------------------------------------------------------------ */
  function compressImage(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onerror = function () { reject(new Error("Gagal membaca file gambar.")); };
      reader.onload = function (ev) {
        var img = new Image();
        img.onerror = function () { reject(new Error("File bukan gambar yang valid.")); };
        img.onload = function () {
          var maxW = 1600;
          var w = img.naturalWidth;
          var h = img.naturalHeight;
          if (w > maxW) {
            h = Math.round(h * (maxW / w));
            w = maxW;
          }
          var canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          var ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, w, h);
          var dataUrl = canvas.toDataURL("image/jpeg", 0.82);
          resolve({
            dataUrl: dataUrl,
            base64: dataUrl.split(",")[1],
            width: w,
            height: h
          });
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  /* ------------------------------------------------------------------
     Login & Logout
     ------------------------------------------------------------------ */
  function enterAdmin(mode) {
    state.mode = mode;
    $("#auth-screen").hidden = true;
    $("#admin-app").hidden = false;

    var badge = $("#mode-badge");
    if (mode === "github") {
      badge.textContent = "Terhubung: " + state.repo + " (" + state.branch + ")";
      badge.classList.remove("is-local");
      $("#btn-publish").textContent = "Simpan & Publish";
      $("#btn-publish-bottom").textContent = "Simpan & Publish";
    } else {
      badge.textContent = "Mode Preview Lokal (Simpan = Unduh config.js)";
      badge.classList.add("is-local");
      $("#btn-publish").textContent = "Unduh config.js";
      $("#btn-publish-bottom").textContent = "Unduh config.js";
    }

    renderAll();
    setDirty(false);
  }

  function initAuth() {
    var form = $("#login-form");
    var errBox = $("#login-error");
    var btnLogin = $("#btn-login");

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      errBox.hidden = true;

      var repo = $("#gh-repo").value.trim().replace(/^https?:\/\/github\.com\//i, "").replace(/\.git$/i, "").replace(/\/+$/, "");
      var branch = $("#gh-branch").value.trim() || "main";
      var base = $("#gh-base").value.trim().replace(/^\/+|\/+$/g, "");
      var token = $("#gh-token").value.trim();

      if (!/^[^/\s]+\/[^/\s]+$/.test(repo)) {
        errBox.textContent = "Format repository harus username/nama-repo (contoh: yamanishi/katon-odottemita).";
        errBox.hidden = false;
        return;
      }
      if (!token) {
        errBox.textContent = "Masukkan GitHub Personal Access Token terlebih dahulu.";
        errBox.hidden = false;
        return;
      }

      btnLogin.disabled = true;
      btnLogin.textContent = "Memverifikasi akses admin…";

      state.repo = repo;
      state.branch = branch;
      state.basePath = base ? base + "/" : "";
      state.token = token;

      // 1. Cek izin push ke repo (hanya admin/pemilik yang lolos)
      ghRequest("/repos/" + state.repo)
        .then(function (repoInfo) {
          if (!repoInfo.permissions || !repoInfo.permissions.push) {
            throw new Error("Token valid, tetapi akun ini tidak memiliki izin tulis (push) ke repository tersebut.");
          }
          // 2. Ambil js/config.js terbaru langsung dari GitHub
          return ghGetFile("js/config.js");
        })
        .then(function (fileData) {
          var code = base64ToUtf8(fileData.content);
          var match = code.match(/window\.CONFIG\s*=\s*(\{[\s\S]*\})\s*;?/);
          var parsed = null;
          if (match) {
            try { parsed = JSON.parse(match[1]); } catch (e) { parsed = null; }
          }
          state.config = cloneConfig(parsed || window.CONFIG);
          $("#gh-token").value = "";
          enterAdmin("github");
          showToast("Login berhasil! Data terbaru sudah dimuat dari GitHub.", "info");
        })
        .catch(function (err) {
          state.token = "";
          var msg = err.message || "Gagal terhubung ke GitHub.";
          if (err.status === 401) msg = "Token tidak valid atau sudah kedaluwarsa.";
          else if (err.status === 404) msg = "Repository, branch, atau file js/config.js tidak ditemukan. Cek kembali nama repo dan subfolder.";
          errBox.textContent = msg;
          errBox.hidden = false;
        })
        .finally(function () {
          btnLogin.disabled = false;
          btnLogin.textContent = "Masuk sebagai Admin";
        });
    });

    // Mode Preview Lokal (untuk uji coba UI admin sebelum push ke GitHub)
    $("#btn-local-mode").addEventListener("click", function () {
      state.config = cloneConfig(window.CONFIG);
      enterAdmin("local");
      showToast("Mode preview lokal aktif. Perubahan bisa diunduh sebagai file config.js.", "info");
    });

    // Logout: bersihkan token dari memori
    $("#btn-logout").addEventListener("click", function () {
      if (state.dirty && !confirm("Ada perubahan yang belum disimpan. Yakin ingin keluar?")) return;
      state.token = "";
      state.mode = null;
      state.pendingUploads = {};
      $("#admin-app").hidden = true;
      $("#auth-screen").hidden = false;
      $("#toast").hidden = true;
    });
  }

  /* ------------------------------------------------------------------
     Render semua tab
     ------------------------------------------------------------------ */
  function renderAll() {
    renderInfo();
    renderEvents();
    renderSetlist();
    renderPhotos();
    renderVideos();
    updateCounts();
  }

  function renderInfo() {
    var c = state.config;
    $("#cfg-site").value = c.SITE_NAME;
    $("#cfg-pengelola").value = c.PENGELOLA;
    $("#cfg-ig-url").value = c.INSTAGRAM_URL;
    $("#cfg-ig-handle").value = c.INSTAGRAM_HANDLE;
    $("#cfg-doc-url").value = c.DOWNLOAD_DOKUMENTASI_URL;
  }

  function eventOptionsHtml(selected) {
    var opts = state.config.EVENTS.map(function (ev) {
      return '<option value="' + esc(ev.name) + '"' + (ev.name === selected ? " selected" : "") + ">" + esc(ev.name) + "</option>";
    });
    if (selected && !state.config.EVENTS.some(function (e) { return e.name === selected; })) {
      opts.unshift('<option value="' + esc(selected) + '" selected>' + esc(selected) + "</option>");
    }
    return opts.join("");
  }

  function renderEvents() {
    var wrap = $("#admin-events");
    wrap.innerHTML = state.config.EVENTS.map(function (ev, i) {
      return (
        '<div class="item-card" data-idx="' + i + '">' +
          '<div class="item-card__head">' +
            '<span class="item-card__num">Event #' + (i + 1) + "</span>" +
            '<div class="item-card__tools">' +
              '<button type="button" class="btn btn--danger-outline btn--sm js-del-event" data-idx="' + i + '">Hapus</button>' +
            "</div>" +
          "</div>" +
          '<div class="field-row">' +
            '<div class="field"><label>Nama Event</label><input type="text" data-k="name" value="' + esc(ev.name) + '"></div>' +
            '<div class="field"><label>Tanggal (YYYY-MM-DD)</label><input type="date" data-k="date" value="' + esc(ev.date) + '"></div>' +
          "</div>" +
          '<div class="field-row">' +
            '<div class="field"><label>Tempat / Venue</label><input type="text" data-k="venue" value="' + esc(ev.venue) + '"></div>' +
            '<div class="field"><label>Kota / Kabupaten</label><input type="text" data-k="city" value="' + esc(ev.city) + '"></div>' +
          "</div>" +
          '<div class="field"><label>Link Google Drive Event (opsional)</label><input type="url" data-k="driveUrl" value="' + esc(ev.driveUrl) + '"></div>' +
        "</div>"
      );
    }).join("");
  }

  function renderSetlist() {
    var wrap = $("#admin-setlist");
    wrap.innerHTML = state.config.SETLIST.map(function (s, i) {
      return (
        '<div class="item-card" data-idx="' + i + '">' +
          '<div class="item-card__head">' +
            '<span class="item-card__num">#' + String(i + 1).padStart(2, "0") + "</span>" +
            '<div class="item-card__tools">' +
              '<button type="button" class="btn btn--outline btn--icon js-up-song" data-idx="' + i + '" aria-label="Naikkan" ' + (i === 0 ? "disabled" : "") + ">▲</button>" +
              '<button type="button" class="btn btn--outline btn--icon js-dn-song" data-idx="' + i + '" aria-label="Turunkan" ' + (i === state.config.SETLIST.length - 1 ? "disabled" : "") + ">▼</button>" +
              '<button type="button" class="btn btn--danger-outline btn--sm js-del-song" data-idx="' + i + '">Hapus</button>' +
            "</div>" +
          "</div>" +
          '<div class="field-row">' +
            '<div class="field"><label>Judul Lagu</label><input type="text" data-k="title" value="' + esc(s.title) + '"></div>' +
            '<div class="field"><label>Artis</label><input type="text" data-k="artist" value="' + esc(s.artist) + '"></div>' +
          "</div>" +
        "</div>"
      );
    }).join("");
  }

  function renderPhotos() {
    var wrap = $("#admin-photos");
    wrap.innerHTML = state.config.PHOTOS.map(function (ph, i) {
      var pending = state.pendingUploads[ph.src];
      var imgSrc = pending ? pending.previewUrl : ph.src;
      return (
        '<div class="photo-item" data-idx="' + i + '">' +
          '<img class="photo-item__img" src="' + esc(imgSrc) + '" alt="Foto ' + (i + 1) + '" loading="lazy">' +
          '<div class="photo-item__body">' +
            '<div class="photo-item__meta">' +
              "<span>" + ph.width + "×" + ph.height + "</span>" +
              (pending ? '<span class="badge-new">Baru</span>' : "") +
            "</div>" +
            '<div class="field"><label>Event</label><select data-k="event">' + eventOptionsHtml(ph.event) + "</select></div>" +
            '<button type="button" class="btn btn--danger-outline btn--sm js-del-photo" data-idx="' + i + '">Hapus dari Galeri</button>' +
          "</div>" +
        "</div>"
      );
    }).join("");
  }

  function renderVideos() {
    var wrap = $("#admin-videos");
    wrap.innerHTML = state.config.VIDEOS.map(function (v, i) {
      return (
        '<div class="item-card" data-idx="' + i + '">' +
          '<div class="item-card__head">' +
            '<span class="item-card__num">Video #' + (i + 1) + "</span>" +
            '<button type="button" class="btn btn--danger-outline btn--sm js-del-video" data-idx="' + i + '">Hapus</button>' +
          "</div>" +
          '<div class="field-row field-row--3">' +
            '<div class="field"><label>Judul Video</label><input type="text" data-k="title" value="' + esc(v.title) + '"></div>' +
            '<div class="field"><label>Event</label><select data-k="event">' + eventOptionsHtml(v.event) + "</select></div>" +
            '<div class="field"><label>Link / ID YouTube</label><input type="text" data-k="youtubeId" value="' + esc(v.youtubeId) + '" placeholder="https://youtu.be/... atau ID"></div>' +
          "</div>" +
        "</div>"
      );
    }).join("");
  }

  /* ------------------------------------------------------------------
     Event listener untuk semua edit & tombol CRUD
     ------------------------------------------------------------------ */
  function initEditorEvents() {
    // Tab switching
    $$(".tab").forEach(function (tab) {
      tab.addEventListener("click", function () {
        var target = tab.dataset.tab;
        $$(".tab").forEach(function (t) {
          var active = t === tab;
          t.classList.toggle("is-active", active);
          t.setAttribute("aria-selected", String(active));
        });
        $$(".panel").forEach(function (p) { p.hidden = p.id !== "tab-" + target; });
      });
    });

    // Tab Info
    [
      ["#cfg-site", "SITE_NAME"],
      ["#cfg-pengelola", "PENGELOLA"],
      ["#cfg-ig-url", "INSTAGRAM_URL"],
      ["#cfg-ig-handle", "INSTAGRAM_HANDLE"],
      ["#cfg-doc-url", "DOWNLOAD_DOKUMENTASI_URL"]
    ].forEach(function (pair) {
      $(pair[0]).addEventListener("input", function (e) {
        state.config[pair[1]] = e.target.value;
        setDirty(true);
      });
    });

    // Tab Events
    $("#btn-add-event").addEventListener("click", function () {
      var today = new Date().toISOString().slice(0, 10);
      state.config.EVENTS.push({
        id: "event-baru-" + (state.config.EVENTS.length + 1),
        name: "Event Baru",
        date: today,
        venue: "",
        city: "",
        driveUrl: "https://drive.google.com/drive/folders/GANTI_ID_FOLDER"
      });
      renderEvents();
      renderPhotos();
      renderVideos();
      updateCounts();
      setDirty(true);
    });

    $("#admin-events").addEventListener("input", function (e) {
      var card = e.target.closest(".item-card");
      if (!card) return;
      var ev = state.config.EVENTS[+card.dataset.idx];
      var k = e.target.dataset.k;
      if (!ev || !k) return;
      ev[k] = e.target.value;
      if (k === "name") ev.id = slugify(ev.name);
      setDirty(true);
    });

    $("#admin-events").addEventListener("click", function (e) {
      var del = e.target.closest(".js-del-event");
      if (!del) return;
      if (!confirm("Hapus event ini?")) return;
      state.config.EVENTS.splice(+del.dataset.idx, 1);
      renderEvents();
      renderPhotos();
      renderVideos();
      updateCounts();
      setDirty(true);
    });

    // Tab Setlist
    $("#btn-add-song").addEventListener("click", function () {
      state.config.SETLIST.push({ title: "", artist: "" });
      renderSetlist();
      updateCounts();
      setDirty(true);
    });

    $("#admin-setlist").addEventListener("input", function (e) {
      var card = e.target.closest(".item-card");
      if (!card) return;
      var s = state.config.SETLIST[+card.dataset.idx];
      if (s && e.target.dataset.k) {
        s[e.target.dataset.k] = e.target.value;
        setDirty(true);
      }
    });

    $("#admin-setlist").addEventListener("click", function (e) {
      var up = e.target.closest(".js-up-song");
      var dn = e.target.closest(".js-dn-song");
      var del = e.target.closest(".js-del-song");
      var list = state.config.SETLIST;
      if (up) {
        var i = +up.dataset.idx;
        if (i > 0) { var t = list[i - 1]; list[i - 1] = list[i]; list[i] = t; renderSetlist(); setDirty(true); }
      } else if (dn) {
        var j = +dn.dataset.idx;
        if (j < list.length - 1) { var t2 = list[j + 1]; list[j + 1] = list[j]; list[j] = t2; renderSetlist(); setDirty(true); }
      } else if (del) {
        list.splice(+del.dataset.idx, 1);
        renderSetlist();
        updateCounts();
        setDirty(true);
      }
    });

    // Tab Photos (upload + kompres otomatis)
    $("#photo-upload").addEventListener("change", function (e) {
      var files = Array.prototype.slice.call(e.target.files || []);
      if (!files.length) return;
      var defaultEvent = state.config.EVENTS[0] ? state.config.EVENTS[0].name : "Katon Odottemita";
      showToast("Mengompres " + files.length + " foto…", "info");

      Promise.all(files.map(function (file, idx) {
        return compressImage(file).then(function (res) {
          var name = "foto-" + Date.now() + "-" + (idx + 1) + ".jpg";
          var src = "/assets/foto/" + name;
          state.pendingUploads[src] = { base64: res.base64, previewUrl: res.dataUrl };
          state.config.PHOTOS.unshift({
            src: src,
            event: defaultEvent,
            caption: "",
            width: res.width,
            height: res.height
          });
        });
      })).then(function () {
        e.target.value = "";
        renderPhotos();
        updateCounts();
        setDirty(true);
        showToast(files.length + " foto siap! Klik “Simpan & Publish” untuk mengunggah ke GitHub.", "info");
      }).catch(function (err) {
        showToast(err.message || "Gagal memproses foto.", "error");
      });
    });

    $("#admin-photos").addEventListener("change", function (e) {
      var item = e.target.closest(".photo-item");
      if (!item) return;
      var ph = state.config.PHOTOS[+item.dataset.idx];
      if (ph && e.target.dataset.k) {
        ph[e.target.dataset.k] = e.target.value;
        setDirty(true);
      }
    });

    $("#admin-photos").addEventListener("click", function (e) {
      var del = e.target.closest(".js-del-photo");
      if (!del) return;
      var idx = +del.dataset.idx;
      var ph = state.config.PHOTOS[idx];
      if (ph && state.pendingUploads[ph.src]) delete state.pendingUploads[ph.src];
      state.config.PHOTOS.splice(idx, 1);
      renderPhotos();
      updateCounts();
      setDirty(true);
    });

    // Tab Videos
    $("#btn-add-video").addEventListener("click", function () {
      var defaultEvent = state.config.EVENTS[0] ? state.config.EVENTS[0].name : "";
      state.config.VIDEOS.push({ title: "Highlight RPD", event: defaultEvent, youtubeId: "" });
      renderVideos();
      updateCounts();
      setDirty(true);
    });

    $("#admin-videos").addEventListener("input", function (e) {
      var card = e.target.closest(".item-card");
      if (!card) return;
      var v = state.config.VIDEOS[+card.dataset.idx];
      var k = e.target.dataset.k;
      if (!v || !k) return;
      if (k === "youtubeId") {
        var id = extractYoutubeId(e.target.value);
        v.youtubeId = id;
        if (id !== e.target.value) e.target.value = id;
      } else {
        v[k] = e.target.value;
      }
      setDirty(true);
    });

    $("#admin-videos").addEventListener("change", function (e) {
      var card = e.target.closest(".item-card");
      if (!card || e.target.tagName !== "SELECT") return;
      var v = state.config.VIDEOS[+card.dataset.idx];
      if (v) { v.event = e.target.value; setDirty(true); }
    });

    $("#admin-videos").addEventListener("click", function (e) {
      var del = e.target.closest(".js-del-video");
      if (!del) return;
      state.config.VIDEOS.splice(+del.dataset.idx, 1);
      renderVideos();
      updateCounts();
      setDirty(true);
    });
  }

  /* ------------------------------------------------------------------
     Simpan & Publish ke GitHub (atau Unduh config.js)
     ------------------------------------------------------------------ */
  function downloadConfigFile() {
    var content = generateConfigFile(state.config);
    var blob = new Blob([content], { type: "application/javascript;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "config.js";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(a.href);
    showToast("File config.js berhasil diunduh. Gantikan file js/config.js di folder proyekmu.", "info");
  }

  function publishToGithub() {
    if (state.mode !== "github") {
      downloadConfigFile();
      return;
    }

    var btns = [$("#btn-publish"), $("#btn-publish-bottom")];
    btns.forEach(function (b) { b.disabled = true; b.textContent = "Menyimpan…"; });
    showToast("Mengunggah perubahan ke GitHub…", "info");

    // 1. Unggah semua foto baru secara berurutan
    var photoKeys = Object.keys(state.pendingUploads);
    var chain = Promise.resolve();

    photoKeys.forEach(function (src) {
      chain = chain.then(function () {
        var rel = src.replace(/^\/+/, "");
        return ghPutFile(rel, state.pendingUploads[src].base64, "Admin: tambah foto " + rel)
          .then(function () { delete state.pendingUploads[src]; });
      });
    });

    // 2. Ambil SHA terbaru js/config.js lalu commit isi baru
    chain
      .then(function () { return ghGetFile("js/config.js"); })
      .then(function (fileData) {
        var content = generateConfigFile(state.config);
        return ghPutFile("js/config.js", utf8ToBase64(content), "Admin: perbarui konten website", fileData.sha);
      })
      .then(function () {
        renderPhotos();
        setDirty(false);
        showToast("Berhasil dipublish ke GitHub! Vercel akan memperbarui website publik dalam ~30 detik.");
      })
      .catch(function (err) {
        showToast("Gagal menyimpan ke GitHub: " + (err.message || err), "error");
      })
      .finally(function () {
        btns.forEach(function (b) { b.disabled = false; b.textContent = "Simpan & Publish"; });
      });
  }

  function initSaveButtons() {
    $("#btn-publish").addEventListener("click", publishToGithub);
    $("#btn-publish-bottom").addEventListener("click", publishToGithub);
    $("#btn-download-config").addEventListener("click", downloadConfigFile);
  }

  function init() {
    initAuth();
    initEditorEvents();
    initSaveButtons();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
