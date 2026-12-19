"use strict";

const one = (selector, root = document) => root.querySelector(selector);
const many = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const html = document.documentElement;
const theme = one("#theme");
const menu = one("#toggle");
const nav = one("#sections");
const newsButton = one("#news-toggle");
const olderNews = one("#older-news");
const switches = many("[data-list]");
const papers = many(".paper");
const citation = one("#citation");
const snippet = one("pre", citation);
const copied = one("#copied");

function icon(button, id) {
  one("use", button).setAttribute("href", "#" + id);
}

function applyTheme(dark) {
  html.dataset.theme = dark ? "dark" : "light";
  const label = dark ? "Use light theme" : "Use dark theme";
  theme.title = label;
  theme.setAttribute("aria-label", label);
  icon(theme, dark ? "sun" : "moon");
  one('meta[name="theme-color"]').content = dark ? "#13171f" : "#fdfdfc";
}

applyTheme(html.dataset.theme === "dark");
theme.addEventListener("click", () => {
  applyTheme(html.dataset.theme !== "dark");
  try {
    localStorage.setItem("bw-theme", html.dataset.theme);
  } catch {}
});

function setMenu(open) {
  nav.classList.toggle("visible", open);
  menu.setAttribute("aria-expanded", String(open));
  menu.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  icon(menu, open ? "close" : "menu");
}
menu.addEventListener("click", () => {
  setMenu(!nav.classList.contains("visible"));
  if (nav.classList.contains("visible")) one("a", nav).focus();
});
document.addEventListener("click", (event) => {
  if (!menu.contains(event.target) && nav.classList.contains("visible")) setMenu(false);
});
document.addEventListener("focusin", (event) => {
  if (!nav.contains(event.target) && !menu.contains(event.target)) setMenu(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && nav.classList.contains("visible")) {
    setMenu(false);
    menu.focus();
  }
});

olderNews.hidden = true;
newsButton.addEventListener("click", () => {
  olderNews.hidden = !olderNews.hidden;
  newsButton.setAttribute("aria-expanded", String(!olderNews.hidden));
  one("span", newsButton).textContent = olderNews.hidden ? "Show all" : "Show less";
});

function showPapers(list) {
  switches.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.list === list)));
  papers.forEach((paper) => {
    paper.hidden = list === "selected" && !paper.hasAttribute("data-selected");
  });
}
switches.forEach((button) =>
  button.addEventListener("click", () => {
    showPapers(button.dataset.list);
    const target = document.getElementById(location.hash.slice(1));
    if (target && target.hidden && papers.includes(target)) {
      try {
        history.replaceState(null, "", "#publications");
      } catch {}
    }
  })
);

// Reveal a paper before following a news link, including direct bookmarks.
function revealPaper(hash) {
  const paper = papers.find((item) => "#" + item.id === hash);
  if (paper && paper.hidden) {
    showPapers("all");
    return paper;
  }
}
showPapers("selected");
many('a[href^="#"]').forEach((link) => {
  link.addEventListener("click", () => revealPaper(link.getAttribute("href")));
});
function restoreTarget() {
  const paper = revealPaper(location.hash);
  if (paper) paper.scrollIntoView({ behavior: "instant" });
}
window.addEventListener("hashchange", restoreTarget);
restoreTarget();

const sections = many("nav a").map((link) => ({
  link,
  section: document.getElementById(link.getAttribute("href").slice(1)),
}));
function updateCurrent() {
  const threshold = one(".top").offsetHeight + Math.min(window.innerHeight * 0.23, 140);
  let current = sections[0];
  for (const item of sections) {
    if (item.section.getBoundingClientRect().top <= threshold) current = item;
  }
  if (html.scrollHeight <= window.scrollY + window.innerHeight + 2) current = sections[sections.length - 1];
  for (const item of sections) {
    if (item === current) item.link.setAttribute("aria-current", "location");
    else item.link.removeAttribute("aria-current");
  }
}
window.addEventListener("scroll", updateCurrent, { passive: true });
window.addEventListener("resize", updateCurrent);
updateCurrent();

many(".cite").forEach((button) => {
  const article = button.closest("article");
  button.setAttribute("aria-label", "BibTeX for " + one("h3", article).textContent);
  button.addEventListener("click", () => {
    snippet.textContent = one("template", article).content.textContent.trim();
    copied.textContent = "";
    citation.showModal();
    snippet.scrollTop = 0;
  });
});
citation.addEventListener("click", (event) => {
  if (event.target !== citation) return;
  const rect = citation.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) citation.close();
});
one("#copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(snippet.textContent);
    copied.textContent = "Copied";
  } catch {
    const range = document.createRange();
    range.selectNodeContents(snippet);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    copied.textContent = "Citation selected. Use your device’s copy command.";
  }
});
