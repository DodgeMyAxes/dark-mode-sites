// PPBO : milliers séparés dans les nombres affichés (2700000 → 2 700 000).
// Chaque tranche de trois chiffres est mise dans un <span> décalé en CSS (ppbo.css) :
// l'espace est seulement visuel, le texte lu par le site ou copié reste 2700000.
(() => {
  const UNIT = "\\s*(?:pp\\$|pi[èe]ces?|jetons?|[ée]cailles?|points?|pts)";
  // Ni identifiant (#0557, n°12345, id=…), ni décimale, ni nombre collé à un mot (sauf une unité)
  const NUMBER = new RegExp(`(?<![\\p{L}\\d_#=?&°]|°\\s|\\d[.,])[1-9]\\d{3,}(?=${UNIT}|(?![\\p{L}\\d_]|[.,]\\d))`, "giu");
  const STARTS_WITH_UNIT = new RegExp(`^${UNIT}`, "iu");
  const YEAR = /^(?:19|20)\d\d$/;

  // Saisies, listes du site et compteurs du casino : leur contenu peut être relu par les scripts du site
  const SKIP =
    "script, style, noscript, textarea, select, title, [contenteditable], .pokdropdown, .chat, #jetonsEncours, #nbJackpot, .dms-milliers";

  const formatText = (node) => {
    const text = node.data;
    if (!/\d{4}/.test(text) || !node.parentElement || node.parentElement.closest(SKIP)) return;
    const parts = document.createDocumentFragment();
    let end = 0;
    for (const { 0: number, index } of text.matchAll(NUMBER)) {
      const after = index + number.length;
      // 2026 est une année, sauf suivi d'une unité (2026 pièces)
      if (YEAR.test(number) && !STARTS_WITH_UNIT.test(text.slice(after))) continue;
      const head = number.length % 3 || 3;
      parts.append(text.slice(end, index + head));
      for (let i = head; i < number.length; i += 3) {
        const group = document.createElement("span");
        group.className = "dms-milliers";
        group.textContent = number.slice(i, i + 3);
        parts.append(group);
      }
      end = after;
    }
    if (!end) return;
    parts.append(text.slice(end));
    node.replaceWith(parts);
  };

  const formatTree = (root) => {
    if (root.nodeType === Node.TEXT_NODE) return formatText(root);
    if (root.nodeType !== Node.ELEMENT_NODE) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(formatText);
  };

  const start = () => {
    formatTree(document.body);
    // Contenu ajouté ensuite (infobulles, fenêtres, listes rafraîchies)
    new MutationObserver((records) => {
      for (const { type, target, addedNodes } of records) {
        if (type === "characterData") formatTree(target);
        else addedNodes.forEach(formatTree);
      }
    }).observe(document.body, { childList: true, characterData: true, subtree: true });
  };

  // Page entière d'abord : un nombre peut être coupé en deux pendant le chargement
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
