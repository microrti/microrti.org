// Replaces the theme's Mermaid set-up (themes/hugo-book/assets/mermaid.js). Every colour of a diagram,
// clusters and edge labels included, comes from the site's palette, the text uses the font of the page,
// and the diagrams are drawn again when the colour theme changes (window.mrtiRenderDiagrams).
// Mermaid itself (data-library, layouts/_partials/docs/shortcodes/mermaid.html) is loaded only when a
// diagram comes within a screen or so of the view; without IntersectionObserver, at the first scroll or
// when the browser is idle.
(function () {
  const overrides = JSON.parse(document.currentScript.dataset.config || '{}');
  const library = document.currentScript.dataset.library;
  const sources = new Map();
  let started = false;

  function config() {
    const root = getComputedStyle(document.documentElement);
    const css = (name) => root.getPropertyValue(name).trim();
    const theme = document.documentElement.dataset.theme || '';
    const darkMode = theme.endsWith('dark')
      || (theme.endsWith('auto') && matchMedia('(prefers-color-scheme: dark)').matches);
    const fontFamily = getComputedStyle(document.body).fontFamily;
    return Object.assign({
      startOnLoad: false,
      theme: 'base',
      fontFamily,
      flowchart: { wrappingWidth: 320 },
      themeVariables: {
        darkMode,
        fontFamily,
        background: css('--body-background'),
        primaryColor: css('--body-background'),
        primaryTextColor: css('--body-font-color'),
        primaryBorderColor: css('--gray-500'),
        lineColor: css('--gray-500'),
        textColor: css('--body-font-color'),
        clusterBkg: css('--gray-100'),
        clusterBorder: css('--gray-200'),
        titleColor: css('--body-font-color'),
        edgeLabelBackground: css('--body-background'),
        noteBkgColor: css('--gray-100'),
        noteTextColor: css('--body-font-color'),
        // Charts (xychart): the first series is MicroRTI in the accent colour, the second a reference in
        // gray. The pairs were checked for colour-blind separation against each theme's background.
        xyChart: {
          backgroundColor: css('--body-background'),
          titleColor: css('--body-font-color'),
          xAxisTitleColor: css('--gray-500'),
          xAxisLabelColor: css('--gray-500'),
          xAxisTickColor: css('--gray-200'),
          xAxisLineColor: css('--gray-200'),
          yAxisTitleColor: css('--gray-500'),
          yAxisLabelColor: css('--gray-500'),
          yAxisTickColor: css('--gray-200'),
          yAxisLineColor: css('--gray-200'),
          plotColorPalette: darkMode ? '#2b9fc6, #55646d' : '#007fa8, #a3aeb5',
        },
      },
    }, overrides);
  }

  async function render() {
    const nodes = Array.from(document.querySelectorAll('pre.mermaid'));
    // Before Mermaid is loaded there is nothing to draw again: the first drawing takes the theme of then.
    if (nodes.length === 0 || !window.mermaid) return;
    for (const node of nodes) {
      if (!sources.has(node)) sources.set(node, node.textContent);
      node.removeAttribute('data-processed');
      node.textContent = sources.get(node);
    }
    mermaid.initialize(config());
    await mermaid.run({ nodes });
  }

  function start() {
    if (started) return;
    started = true;
    const script = document.createElement('script');
    script.src = library;
    script.addEventListener('load', render);
    document.head.appendChild(script);
  }

  function watch() {
    const nodes = document.querySelectorAll('pre.mermaid');
    if (nodes.length === 0) return;
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver((entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        start();
      }, { rootMargin: '100% 0px' });
      nodes.forEach((node) => observer.observe(node));
    } else {
      addEventListener('scroll', start, { once: true, passive: true });
      if (window.requestIdleCallback) requestIdleCallback(start, { timeout: 3000 });
      else setTimeout(start, 3000);
    }
  }

  window.mrtiRenderDiagrams = render;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch);
  else watch();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', render);
})();
