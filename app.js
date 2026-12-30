const WEDDING_DATA = window.WEDDING_DATA || {};

rsvpApi: "https://script.google.com/macros/s/AKfycby-oO06HplYc6M94K9TJRyvv4JkURnk4ztvyiGgfT3Wp4oxvq_GK4MxNgBI2h6pODtn/exec",

const $ = id => document.getElementById(id);
const coupleNames = `${WEDDING_DATA.brideShort || WEDDING_DATA.brideName || "Mempelai Wanita"} & ${WEDDING_DATA.groomShort || WEDDING_DATA.groomName || "Mempelai Pria"}`;

// ==================================================
// 05A. FUNGSI DASAR DAN PENGISIAN DATA DARI data.js
// ==================================================
function setText(id, value) {
  const el = $(id);
  if (el && value !== undefined && value !== null) el.textContent = value;
}

function setProfilePhoto(imageId, initialId, photoSource, fallbackSource) {
  const image = $(imageId);
  const initial = $(initialId);
  if (!image || !initial) return;

  image.hidden = true;
  initial.hidden = false;

  const sources = [photoSource, fallbackSource].filter((source, index, array) =>
    source && String(source).trim() !== "" && array.indexOf(source) === index
  );
  let currentIndex = 0;

  function loadNextPhoto() {
    if (currentIndex >= sources.length) {
      image.hidden = true;
      initial.hidden = false;
      console.error("Semua sumber foto gagal dimuat:", imageId);
      return;
    }
    const source = sources[currentIndex];
    image.onload = () => {
      image.hidden = false;
      initial.hidden = true;
      console.log("Foto berhasil dimuat:", source);
    };
    image.onerror = () => {
      console.warn("Foto gagal dimuat:", source);
      currentIndex++;
      loadNextPhoto();
    };
    image.src = source;
  }
  loadNextPhoto();
}

function setGalleryPhoto(index, src) {
  if (!src) return;
  const img = document.querySelectorAll(".gallery-item img")[index];
  if (img) img.src = src;
}

function normalizeWhatsApp(number) {
  const digits = String(number || "").replace(/\D/g, "");
  if (!digits) return "";
  return digits.startsWith("0") ? "62" + digits.slice(1) : digits;
}

function applyWeddingData() {
  ["heroNames", "closingNames", "footerNames"].forEach(id => setText(id, coupleNames));
  setText("coverBrideName", WEDDING_DATA.brideShort || WEDDING_DATA.brideName || "Mempelai Wanita");
  setText("coverGroomName", WEDDING_DATA.groomShort || WEDDING_DATA.groomName || "Mempelai Pria");
  setText("brideName", WEDDING_DATA.brideName || WEDDING_DATA.brideShort);
  setText("groomName", WEDDING_DATA.groomName || WEDDING_DATA.groomShort);
  setText("brideParents", WEDDING_DATA.brideParents);
  setText("groomParents", WEDDING_DATA.groomParents);

  setText("coverDate", WEDDING_DATA.displayDate);
  setText("heroDate", WEDDING_DATA.displayDate);
  ["akadDate", "akadTime", "akadPlace", "resepsiDate", "resepsiTime", "resepsiPlace"].forEach(id => setText(id, WEDDING_DATA[id]));

  setText("venueName", WEDDING_DATA.akadPlace || WEDDING_DATA.resepsiPlace || "Lokasi Acara");
  setText("venueAddress", WEDDING_DATA.address);
  const mapLink = $("mapLink");
  const venueMap = $("venueMap");
  const mapUrl = WEDDING_DATA.mapUrl || "https://maps.google.com";
  if (mapLink) mapLink.href = mapUrl;
  if (venueMap) {
    // Gunakan CID dari tautan Google Maps bila tersedia agar peta mengarah ke titik lokasi.
    const cidMatch = mapUrl.match(/[?&]cid=(\d+)/);
    venueMap.src = cidMatch
      ? `https://maps.google.com/maps?output=embed&cid=${cidMatch[1]}`
      : `https://maps.google.com/maps?output=embed&q=${encodeURIComponent(WEDDING_DATA.address || WEDDING_DATA.akadPlace || "")}`;
  }

  setText("quoteText", WEDDING_DATA.quote);
  setText("bankName", WEDDING_DATA.bankName);
  setText("accountNumber", WEDDING_DATA.accountNumber);
  setText("accountOwner", "Atas nama: " + (WEDDING_DATA.accountName || ""));

  // Rekening kedua (opsional), seluruh data diambil dari data.js.
  const hasSecondAccount = WEDDING_DATA.bankName2 && WEDDING_DATA.accountNumber2 && WEDDING_DATA.accountName2;
  if (hasSecondAccount) {
    $("giftCard2").style.display = "";
    setText("bankName2", WEDDING_DATA.bankName2);
    setText("accountNumber2", WEDDING_DATA.accountNumber2);
    setText("accountOwner2", "Atas nama: " + WEDDING_DATA.accountName2);
  }

  // Foto profil mempelai memakai field khusus agar tidak tertukar dengan galeri.
  setProfilePhoto("photoBride", "initial1", WEDDING_DATA.bridePhoto, "Wanita.png");
  setProfilePhoto("photoGroom", "initial2", WEDDING_DATA.groomPhoto, "Pria.png");

  // Foto1, foto2, dan foto3 khusus untuk galeri Pengonang.
  setGalleryPhoto(0, WEDDING_DATA.photo1);
  setGalleryPhoto(1, WEDDING_DATA.photo2);
  setGalleryPhoto(2, WEDDING_DATA.photo3);

  if (WEDDING_DATA.heroPhoto) {
    const hero = document.querySelector(".hero");
    if (hero) hero.style.backgroundImage = `linear-gradient(#f8f4ecc9,#f8f4ecdf), url("${WEDDING_DATA.heroPhoto}")`;
  }

  setText("year", new Date().getFullYear());
}

