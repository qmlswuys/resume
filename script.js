/* ============================================================
   简历网站交互：导出 PDF、在线编辑、本地自动保存
   ============================================================ */
(function () {
  "use strict";

  var STORAGE_KEY = "resume-content-v1";
  var AVATAR_KEY = "resume-avatar-v1";
  var AVATAR_VISIBLE_KEY = "resume-avatar-visible-v1";
  var resume = document.getElementById("resume");
  var printBtn = document.getElementById("printBtn");
  var editToggle = document.getElementById("editToggle");
  var avatarToggle = document.getElementById("avatarToggle");
  var resetBtn = document.getElementById("resetBtn");
  var editBanner = document.getElementById("editBanner");
  var avatar = document.getElementById("avatar");
  var avatarImg = document.getElementById("avatarImg");
  var avatarRemove = document.getElementById("avatarRemove");
  var avatarInput = document.getElementById("avatarInput");
  var addSkillBtn = document.getElementById("addSkillBtn");

  /* 默认占位头像（内联 SVG 剪影，离线可用） */
  var DEFAULT_AVATAR =
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200'%3E" +
    "%3Crect width='200' height='200' rx='100' fill='%23dbeafe'/%3E" +
    "%3Ccircle cx='100' cy='76' r='34' fill='%2393b4f5'/%3E" +
    "%3Cpath d='M100 122c-40 0-64 26-68 62 9 12 38 18 68 18s59-6 68-18c-4-36-28-62-68-62z' fill='%2393b4f5'/%3E" +
    "%3C/svg%3E";

  var DEFAULT_HTML = resume.innerHTML;
  var editing = false;

  /* ---------- 恢复用户上次编辑的内容与头像 ---------- */
  try {
    var saved = localStorage.getItem(STORAGE_KEY);
    if (saved) resume.innerHTML = saved;
  } catch (e) { /* 隐私模式等场景忽略 */ }

  var savedAvatar = null;
  try { savedAvatar = localStorage.getItem(AVATAR_KEY); } catch (e) { /* 忽略 */ }
  avatarImg.src = savedAvatar || DEFAULT_AVATAR;

  /* ---------- 头像显示 / 隐藏（可选项，选择会记住） ---------- */
  function applyAvatarVisibility(show) {
    resume.classList.toggle("no-avatar", !show);
    avatarToggle.textContent = show ? "隐藏头像" : "显示头像";
  }
  try {
    var vis = localStorage.getItem(AVATAR_VISIBLE_KEY);
    applyAvatarVisibility(vis !== "0");
  } catch (e) { applyAvatarVisibility(true); }

  avatarToggle.addEventListener("click", function () {
    var show = resume.classList.contains("no-avatar"); // 当前隐藏则改为显示
    applyAvatarVisibility(show);
    try { localStorage.setItem(AVATAR_VISIBLE_KEY, show ? "1" : "0"); } catch (e) { /* 忽略 */ }
  });

  /* ---------- 头像：点击选择本地图片 ---------- */
  avatar.addEventListener("click", function () {
    avatarInput.click();
  });

  avatarInput.addEventListener("change", function () {
    var file = avatarInput.files && avatarInput.files[0];
    avatarInput.value = "";
    if (!file) return;

    if (!file.type || file.type.indexOf("image/") !== 0) {
      window.alert("请选择图片文件（JPG / PNG / WebP 等）。");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      window.alert("图片过大，请选择 2MB 以内的图片。");
      return;
    }

    var reader = new FileReader();
    reader.onload = function () {
      avatarImg.src = reader.result;
      try { localStorage.setItem(AVATAR_KEY, reader.result); } catch (e) {
        window.alert("头像保存失败（可能超出浏览器存储限制），但本次仍可显示与导出。");
      }
    };
    reader.onerror = function () {
      window.alert("读取图片失败，请重试。");
    };
    reader.readAsDataURL(file);
  });

  /* ---------- 头像：移除，恢复默认占位 ---------- */
  avatarRemove.addEventListener("click", function (e) {
    e.stopPropagation();
    avatarImg.src = DEFAULT_AVATAR;
    try { localStorage.removeItem(AVATAR_KEY); } catch (err) { /* 忽略 */ }
  });

  /* ---------- 导出 PDF：调用浏览器打印，选择「另存为 PDF」 ---------- */
  printBtn.addEventListener("click", function () {
    if (document.activeElement && document.activeElement.blur) {
      document.activeElement.blur(); // 收起编辑光标，保证 PDF 无闪烁光标
    }
    window.print();
  });

  /* ---------- 编辑模式：点击文字直接修改，关闭时自动保存 ---------- */
  function syncEditUI() {
    addSkillBtn.hidden = !editing;
  }

  editToggle.addEventListener("click", function () {
    editing = !editing;
    resume.contentEditable = String(editing);
    resume.classList.toggle("editing", editing);
    editBanner.hidden = !editing;
    editToggle.textContent = editing ? "完成编辑" : "编辑内容";
    syncEditUI();

    if (!editing) {
      try {
        localStorage.setItem(STORAGE_KEY, resume.innerHTML);
      } catch (e) { /* 忽略写入失败 */ }
    }
  });

  /* ---------- 添加技能：生成带背景的新标签并直接输入 ---------- */
  addSkillBtn.addEventListener("click", function () {
    var tags = resume.querySelector(".tags");
    if (!tags) return;
    var tag = document.createElement("span");
    tag.className = "tag";
    tag.textContent = "新技能";
    tags.appendChild(tag);
    tag.focus();
    try {
      var range = document.createRange();
      range.selectNodeContents(tag);
      var sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
    } catch (e) { /* 忽略选区失败 */ }
  });

  /* ---------- 恢复示例内容（清除本地保存） ---------- */
  resetBtn.addEventListener("click", function () {
    var ok = window.confirm("确定要恢复为示例内容吗？你当前的修改将被清除。");
    if (!ok) return;
    resume.innerHTML = DEFAULT_HTML;
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) { /* 忽略 */ }
    avatarImg.src = DEFAULT_AVATAR;
    try { localStorage.removeItem(AVATAR_KEY); } catch (e) { /* 忽略 */ }
    try { localStorage.removeItem(AVATAR_VISIBLE_KEY); } catch (e) { /* 忽略 */ }
    applyAvatarVisibility(true);
    syncEditUI();
  });

  /* ---------- 提示：编辑状态下按 Ctrl/Cmd+P 导出，先自动保存 ---------- */
  window.addEventListener("keydown", function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "p") {
      if (editing) {
        try { localStorage.setItem(STORAGE_KEY, resume.innerHTML); } catch (err) { /* 忽略 */ }
      }
    }
  });
})();
