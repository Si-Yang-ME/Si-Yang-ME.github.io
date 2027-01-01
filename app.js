/* SPDX-License-Identifier: GPL-3.0-only
   Qingzhou Browser — iOS-style shared interactions */
(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const page = document.body.dataset.page || "home";
  const RELEASE_API = "https://api.github.com/repos/Si-Yang-ME/qingzhou-browser/releases/latest";
  const SITE_VERSION = "1.3.9";
  const CACHE_KEY = "qz-site-release-v" + SITE_VERSION;
  const APK_CACHE = "qz-apk-cache-v" + SITE_VERSION;
  const CACHE_TTL = 6 * 60 * 60 * 1000;

  function versionAtLeast(v, min) {
    const parts = (s) => String(s || "").replace(/^v/i, "").split(/[.-]/).map((n) => parseInt(n, 10) || 0);
    const a = parts(v), b = parts(min);
    for (let i = 0; i < Math.max(a.length, b.length); i++) {
      const x = a[i] || 0, y = b[i] || 0;
      if (x !== y) return x > y;
    }
    return true;
  }
  function purgeLegacyCaches() {
    try {
      Object.keys(localStorage)
        .filter((k) => k === "qz-site-release" || (k.startsWith("qz-site-release-") && k !== CACHE_KEY))
        .forEach((k) => localStorage.removeItem(k));
    } catch (_) {}
    if ("caches" in window) {
      caches.keys()
        .then((keys) => Promise.all(keys.filter((k) => k.startsWith("qz-apk-cache") && k !== APK_CACHE).map((k) => caches.delete(k))))
        .catch(() => {});
    }
  }
  purgeLegacyCaches();

  /* ---------- Appearance (iOS light / dark) ---------- */
  const THEME_KEY = "qz-site-theme";
  const themeBtn = $("themeToggle");
  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    if (themeBtn) {
      themeBtn.setAttribute("aria-label", theme === "dark" ? "切换浅色外观" : "切换深色外观");
      themeBtn.dataset.mode = theme;
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = theme === "dark" ? "#000000" : "#f2f2f7";
  }
  const savedTheme = (() => { try { return localStorage.getItem(THEME_KEY); } catch (_) { return null; } })();
  const systemDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  applyTheme(savedTheme || (systemDark ? "dark" : "light"));
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      applyTheme(next);
      try { localStorage.setItem(THEME_KEY, next); } catch (_) {}
      toast(next === "dark" ? "已切换深色外观" : "已切换浅色外观");
      document.dispatchEvent(new CustomEvent("qz:theme", { detail: next }));
    });
  }

  /* ---------- Dynamic Island Toast ---------- */
  let toastTimer = 0;
  function toast(message) {
    const el = $("islandToast");
    if (!el) return;
    el.querySelector("span:last-child").textContent = message;
    el.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => el.classList.remove("show"), 2300);
  }

  /* ---------- Navigation ---------- */
  const nav = document.querySelector(".ios-nav");
  const navMenu = $("navMenu");
  const navMenuBtn = $("navMoreBtn");
  const progress = $("scrollProgress");
  function onScroll() {
    if (nav) nav.classList.toggle("scrolled", window.scrollY > 28);
    if (progress) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.width = (max > 0 ? (window.scrollY / max) * 100 : 0) + "%";
    }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  function closeNavMenu() {
    if (navMenu) navMenu.classList.remove("open");
    if (navMenuBtn) navMenuBtn.setAttribute("aria-expanded", "false");
  }
  if (navMenuBtn && navMenu) {
    navMenuBtn.addEventListener("click", () => {
      const open = !navMenu.classList.contains("open");
      navMenu.classList.toggle("open", open);
      navMenuBtn.setAttribute("aria-expanded", String(open));
    });
    $$("a", navMenu).forEach((a) => a.addEventListener("click", closeNavMenu));
  }

  /* ---------- Bottom Sheet ---------- */
  const sheetBackdrop = $("sheetBackdrop");
  function openSheet(title, desc, bodyHtml) {
    if (!sheetBackdrop) return;
    $("sheetTitle").textContent = title;
    $("sheetDesc").textContent = desc || "";
    $("sheetBody").innerHTML = bodyHtml || "";
    sheetBackdrop.classList.add("open");
    sheetBackdrop.setAttribute("aria-hidden", "false");
    bindCopy();
  }
  function closeSheet() {
    if (!sheetBackdrop) return;
    sheetBackdrop.classList.remove("open");
    sheetBackdrop.setAttribute("aria-hidden", "true");
  }
  if (sheetBackdrop) {
    sheetBackdrop.addEventListener("click", (e) => { if (e.target === sheetBackdrop) closeSheet(); });
    const closeBtn = $("sheetClose");
    if (closeBtn) closeBtn.addEventListener("click", closeSheet);
  }
  $$("[data-sheet]").forEach((btn) => {
    btn.addEventListener("click", () => {
      openSheet(btn.dataset.sheetTitle || "", btn.dataset.sheetDesc || "", btn.dataset.sheet || "");
    });
  });

  /* ---------- Command Palette ---------- */
  const PAGES = [
    ["index.html", "首页", "产品概览与交互样机"],
    ["features.html", "功能全景", "液态玻璃、更新、下载与浏览功能"],
    ["privacy.html", "隐私与合规", "明示同意模拟器与 GDPR 权利"],
    ["devices.html", "设备适配", "手机 / 折叠屏 / 平板 / 手表"],
    ["download.html", "直接下载", "APK 直贴链接与 SHA-256 校验"],
    ["opensource.html", "开源与许可", "GPL-3.0 与模块架构"],
    ["releases.html", "版本历史", "v1.3.9 及历史发行说明"],
    ["guide.html", "使用指南", "手势、快捷键与常见问题"],
    ["security.html", "安全架构", "更新校验流水线与 WebView 防护"],
    ["about.html", "关于轻舟", "设计理念、技术栈与签名证书"],
    ["download.html#verify", "校验安装包", "复制 SHA-256 校验命令"],
    ["privacy.html#consent", "同意模拟器", "交互式体验四项默认关闭"]
  ];
  const cmdBackdrop = $("cmdBackdrop");
  const cmdInput = $("cmdInput");
  const cmdList = $("cmdList");
  let cmdIndex = 0;
  let cmdMatches = PAGES.slice();
  function renderCmd() {
    if (!cmdList) return;
    const q = (cmdInput.value || "").trim().toLowerCase();
    cmdMatches = PAGES.filter((p) => !q || (p[1] + p[2] + p[0]).toLowerCase().includes(q));
    cmdIndex = Math.max(0, Math.min(cmdIndex, cmdMatches.length - 1));
    cmdList.innerHTML = cmdMatches.length
      ? cmdMatches.map((p, i) => `<button class="cmd-item ${i === cmdIndex ? "selected" : ""}" data-href="${p[0]}"><svg viewBox="0 0 20 20" fill="none"><circle cx="9" cy="9" r="5.5" stroke="currentColor" stroke-width="1.6"/><path d="m13.2 13.2 3.4 3.4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg><span>${p[1]}</span><small>${p[2]}</small></button>`).join("")
      : '<div class="cmd-empty">没有匹配的页面</div>';
    $$(".cmd-item", cmdList).forEach((btn, i) => {
      btn.addEventListener("mouseenter", () => { cmdIndex = i; renderCmd(); });
      btn.addEventListener("click", () => { location.href = btn.dataset.href; });
    });
  }
  function openCmd() {
    if (!cmdBackdrop) return;
    cmdBackdrop.classList.add("open");
    cmdInput.value = "";
    cmdIndex = 0;
    renderCmd();
    window.setTimeout(() => cmdInput.focus(), 60);
  }
  function closeCmd() { if (cmdBackdrop) cmdBackdrop.classList.remove("open"); }
  $$('[data-open-cmd]').forEach((b) => b.addEventListener("click", openCmd));
  if (cmdBackdrop) {
    cmdBackdrop.addEventListener("click", (e) => { if (e.target === cmdBackdrop) closeCmd(); });
    const esc = $("cmdEsc");
    if (esc) esc.addEventListener("click", closeCmd);
  }
  if (cmdInput) cmdInput.addEventListener("input", () => { cmdIndex = 0; renderCmd(); });
  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); openCmd(); return; }
    if (e.key === "Escape") { closeCmd(); closeSheet(); closeNavMenu(); return; }
    if (cmdBackdrop && cmdBackdrop.classList.contains("open")) {
      if (e.key === "ArrowDown") { e.preventDefault(); cmdIndex = Math.min(cmdIndex + 1, cmdMatches.length - 1); renderCmd(); }
      if (e.key === "ArrowUp") { e.preventDefault(); cmdIndex = Math.max(cmdIndex - 1, 0); renderCmd(); }
      if (e.key === "Enter" && cmdMatches[cmdIndex]) { e.preventDefault(); location.href = cmdMatches[cmdIndex][0]; }
    }
  });

  /* ---------- Scroll reveal & accordions ---------- */
  const reveals = $$(".reveal");
  if (!("IntersectionObserver" in window)) reveals.forEach((el) => el.classList.add("in"));
  else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) { entry.target.classList.add("in"); io.unobserve(entry.target); }
      });
    }, { threshold: .06, rootMargin: "0px 0px -30px 0px" });
    reveals.forEach((el) => io.observe(el));
  }
  $$(".accordion-trigger").forEach((btn) => {
    btn.addEventListener("click", () => {
      const item = btn.closest(".accordion-item");
      if (!item) return;
      const group = item.closest(".ios-group");
      if (group && group.dataset.exclusive === "true") {
        $$(".accordion-item.open", group).forEach((other) => { if (other !== item) other.classList.remove("open"); });
      }
      item.classList.toggle("open");
    });
  });

  /* ---------- Copy to clipboard ---------- */
  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try { await navigator.clipboard.writeText(text); return; } catch (_) {}
    }
    const box = document.createElement("textarea");
    box.value = text; box.setAttribute("readonly", "");
    box.style.cssText = "position:fixed;left:-9999px;top:0;";
    document.body.appendChild(box); box.select();
    const ok = document.execCommand("copy"); box.remove();
    if (!ok) throw new Error("copy failed");
  }
  function bindCopy() {
    $$("[data-copy], [data-copy-text]").forEach((btn) => {
      if (btn.dataset.bound) return;
      btn.dataset.bound = "1";
      const original = btn.textContent;
      btn.addEventListener("click", async () => {
        const source = btn.dataset.copy ? $(btn.dataset.copy) : null;
        const text = source ? source.textContent.trim() : btn.dataset.copyText;
        if (!text) return;
        try { await copyText(text); btn.textContent = "已复制"; btn.classList.add("copied"); toast("已复制到剪贴板"); }
        catch (_) { btn.textContent = "复制失败"; }
        window.setTimeout(() => { btn.textContent = original; btn.classList.remove("copied"); }, 1800);
      });
    });
  }
  bindCopy();

  /* ---------- Live release metadata (shared across all pages) ---------- */
  function formatSize(bytes) {
    return Number.isFinite(bytes) && bytes > 0 ? (bytes / (1024 * 1024)).toFixed(1) + " MB" : "";
  }
  function applyDownloadAssets(release) {
    if (!release || !Array.isArray(release.assets)) return;
    if (!versionAtLeast(release.tag_name, SITE_VERSION)) return;
    const assets = release.assets;
    const apk = assets.find((a) => /\.apk$/i.test(a.name));
    if (!apk || !apk.browser_download_url) return;
    const tag = release.tag_name || "";
    const version = tag.replace(/^v/i, "");
    const size = formatSize(apk.size);
    const shaAsset = assets.find((a) => /\.apk\.sha256$/i.test(a.name));
    const licenseAsset = assets.find((a) => /^LICENSE/i.test(a.name));

    const btn = $("downloadButton");
    if (btn) { btn.dataset.apk = apk.browser_download_url; btn.dataset.name = apk.name; btn.dataset.mirror = "/" + apk.name; }
    ["apkUrl", "apkUrlSecondary"].forEach((id) => { if ($(id)) $(id).textContent = apk.browser_download_url; });
    ["heroVersion", "dlVersionPlain"].forEach((id) => { if ($(id) && version) $(id).textContent = version; });
    ["heroSize", "heroSizeCard", "dlSize", "dlSizeSecondary"].forEach((id) => { if ($(id) && size) $(id).textContent = size; });
    ["dlVersion", "asRatingVersion"].forEach((id) => { if ($(id)) $(id).textContent = tag || "v" + version; });
    if (shaAsset && shaAsset.browser_download_url) {
      ["shaLink", "footerSha"].forEach((id) => { if ($(id)) $(id).href = shaAsset.browser_download_url; });
    }
    if (licenseAsset && licenseAsset.browser_download_url && $("licenseLink")) $("licenseLink").href = licenseAsset.browser_download_url;
    const tagLink = document.querySelector('[data-release-tag-link]');
    if (tagLink && tag) tagLink.href = "https://github.com/Si-Yang-ME/qingzhou-browser/releases/tag/" + tag;
    if ($("downloadStatus")) $("downloadStatus").textContent = "已同步至最新正式签名版本 " + (tag || version) + "，安装后可在应用内「检查更新」获取后续版本。";
    const digest = (apk.digest || "").replace(/^sha256:/i, "");
    if (/^[a-f0-9]{64}$/i.test(digest)) ["apkSha", "apkShaSecondary"].forEach((id) => { if ($(id)) $(id).textContent = digest; });
    document.dispatchEvent(new CustomEvent("qz:release", { detail: release }));
  }
  function syncRelease() {
    fetch(RELEASE_API, { headers: { Accept: "application/vnd.github+json" } })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!versionAtLeast(data && data.tag_name, SITE_VERSION)) return;
        applyDownloadAssets(data);
        try { localStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), data })); } catch (_) {}
      })
      .catch(() => {});
  }
  let cached = null;
  try { cached = JSON.parse(localStorage.getItem(CACHE_KEY) || "null"); } catch (_) {}
  if (cached && Date.now() - cached.ts < CACHE_TTL && cached.data && versionAtLeast(cached.data.tag_name, SITE_VERSION)) {
    applyDownloadAssets(cached.data);
  } else {
    syncRelease();
  }

  /* ---------- Segmented control ---------- */
  $$(".ios-segmented").forEach((seg) => {
    const thumb = seg.querySelector(".seg-thumb");
    const buttons = $$("button", seg);
    function move(btn) {
      if (!thumb || !btn) return;
      thumb.style.width = btn.offsetWidth + "px";
      thumb.style.transform = `translateX(${btn.offsetLeft - 3}px)`;
    }
    buttons.forEach((btn) => btn.addEventListener("click", () => {
      buttons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      move(btn);
      seg.dispatchEvent(new CustomEvent("qz:segment", { detail: btn.dataset.value, bubbles: true }));
    }));
    const initial = seg.querySelector(".active") || buttons[0];
    if (initial) { initial.classList.add("active"); move(initial); }
    window.addEventListener("resize", () => move(seg.querySelector(".active") || buttons[0]));
  });

  /* ---------- Page: Home — interactive iPhone ---------- */
  if (page === "home") {
    const phoneTabs = $$(".phone-tabbar button");
    const views = $$(".phone-view");
    phoneTabs.forEach((btn) => btn.addEventListener("click", () => {
      phoneTabs.forEach((b) => b.classList.remove("active"));
      views.forEach((v) => v.classList.remove("active"));
      btn.classList.add("active");
      const view = $(btn.dataset.view);
      if (view) view.classList.add("active");
      const addr = $("phoneAddressText");
      if (addr) addr.textContent = btn.dataset.addr || "qingzhou · 起始页";
    }));
    const phoneInput = $("phoneSearchInput");
    if (phoneInput) phoneInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && phoneInput.value.trim()) {
        toast("演示模式：已在轻舟中搜索「" + phoneInput.value.trim() + "」");
        phoneInput.value = "";
      }
    });
    const phoneTheme = $("phoneThemeBtn");
    if (phoneTheme) phoneTheme.addEventListener("click", () => {
      const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      applyTheme(next);
      try { localStorage.setItem(THEME_KEY, next); } catch (_) {}
      toast("手机预览已同步" + (next === "dark" ? "深色" : "浅色") + "外观");
    });
    const phoneMini = $$(".phone-mini-row .mini-switch");
    phoneMini.forEach((sw) => sw.addEventListener("click", () => {
      sw.classList.toggle("on");
      toast("预览开关已" + (sw.classList.contains("on") ? "开启" : "关闭"));
    }));
  }

  /* ---------- Page: Features — glass lab & detail sheet ---------- */
  if (page === "features") {
    const blur = $("labBlur"), alpha = $("labAlpha");
    const labCard = $("labCard");
    function updateLab() {
      if (!labCard) return;
      labCard.style.setProperty("--glass-blur", blur.value + "px");
      labCard.style.setProperty("--glass-alpha", (Number(alpha.value) / 100).toFixed(2));
      if ($("labBlurOut")) $("labBlurOut").textContent = blur.value + "px";
      if ($("labAlphaOut")) $("labAlphaOut").textContent = alpha.value + "%";
    }
    if (blur && alpha) { blur.addEventListener("input", updateLab); alpha.addEventListener("input", updateLab); updateLab(); }
    const seg = $("featureSeg");
    if (seg) seg.addEventListener("qz:segment", (e) => {
      const cat = e.detail;
      $$("[data-feature-cat]").forEach((el) => {
        const show = cat === "all" || el.dataset.featureCat === cat;
        el.classList.toggle("hidden", !show);
      });
      $$("[data-cat-group]").forEach((g) => g.classList.toggle("hidden", cat !== "all" && g.dataset.catGroup !== cat));
    });
    $$("[data-detail-title]").forEach((btn) => btn.addEventListener("click", () => {
      openSheet(btn.dataset.detailTitle, btn.dataset.detailDesc || "", btn.dataset.detailBody || "");
    }));
  }

  /* ---------- Page: Privacy — consent simulator ---------- */
  if (page === "privacy") {
    const switches = $$(".consent-sim .ios-switch");
    const state = $("consentState");
    function renderConsent() {
      const on = switches.filter((s) => s.getAttribute("aria-checked") === "true").map((s) => s.dataset.consent);
      const map = { storage: "网站存储", history: "浏览历史", updates: "自动检查更新", notifications: "通知权限" };
      if (state) {
        state.textContent = on.length
          ? "当前允许：" + on.map((k) => map[k]).join("、") + "。其余处理保持关闭。"
          : "仅允许必要处理：不创建 WebView、不写 Cookie、不发起自动更新请求、不申请通知权限。";
      }
      const badge = $("consentBadge");
      if (badge) badge.textContent = on.length ? "已允许 " + on.length + " 项" : "仅必要";
      switches.forEach((s) => {
        const row = s.closest(".ios-cell");
        if (row) row.dataset.on = s.getAttribute("aria-checked");
      });
    }
    switches.forEach((s) => s.addEventListener("click", () => {
      s.setAttribute("aria-checked", String(s.getAttribute("aria-checked") !== "true"));
      renderConsent();
    }));
    const onlyNecessary = $("onlyNecessary");
    if (onlyNecessary) onlyNecessary.addEventListener("click", () => {
      switches.forEach((s) => s.setAttribute("aria-checked", "false"));
      renderConsent(); toast("已选择：仅允许必要");
    });
    const allowSelected = $("allowSelected");
    if (allowSelected) allowSelected.addEventListener("click", () => {
      renderConsent(); toast("已保存所选隐私偏好");
    });
    renderConsent();
  }

  /* ---------- Page: Devices — live device frame ---------- */
  if (page === "devices") {
    const specs = {
      phone: { w: "118px", h: "230px", r: "24px", round: false, min: "360dp", qual: "values-sw360dp / h640dp", note: "单手可达工具栏与底部标签栏" },
      fold: { w: "240px", h: "210px", r: "20px", round: false, min: "600dp", qual: "values-sw600dp / w840dp", note: "超宽内容居中，侧栏按需展开" },
      tablet: { w: "260px", h: "200px", r: "16px", round: false, min: "840dp", qual: "values-sw840dp / w960dp", note: "双栏布局，更多内容一屏呈现" },
      watch: { w: "170px", h: "170px", r: "50%", round: true, min: "220dp", qual: "values-round / values-h360dp", note: "圆屏安全区与紧凑专用布局" }
    };
    const seg = $("deviceSeg");
    const frame = $("deviceFrame");
    function applyDevice(key) {
      const s = specs[key]; if (!s || !frame) return;
      frame.style.width = s.w; frame.style.height = s.h;
      frame.style.borderRadius = s.r; frame.classList.toggle("round", s.round);
      if ($("specMin")) $("specMin").textContent = s.min;
      if ($("specQual")) $("specQual").textContent = s.qual;
      if ($("specNote")) $("specNote").textContent = s.note;
      if ($("deviceTitle")) $("deviceTitle").textContent = ({ phone: "手机", fold: "折叠屏 / 超宽屏", tablet: "平板", watch: "手表" })[key];
    }
    if (seg) seg.addEventListener("qz:segment", (e) => applyDevice(e.detail));
    applyDevice(seg ? (seg.querySelector(".active") || seg.querySelector("button")).dataset.value : "phone");
  }

  /* ---------- Page: Releases — expandable timeline ---------- */
  if (page === "releases" || page === "download") {
    $$(".version-head").forEach((btn) => btn.addEventListener("click", () => {
      const card = btn.closest(".version-card");
      if (card) card.classList.toggle("open");
    }));
  }

  /* ---------- Page: Guide — interactive tour & search ---------- */
  if (page === "guide") {
    const steps = $$(".tour-step");
    const indicators = $$(".tour-dot");
    let idx = 0;
    function showStep(i) {
      idx = (i + steps.length) % steps.length;
      steps.forEach((s, n) => s.classList.toggle("hidden", n !== idx));
      indicators.forEach((d, n) => d.classList.toggle("active", n === idx));
      if ($("tourCounter")) $("tourCounter").textContent = (idx + 1) + " / " + steps.length;
    }
    indicators.forEach((d, i) => d.addEventListener("click", () => showStep(i)));
    const prev = $("tourPrev"), next = $("tourNext");
    if (prev) prev.addEventListener("click", () => showStep(idx - 1));
    if (next) next.addEventListener("click", () => showStep(idx + 1));
    if (steps.length) showStep(0);
    const faqSearch = $("faqSearch");
    if (faqSearch) faqSearch.addEventListener("input", () => {
      const q = faqSearch.value.trim().toLowerCase();
      let found = 0;
      $$(".accordion-item").forEach((item) => {
        const text = item.textContent.toLowerCase();
        const show = !q || text.includes(q);
        item.classList.toggle("hidden", !show);
        if (show) found++;
      });
      if ($("faqEmpty")) $("faqEmpty").classList.toggle("hidden", found > 0);
    });
  }

  /* ---------- Page: Security — update verification pipeline ---------- */
  if (page === "security") {
    const stepEls = $$(".pipeline-step");
    let current = 0, tamper = false;
    function renderPipeline() {
      stepEls.forEach((el, i) => {
        el.classList.remove("done", "active", "error");
        const state = el.querySelector(".pipeline-state");
        if (i < current) { el.classList.add("done"); if (state) state.textContent = "通过"; }
        else if (i === current) {
          el.classList.add(tamper ? "error" : "active");
          if (state) state.textContent = tamper ? "校验失败" : "进行中";
        } else if (state) state.textContent = "等待";
      });
      const out = $("pipelineResult");
      if (out) {
        if (tamper) out.textContent = "校验在「" + (stepEls[current]?.querySelector("strong")?.textContent || "") + "」中止：安装包未安装，已清理缓存并提示重试。";
        else if (current >= stepEls.length) out.textContent = "全部校验通过：仅同签名正式 APK 允许安装，可安全升级。";
        else out.textContent = "点击下方按钮逐步推进更新校验流程。";
      }
      const nextBtn = $("pipelineNext");
      if (nextBtn) nextBtn.textContent = current >= stepEls.length ? "重新演示" : "下一步 →";
    }
    const nextBtn = $("pipelineNext");
    if (nextBtn) nextBtn.addEventListener("click", () => {
      tamper = false;
      if (current >= stepEls.length) current = 0;
      else current++;
      renderPipeline();
    });
    const tamperBtn = $("pipelineTamper");
    if (tamperBtn) tamperBtn.addEventListener("click", () => {
      current = Math.min(2, stepEls.length - 1);
      tamper = true;
      renderPipeline();
      toast("已模拟篡改：更新流程安全中止");
    });
    const resetBtn = $("pipelineReset");
    if (resetBtn) resetBtn.addEventListener("click", () => { current = 0; tamper = false; renderPipeline(); });
    stepEls.forEach((el, i) => el.addEventListener("click", () => { current = i; tamper = false; renderPipeline(); }));
    renderPipeline();
  }

  /* ---------- Page: Download — App Store product page + real cached download ---------- */
  if (page === "download") {
    const btn = $("downloadButton");
    const mini = $("asMiniGet");
    const sticky = $("asSticky");
    const meta = document.querySelector(".as-get-meta");
    const modal = $("dlModal");
    const mStatus = $("dlModalStatus");
    const mBytes = $("dlModalBytes");
    const mFill = $("dlModalFill");
    const mVerify = $("dlModalVerify");
    const mSave = $("dlModalSave");
    const mHttp = $("dlModalHttp");
    const mClose = $("dlModalClose");
    const mVersion = $("dlModalVersion");

    let dlState = "idle", pct = 0, cachedBlob = null, busy = false, objectUrl = "";

    const expectedSha = () => (($("apkSha") && $("apkSha").textContent) || "").trim().toLowerCase();
    const apkName = () => (btn && btn.dataset.name) || "qingzhou-browser.apk";
    function fmtBytes(n) {
      if (!Number.isFinite(n) || n < 0) return "0 B";
      if (n >= 1024 * 1024) return (n / (1024 * 1024)).toFixed(2) + " MB";
      if (n >= 1024) return (n / 1024).toFixed(1) + " KB";
      return n + " B";
    }
    function openModal() {
      if (!modal) return;
      if (mVersion) mVersion.textContent = (($("dlVersion") && $("dlVersion").textContent) || "v1.3.9") + " · 正式签名 APK";
      modal.classList.add("open");
      modal.setAttribute("aria-hidden", "false");
    }
    function closeModal() {
      if (!modal) return;
      modal.classList.remove("open");
      modal.setAttribute("aria-hidden", "true");
    }
    function setModalProgress(received, total, label) {
      const p = total > 0 ? Math.min(100, (received / total) * 100) : 0;
      if (mStatus && label) mStatus.textContent = label;
      if (mBytes) mBytes.textContent = fmtBytes(received) + (total > 0 ? " / " + fmtBytes(total) : "");
      if (mFill) mFill.style.width = p.toFixed(1) + "%";
      pct = p;
      renderDl();
    }
    function renderDl() {
      if (!btn) return;
      btn.classList.toggle("progress", dlState === "downloading");
      btn.classList.toggle("done", dlState === "done");
      const ring = btn.querySelector(".as-progress-ring");
      if (dlState !== "downloading" && ring) ring.remove();
      const label = btn.querySelector(".as-get-label");
      if (label) label.textContent = dlState === "done" ? "保存" : dlState === "downloading" ? Math.round(pct) + "%" : "获取";
      if (mini) {
        mini.textContent = dlState === "downloading" ? Math.round(pct) + "%" : dlState === "done" ? "保存" : "获取";
        mini.classList.toggle("done", dlState === "done");
      }
      if (meta) {
        const size = ($("dlSize") && $("dlSize").textContent) || "5.2 MB";
        meta.innerHTML = dlState === "downloading"
          ? "<span>正在拉取到缓存… " + Math.round(pct) + "%</span><span>" + size + "</span>"
          : dlState === "done"
            ? "<span>已缓存 · 点击保存 APK</span><span>" + size + "</span>"
            : "<span>免费 · 开源</span><span>" + size + "</span>";
      }
    }
    function saveBlob(blob, name) {
      if (!blob) return false;
      try {
        if (objectUrl) URL.revokeObjectURL(objectUrl);
        objectUrl = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = objectUrl; a.download = name || apkName();
        document.body.appendChild(a); a.click(); a.remove();
        window.setTimeout(() => { if (objectUrl) { URL.revokeObjectURL(objectUrl); objectUrl = ""; } }, 60000);
        return true;
      } catch (_) { return false; }
    }
    function httpDownload() {
      const url = (btn && btn.dataset.apk) || "";
      if (!url) return;
      const a = document.createElement("a");
      a.href = url; a.download = apkName(); a.rel = "noopener";
      document.body.appendChild(a); a.click(); a.remove();
      if (mStatus) mStatus.textContent = "缓存通道不可用，已切换为 HTTP 直接下载";
      if (mVerify) { mVerify.className = "dl-verify"; mVerify.textContent = "正在通过 HTTPS 从 GitHub Releases 下载 " + apkName(); }
      toast("已切换为 HTTP 直接下载");
    }
    async function sha256Hex(blob) {
      if (!window.crypto || !crypto.subtle) return "";
      const buf = await blob.arrayBuffer();
      const hash = await crypto.subtle.digest("SHA-256", buf);
      return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, "0")).join("");
    }
    function cacheKey() {
      const mirror = (btn && btn.dataset.mirror) || "/qingzhou-browser-v" + SITE_VERSION + ".apk";
      return location.origin + mirror + "#" + expectedSha();
    }
    async function readCached() {
      if (!("caches" in window)) return null;
      try {
        const cache = await caches.open(APK_CACHE);
        const hit = await cache.match(cacheKey());
        if (!hit) return null;
        const blob = await hit.blob();
        const want = expectedSha();
        const headerSha = (hit.headers.get("X-QZ-SHA256") || "").toLowerCase();
        if (want && headerSha && headerSha !== want) { await cache.delete(cacheKey()); return null; }
        if (want) {
          const digest = await sha256Hex(blob);
          if (digest && digest !== want) { await cache.delete(cacheKey()); return null; }
          return { blob, digest, fromCache: true };
        }
        return { blob, digest: "", fromCache: true };
      } catch (_) { return null; }
    }
    async function fetchAndCache(onProgress) {
      const mirror = (btn && btn.dataset.mirror) || "";
      if (!mirror) throw new Error("no mirror");
      const res = await fetch(mirror, { cache: "no-store" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const total = Number(res.headers.get("Content-Length")) || 0;
      const chunks = [];
      let received = 0;
      if (res.body && res.body.getReader) {
        const reader = res.body.getReader();
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          chunks.push(value);
          received += value.length;
          onProgress(received, total);
        }
      } else {
        const buf = await res.arrayBuffer();
        chunks.push(new Uint8Array(buf));
        received = buf.byteLength;
        onProgress(received, total || received);
      }
      const blob = new Blob(chunks, { type: "application/vnd.android.package-archive" });
      if (total && received !== total) throw new Error("size mismatch");
      const digest = await sha256Hex(blob);
      const want = expectedSha();
      if (want && digest && digest !== want) throw new Error("sha256 mismatch");
      if ("caches" in window) {
        try {
          const cache = await caches.open(APK_CACHE);
          await cache.put(cacheKey(), new Response(blob, {
            headers: { "Content-Type": "application/vnd.android.package-archive", "X-QZ-SHA256": digest }
          }));
        } catch (_) { /* 缓存写入失败仍可直接保存 */ }
      }
      return { blob, digest, fromCache: false };
    }
    async function prepareDownload() {
      if (busy) return;
      busy = true;
      dlState = "downloading"; pct = 0;
      openModal();
      renderDl();
      if (mSave) { mSave.disabled = true; mSave.textContent = "正在准备…"; }
      if (mFill) { mFill.classList.remove("done"); mFill.style.width = "0%"; }
      if (mStatus) mStatus.textContent = "正在从服务器拉取安装包到缓存…";
      if (mBytes) mBytes.textContent = "0 B / " + (($("dlSize") && $("dlSize").textContent) || "5.2 MB");
      if (mVerify) { mVerify.className = "dl-verify"; mVerify.textContent = "正在建立安全连接…"; }
      try {
        let result = await readCached();
        if (result) {
          setModalProgress(result.blob.size, result.blob.size, "已从缓存读取完整安装包");
        } else {
          result = await fetchAndCache((received, total) => {
            setModalProgress(received, total, "正在从服务器拉取安装包到缓存…");
          });
        }
        cachedBlob = result.blob;
        dlState = "done"; pct = 100;
        renderDl();
        if (mFill) { mFill.classList.add("done"); mFill.style.width = "100%"; }
        if (mStatus) mStatus.textContent = result.fromCache ? "缓存已就绪，可直接保存安装包" : "安装包已完整拉取并写入缓存";
        if (mBytes) mBytes.textContent = fmtBytes(result.blob.size) + " / " + fmtBytes(result.blob.size);
        const want = expectedSha();
        if (result.digest) {
          const ok = !want || result.digest === want;
          if (mVerify) {
            mVerify.className = "dl-verify " + (ok ? "ok" : "err");
            mVerify.textContent = (ok ? "✓ SHA-256 校验通过：" : "✕ SHA-256 不匹配：") + result.digest;
          }
          if (!ok) { cachedBlob = null; throw new Error("sha256 mismatch"); }
        } else if (mVerify) {
          mVerify.className = "dl-verify";
          mVerify.textContent = "已完整下载 " + fmtBytes(result.blob.size) + "（当前环境不支持 WebCrypto，可在下方核对 SHA-256）";
        }
        if (mSave) { mSave.disabled = false; mSave.textContent = "保存 APK 到设备"; }
        toast("已缓存 · 正在保存 APK");
        saveBlob(cachedBlob, apkName());
        if (mStatus) mStatus.textContent = "已弹出保存窗口 · 可再次点击保存";
      } catch (err) {
        cachedBlob = null;
        dlState = "idle"; pct = 0;
        renderDl();
        if (mFill) mFill.classList.remove("done");
        if (mSave) { mSave.disabled = true; mSave.textContent = "缓存不可用"; }
        if (mVerify) { mVerify.className = "dl-verify err"; mVerify.textContent = "缓存拉取失败：" + (err && err.message ? err.message : "网络异常"); }
        // 这一步不行就直接 HTTP 下载
        httpDownload();
      } finally {
        busy = false;
      }
    }
    function startDownload() {
      if (busy || dlState === "downloading") return;
      if (dlState === "done" && cachedBlob) {
        openModal();
        if (mStatus) mStatus.textContent = "缓存已就绪，可直接保存安装包";
        saveBlob(cachedBlob, apkName());
        return;
      }
      prepareDownload();
    }
    if (btn) btn.addEventListener("click", startDownload);
    if (mini) mini.addEventListener("click", startDownload);
    if (mSave) mSave.addEventListener("click", () => {
      if (cachedBlob) { saveBlob(cachedBlob, apkName()); toast("已保存 APK"); }
    });
    if (mHttp) mHttp.addEventListener("click", httpDownload);
    if (mClose) mClose.addEventListener("click", closeModal);
    if (modal) modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });
    renderDl();

    const share = $("asShare");
    if (share) share.addEventListener("click", async () => {
      try {
        if (navigator.share) await navigator.share({ title: "轻舟浏览器 — 获取应用", url: location.href });
        else { await copyText(location.href); toast("页面链接已复制"); }
      } catch (_) {}
    });

    const track = $("asShotsTrack");
    const dots = $("asShotsDots");
    const shots = track ? $$(".as-shot", track) : [];
    if (track && dots && shots.length) {
      const gap = 16;
      shots.forEach((_, i) => {
        const d = document.createElement("span");
        if (i === 0) d.classList.add("active");
        d.addEventListener("click", () => track.scrollTo({ left: i * (shots[0].offsetWidth + gap), behavior: "smooth" }));
        dots.appendChild(d);
      });
      track.addEventListener("scroll", () => {
        const idx = Math.max(0, Math.min(shots.length - 1, Math.round(track.scrollLeft / (shots[0].offsetWidth + gap))));
        $$("span", dots).forEach((d, i) => d.classList.toggle("active", i === idx));
      }, { passive: true });
      const step = (dir) => {
        const cur = Math.round(track.scrollLeft / (shots[0].offsetWidth + gap));
        const target = Math.max(0, Math.min(shots.length - 1, cur + dir));
        track.scrollTo({ left: target * (shots[0].offsetWidth + gap), behavior: "smooth" });
      };
      const prev = $("asShotPrev"), next = $("asShotNext");
      if (prev) prev.addEventListener("click", () => step(-1));
      if (next) next.addEventListener("click", () => step(1));
    }

    const desc = $("asDescBody"), more = $("asDescMore");
    if (desc && more) {
      desc.classList.add("collapsed");
      more.addEventListener("click", () => {
        const collapsed = desc.classList.toggle("collapsed");
        more.textContent = collapsed ? "更多" : "收起";
        more.setAttribute("aria-expanded", String(!collapsed));
      });
    }

    if (sticky) window.addEventListener("scroll", () => {
      const show = window.scrollY > 220;
      sticky.classList.toggle("show", show);
      sticky.setAttribute("aria-hidden", String(!show));
    }, { passive: true });
  }
})();