applyWeddingData();

// ==================================================
// 05B. PROSES MEMBUKA UNDANGAN + AUTOPLAY MUSIK + FULLSCREEN
// ==================================================
const cover = $("cover"), main = $("main");

// Siapkan musik saat tombol "Buka Undangan" ditekan.
// Pemutaran dipicu oleh klik pengguna agar sesuai aturan autoplay browser.
function startWeddingMusic() {
  if (!WEDDING_DATA.musicUrl) return;
  if (!audio) {
    audio = new Audio(WEDDING_DATA.musicUrl);
    audio.loop = true;
    audio.preload = "auto";
    audio.addEventListener("ended", () => $("musicButton").classList.remove("playing"));
  }
  audio.play().then(() => {
    $("musicButton").classList.add("playing");
  }).catch(() => {
    // Jika browser menolak autoplay, tamu tetap bisa menekan tombol musik.
    $("musicButton").classList.remove("playing");
  });
}

// Coba aktifkan layar penuh dari klik yang sama dengan tombol buka undangan.
// Beberapa browser/ponsel tidak mengizinkan fullscreen otomatis; tombol fullscreen
// di sisi halaman tetap tersedia sebagai alternatif.
function requestInviteFullscreen() {
  if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
    document.documentElement.requestFullscreen().catch(() => {});
  }
}

$("openInvite").addEventListener("click", () => {
  const button = $("openInvite");
  button.classList.add("opening");
  button.disabled = true;

  // Kedua fungsi dipanggil langsung dari interaksi pengguna.
  startWeddingMusic();
  requestInviteFullscreen();

  setTimeout(() => {
    cover.classList.add("hide");
    main.classList.add("open");
    $("bottomNav").style.display = "block";
    $("controls").style.display = "flex";
    document.body.style.overflow = "";
    revealObserver.observeAll?.();
    setTimeout(() => window.scrollTo({top:0,behavior:"smooth"}), 100);
    startCountdown();
  }, 420);
});
document.body.style.overflow = "hidden";

// ==================================================
// 05C. HITUNG MUNDUR MENUJU HARI PERNIKAHAN
// ==================================================
function startCountdown() {
  const target = new Date(WEDDING_DATA.dateISO).getTime();
  function update() {
    let distance = Math.max(0, target - Date.now());
    const days = Math.floor(distance / 86400000);
    const hours = Math.floor((distance % 86400000) / 3600000);
    const minutes = Math.floor((distance % 3600000) / 60000);
    const seconds = Math.floor((distance % 60000) / 1000);
    setText("days", String(days).padStart(2,"0"));
    setText("hours", String(hours).padStart(2,"0"));
    setText("minutes", String(minutes).padStart(2,"0"));
    setText("seconds", String(seconds).padStart(2,"0"));
  }
  update();
  setInterval(update,1000);
}

const revealObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add("visible");
      revealObserver.unobserve(entry.target);
    }
  });
},{threshold:.12});
document.querySelectorAll(".reveal").forEach(el => revealObserver.observe(el));

window.addEventListener("scroll", () => {
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  $("progressBar").style.width = (scrollable > 0 ? window.scrollY / scrollable * 100 : 0) + "%";
  const sections = [...document.querySelectorAll("main section[id]")];
  let current = "opening";
  sections.forEach(section => {
    if (section.getBoundingClientRect().top <= window.innerHeight * .38) current = section.id;
  });
  document.querySelectorAll(".bottom-nav button").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.target === current);
  });
});

document.querySelectorAll(".bottom-nav button").forEach(btn => {
  btn.addEventListener("click", () => {
    const section = $(btn.dataset.target);
    if (section) section.scrollIntoView({behavior:"smooth",block:"start"});
  });
});

document.querySelectorAll(".gallery-item img").forEach(img => {
  img.addEventListener("click", () => {
    $("lightboxImage").src = img.src;
    $("lightbox").classList.add("show");
  });
});
// ==================================================
// 05D. GALERI FOTO DAN SALIN NOMOR REKENING
// ==================================================
function closeLightbox() {$("lightbox").classList.remove("show");}
$("lightboxClose").addEventListener("click",closeLightbox);
$("lightbox").addEventListener("click",e => {if(e.target === $("lightbox")) closeLightbox();});
document.addEventListener("keydown",e => {if(e.key === "Escape") closeLightbox();});

$("copyAccount").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(WEDDING_DATA.accountNumber);
    $("copyAccount").textContent = "BERHASIL DISALIN ✓";
  } catch {
    $("copyAccount").textContent = "SALIN MANUAL: " + WEDDING_DATA.accountNumber;
  }
  setTimeout(() => $("copyAccount").textContent = "SALIN NOMOR REKENING",2500);
});

$("copyAccount2").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(WEDDING_DATA.accountNumber2);
    $("copyAccount2").textContent = "BERHASIL DISALIN ✓";
  } catch {
    $("copyAccount2").textContent = "SALIN MANUAL: " + WEDDING_DATA.accountNumber2;
  }
  setTimeout(() => $("copyAccount2").textContent = "SALIN NOMOR REKENING",2500);
});

// ==================================================
// 05E. GOOGLE SHEETS: RSVP DAN BUKU TAMU DIGITAL
// ==================================================
const RSVP_API = WEDDING_DATA.rsvpApi || "";

// Jumlah tamu hanya diperlukan jika memilih hadir.
const guestCountField = $("guestCountField");
document.querySelectorAll('input[name="kehadiran"]').forEach(input => {
  input.addEventListener("change", () => {
    if (guestCountField) {
      guestCountField.style.display = input.value === "Hadir" && input.checked ? "block" : "none";
    }
  });
});
if (guestCountField) guestCountField.style.display = "none";

// JSONP dipakai agar komunikasi dengan Google Apps Script tidak terhalang CORS.
function callRsvpApi(params, timeoutMs = 15000) {
  return new Promise((resolve, reject) => {
    if (!RSVP_API) {
      reject(new Error("Alamat Google Apps Script belum diisi di data.js."));
      return;
    }

    const callbackName = "weddingApiCallback_" + Date.now() + "_" + Math.floor(Math.random() * 100000);
    const script = document.createElement("script");
    const query = new URLSearchParams({ ...params, callback: callbackName, _: String(Date.now()) });
    let settled = false;

    const cleanup = () => {
      clearTimeout(timer);
      script.remove();
      try { delete window[callbackName]; } catch (_) { window[callbackName] = undefined; }
    };
    const finish = (error, result) => {
      if (settled) return;
      settled = true;
      cleanup();
      if (error) reject(error);
      else resolve(result);
    };

    window[callbackName] = result => finish(null, result);
    script.onerror = () => finish(new Error("Tidak dapat menghubungi Google Apps Script."));
    const timer = setTimeout(() => finish(new Error("Server tidak merespons. Periksa deployment Apps Script.")), timeoutMs);
    script.src = RSVP_API + (RSVP_API.includes("?") ? "&" : "?") + query.toString();
    document.body.appendChild(script);
  });
}

