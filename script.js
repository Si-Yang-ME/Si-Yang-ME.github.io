/* SPDX-License-Identifier: GPL-3.0-only
   Qingzhou Browser — download links, copy actions, scroll reveal */
(() => {
  "use strict";

  const RELEASE_API = "https://api.github.com/repos/Si-Yang-ME/qingzhou-browser/releases/latest";
  const $ = (id) => document.getElementById(id);

  /* ---------- Mobile navigation ---------- */
  const toggle = $("navToggle");
  const menu = $("mobileMenu");
  if (toggle && menu) {
    toggle.addEventListener("click", () => {
      const open = toggle.getAttribute("aria-expanded") !== "true";
      toggle.setAttribute("aria-expanded", String(open));
      menu.hidden = !open;
    });
    menu.querySelectorAll("a").forEach((a) => {
      a.addEventListener("click", () => {
        toggle.setAttribute("aria-expanded", "false");
        menu.hidden = true;
      });
    });
  }

  /* ---------- Scroll reveal ---------- */
  const items = Array.from(document.querySelectorAll(".reveal"));
  if (!("IntersectionObserver" in window)) {
    items.forEach((el) => el.classList.add("in"));
  } else {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -40px 0px" });
    items.forEach((el) => observer.observe(el));
  }

  /* ---------- Copy to clipboard ---------- */
  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return;
      } catch (_) { /* 回退到 execCommand */ }
    }
    const box = document.createElement("textarea");
    box.value = text;
    box.setAttribute("readonly", "");
    box.style.cssText = "position:fixed;left:-9999px;top:0;";
    document.body.appendChild(box);
    box.select();
    const ok = document.execCommand("copy");
    box.remove();
    if (!ok) throw new Error("copy failed");
  }

  document.querySelectorAll("[data-copy]").forEach((btn) => {
    const original = btn.textContent;
    btn.addEventListener("click", async () => {
      const source = $(btn.dataset.copy);
      if (!source) return;
      try {
        await copyText(source.textContent.trim());
        btn.textContent = "已复制";
        btn.classList.add("copied");
      } catch (_) {
        btn.textContent = "复制失败";
      }
      window.setTimeout(() => {
        btn.textContent = original;
        btn.classList.remove("copied");
      }, 1800);
    });
  });

  /* ---------- Live release metadata ---------- */
  function formatSize(bytes) {
    if (!Number.isFinite(bytes) || bytes <= 0) return "";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  }

  function applyDownloadAssets(release) {
    if (!release || !Array.isArray(release.assets)) return;
    const assets = release.assets;
    const apk = assets.find((a) => /\.apk$/i.test(a.name));
    if (!apk || !apk.browser_download_url) return;

    const tag = release.tag_name || "";
    const version = tag.replace(/^v/i, "") || $("heroVersion").textContent.trim();
    const apkUrl = apk.browser_download_url;
    const size = formatSize(apk.size);
    const shaAsset = assets.find((a) => /\.apk\.sha256$/i.test(a.name));
    const licenseAsset = assets.find((a) => /^LICENSE/i.test(a.name));

    [$("heroDownload"), $("downloadButton")].forEach((a) => {
      if (a) { a.href = apkUrl; a.setAttribute("download", apk.name); }
    });
    $("apkUrl").textContent = apkUrl;
    $("heroVersion").textContent = version;
    if ($("dlVersion")) $("dlVersion").textContent = tag || "v" + version;
    if (size) {
      $("heroSize").textContent = size;
      $("dlSize").textContent = size;
    }
    if (shaAsset && shaAsset.browser_download_url) {
      $("shaLink").href = shaAsset.browser_download_url;
      if ($("footerSha")) $("footerSha").href = shaAsset.browser_download_url;
    }
    if (licenseAsset && licenseAsset.browser_download_url) {
      $("licenseLink").href = licenseAsset.browser_download_url;
    }
    const tagLink = document.querySelector('.repo-links a[href*="/releases/tag/"]');
    if (tagLink && tag) tagLink.href = "https://github.com/Si-Yang-ME/qingzhou-browser/releases/tag/" + tag;
    $("downloadStatus").textContent = "已同步至最新正式签名版本 " + (tag || version) + "，安装后可在「检查更新」中获取后续版本。";

    const digest = (apk.digest || "").replace(/^sha256:/i, "");
    if (/^[a-f0-9]{64}$/i.test(digest)) $("apkSha").textContent = digest;
  }

  const CACHE_KEY = "qz-site-release";
  const CACHE_TTL = 6 * 60 * 60 * 1000;
  function syncRelease() {
    fetch(RELEASE_API, { headers: { Accept: "application/vnd.github+json" } })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        applyDownloadAssets(data);
        if (data) {
          try { localStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), data })); } catch (_) {}
        }
      })
      .catch(() => {});
  }
  let cached = null;
  try { cached = JSON.parse(localStorage.getItem(CACHE_KEY) || "null"); } catch (_) {}
  if (cached && Date.now() - cached.ts < CACHE_TTL && cached.data) {
    applyDownloadAssets(cached.data);
  } else {
    syncRelease();
  }
})();
