// Replaces the theme's Mermaid set-up (themes/hugo-book/assets/mermaid.js). Every colour of a diagram,
// clusters and edge labels included, comes from the site's palette, the text uses the font of the page,
// and the diagrams are drawn again when the colour theme changes (window.mrtiRenderDiagrams).
(function () {
  const overrides = JSON.parse(document.currentScript.dataset.config || '{}');
  const sources = new Map();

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
    if (nodes.length === 0) return;
    for (const node of nodes) {
      if (!sources.has(node)) sources.set(node, node.textContent);
      node.removeAttribute('data-processed');
      node.textContent = sources.get(node);
    }
    mermaid.initialize(config());
    await mermaid.run({ nodes });
  }

  window.mrtiRenderDiagrams = render;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render);
  else render();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', render);
})();