// Ambil ucapan publik dari Google Sheets.
async function loadGuestbook() {
  const list = $("guestbookList");
  if (!list) return;
  list.innerHTML = '<p class="guestbook-empty">Memuat ucapan...</p>';

  try {
    const data = await callRsvpApi({ action: "list" });
    list.replaceChildren();

    if (!Array.isArray(data) || data.length === 0) {
      const empty = document.createElement("p");
      empty.className = "guestbook-empty";
      empty.textContent = "Belum ada ucapan. Jadilah yang pertama memberikan doa.";
      list.appendChild(empty);
      return;
    }

    data.forEach(item => {
      const card = document.createElement("article");
      card.className = "guestbook-item";
      const head = document.createElement("div");
      head.className = "guestbook-item-head";
      const name = document.createElement("strong");
      name.textContent = item.nama || "Tamu undangan";
      const date = document.createElement("small");
      date.textContent = item.waktu || "";
      head.append(name, date);
      card.appendChild(head);

      if (item.ucapan) {
        const message = document.createElement("p");
        message.textContent = item.ucapan;
        card.appendChild(message);
      }
      list.appendChild(card);
    });
  } catch (error) {
    console.error("Gagal memuat buku tamu:", error);
    list.innerHTML = '<p class="guestbook-empty">Ucapan belum dapat dimuat. Silakan coba muat ulang beberapa saat lagi.</p>';
  }
}

const rsvpForm = $("rsvpForm");
if (rsvpForm) {
  rsvpForm.addEventListener("submit", async e => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const nama = String(data.get("nama") || "").trim();
    const kehadiran = String(data.get("kehadiran") || "");
    const jumlah = kehadiran === "Hadir" ? String(data.get("jumlah") || "1 orang") : "0 orang";
    const ucapan = String(data.get("pesan") || "").trim();
    const notice = $("rsvpNotice");
    const button = form.querySelector(".submit-button");

    if (!nama || !["Hadir", "Tidak hadir"].includes(kehadiran)) {
      notice.textContent = "Mohon lengkapi nama dan pilihan kehadiran.";
      return;
    }

    button.disabled = true;
    button.textContent = "MENGIRIM...";
    notice.textContent = "Mengirim konfirmasi...";

    try {
      const result = await callRsvpApi({
        action: "submit",
        nama,
        kehadiran,
        jumlah,
        ucapan
      });

      if (!result || result.success !== true) {
        throw new Error((result && result.message) || "Konfirmasi belum berhasil disimpan.");
      }

      notice.textContent = "Konfirmasi berhasil disimpan. Terima kasih atas ucapan dan doa Anda.";
      form.reset();
      if (guestCountField) guestCountField.style.display = "none";
      await loadGuestbook();
    } catch (error) {
      console.error("Gagal mengirim RSVP:", error);
      notice.textContent = error.message || "Pengiriman gagal. Silakan coba kembali.";
    } finally {
      button.disabled = false;
      button.textContent = "KIRIM KONFIRMASI";
    }
  });
}

loadGuestbook();

// ==================================================
// 05F. KONTROL MUSIK DAN LAYAR PENUH
// ==================================================
let audio = null;
$("musicButton").addEventListener("click", async () => {
  if (!WEDDING_DATA.musicUrl) return;
  if (!audio) {
    audio = new Audio(WEDDING_DATA.musicUrl);
    audio.loop = true;
    audio.preload = "auto";
  }
  try {
    if (audio.paused) {
      await audio.play();
      $("musicButton").classList.add("playing");
    } else {
      audio.pause();
      $("musicButton").classList.remove("playing");
    }
  } catch {
    $("musicButton").classList.remove("playing");
  }
});

$("fullscreenButton").addEventListener("click", async () => {
  try {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
    else await document.exitFullscreen();
  } catch {
    alert("Mode layar penuh tidak didukung pada browser ini.");
  }
});
