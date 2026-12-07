/* THALVORIX launch site — interactions. Pure vanilla JS, zero dependencies.
   Image data comes from assets/images.js (window.GEODE_IMAGES), generated
   from the real preview renders. Keys: "01".."10", each { pub, priv, name,
   stone, rarity, crystal }. */
(function () {
  "use strict";

  var IMAGES = window.GEODE_IMAGES || {};
  var ORDER = Object.keys(IMAGES).sort();

  /* ---------- toast ---------- */
  var toastEl = document.getElementById("toast");
  var toastTimer = null;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, 3200);
  }

  /* ---------- TBA links ---------- */
  document.querySelectorAll("[data-tba]").forEach(function (el) {
    el.addEventListener("click", function (ev) {
      ev.preventDefault();
      toast(el.getAttribute("data-tba") + " — link coming soon. Stay tuned.");
    });
  });

  /* ---------- mobile nav ---------- */
  var toggle = document.getElementById("navToggle");
  var links = document.getElementById("navLinks");
  if (toggle && links) {
    toggle.addEventListener("click", function () {
      var open = links.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    links.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () { links.classList.remove("open"); });
    });
  }

  /* ---------- flip helpers ---------- */
  function bindFlip(card) {
    if (!card) return;
    card.addEventListener("click", function () { card.classList.toggle("flipped"); });
    card.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        card.classList.toggle("flipped");
      }
    });
  }

  /* ---------- hero featured stone ---------- */
  var heroFlip = document.getElementById("heroFlip");
  var heroPub = document.getElementById("heroPublicImg");
  var heroPriv = document.getElementById("heroPrivateImg");
  var heroPubName = document.getElementById("heroPublicName");
  var heroPrivName = document.getElementById("heroPrivateName");
  var faceBtns = document.querySelectorAll(".face-btn");

  function setHeroFace(face) {
    if (!heroFlip) return;
    heroFlip.classList.toggle("flipped", face === "private");
    faceBtns.forEach(function (b) {
      b.classList.toggle("is-active", b.getAttribute("data-face") === face);
    });
  }
  faceBtns.forEach(function (b) {
    b.addEventListener("click", function (ev) {
      ev.stopPropagation();
      setHeroFace(b.getAttribute("data-face"));
    });
  });
  bindFlip(heroFlip);

  // Featured stone: prefer the Legendary item if present, else the first.
  var featured = null;
  ORDER.forEach(function (k) {
    var it = IMAGES[k];
    if (!featured) featured = it;
    if (it && (it.rarity || "").toLowerCase().indexOf("legendary") === 0) featured = it;
  });
  if (featured) {
    if (heroPub) { heroPub.src = featured.pub; heroPub.alt = featured.name + " — public face, raw " + (featured.stone || "stone") + " exterior"; }
    if (heroPriv) { heroPriv.src = featured.priv; heroPriv.alt = featured.name + " — private face, glowing " + (featured.crystal || "crystal") + " core interior"; }
    if (heroPubName) heroPubName.textContent = featured.name + " · " + (featured.stone || "Raw Stone");
    if (heroPrivName) heroPrivName.textContent = featured.name + " · " + (featured.crystal || "Crystal Core");
  }

  /* ---------- gallery ---------- */
  var gallery = document.getElementById("gallery");
  var note = document.getElementById("galleryNote");
  if (gallery) {
    if (ORDER.length === 0) {
      var empty = document.createElement("div");
      empty.className = "gallery-empty";
      empty.textContent = "Collection preview renders are being cut — check back soon.";
      gallery.appendChild(empty);
    } else {
      ORDER.forEach(function (key) {
        var it = IMAGES[key];
        var card = document.createElement("div");
        card.className = "flip-card reveal";
        card.tabIndex = 0;
        card.setAttribute("role", "button");
        card.setAttribute("aria-label", "Flip " + it.name + " between public and private face");
        card.innerHTML =
          '<div class="flip-inner">' +
            '<figure class="flip-face flip-front">' +
              '<img src="' + it.pub + '" alt="' + esc(it.name) + ' — public face, raw ' + esc(it.stone || "stone") + ' exterior" loading="lazy" width="1024" height="1024">' +
              '<figcaption><span class="face-tag">Public</span><span class="face-name">' + esc(it.name) + '</span></figcaption>' +
            '</figure>' +
            '<figure class="flip-face flip-back">' +
              '<img src="' + it.priv + '" alt="' + esc(it.name) + ' — private face, glowing ' + esc(it.crystal || "crystal") + ' core" loading="lazy" width="1024" height="1024">' +
              '<figcaption><span class="face-tag face-tag-private">Private</span><span class="face-name">' + esc(it.rarity || "") + ' · ' + esc(it.crystal || "") + '</span></figcaption>' +
            '</figure>' +
          '</div>';
        bindFlip(card);
        gallery.appendChild(card);
      });
      if (note) note.textContent = "Preview renders of the first 10 geodes — tap any stone to reveal its hidden crystal core.";
    }
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  /* ---------- reveal on scroll ---------- */
  var revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("visible"); io.unobserve(e.target); }
      });
    }, { threshold: 0.12 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("visible"); });
  }

  /* ---------- smooth anchor offset for sticky nav ---------- */
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener("click", function (ev) {
      var id = a.getAttribute("href");
      if (id.length > 1) {
        var t = document.querySelector(id);
        if (t) {
          ev.preventDefault();
          window.scrollTo({ top: t.getBoundingClientRect().top + window.scrollY - 72, behavior: "smooth" });
        }
      }
    });
  });
})();
