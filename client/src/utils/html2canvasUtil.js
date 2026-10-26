import html2canvas from 'html2canvas';

/**
 * Safe wrapper around html2canvas to sanitize modern CSS color functions
 * like oklch() and oklab() which break html2canvas's CSS parser.
 */
export const safeHtml2Canvas = async (element, options = {}) => {
  const { onclone: userOnClone, ...restOptions } = options;

  const defaultOptions = {
    scale: 2,
    useCORS: true,
    allowTaint: true,
    logging: false,
    backgroundColor: '#ffffff',
    windowWidth: 1200,
    scrollX: 0,
    scrollY: 0,
    onclone: (clonedDoc, clonedElement) => {
      // 1. Convert all <link rel="stylesheet"> elements into inline <style> tags with sanitized CSS
      const linkElements = Array.from(clonedDoc.querySelectorAll('link[rel="stylesheet"]'));
      linkElements.forEach(link => {
        try {
          const sheet = Array.from(document.styleSheets).find(s => s.href === link.href) || link.sheet;
          if (sheet) {
            let cssText = '';
            const rules = sheet.cssRules || sheet.rules;
            if (rules) {
              for (let i = 0; i < rules.length; i++) {
                cssText += rules[i].cssText + '\n';
              }
            }
            if (cssText) {
              const sanitizedText = cssText
                .replace(/oklch\([^)]+\)/gi, '#475569')
                .replace(/oklab\([^)]+\)/gi, '#475569');
              const styleEl = clonedDoc.createElement('style');
              styleEl.textContent = sanitizedText;
              link.parentNode.replaceChild(styleEl, link);
            }
          }
        } catch (e) {
          // Ignore cross-origin access limitations
        }
      });

      // 2. Sanitize all <style> elements in cloned document
      const styleElements = clonedDoc.querySelectorAll('style');
      styleElements.forEach(styleEl => {
        if (styleEl.textContent && (styleEl.textContent.includes('oklch') || styleEl.textContent.includes('oklab'))) {
          styleEl.textContent = styleEl.textContent
            .replace(/oklch\([^)]+\)/gi, '#475569')
            .replace(/oklab\([^)]+\)/gi, '#475569');
        }
      });

      // 3. Sanitize any inline style attributes with oklch/oklab
      const allNodes = clonedDoc.querySelectorAll('*');
      allNodes.forEach(node => {
        const styleAttr = node.getAttribute && node.getAttribute('style');
        if (styleAttr && (styleAttr.includes('oklch') || styleAttr.includes('oklab'))) {
          node.setAttribute('style', styleAttr.replace(/oklch\([^)]+\)/gi, '#475569').replace(/oklab\([^)]+\)/gi, '#475569'));
        }
      });

      // 4. Unclip parent containers so modal viewport doesn't chop off document bottom/footer
      let ancestor = clonedElement;
      while (ancestor && ancestor !== clonedDoc.body) {
        if (ancestor.style) {
          ancestor.style.overflow = 'visible';
          ancestor.style.maxHeight = 'none';
        }
        ancestor = ancestor.parentElement;
      }
      if (clonedDoc.body) {
        clonedDoc.body.style.overflow = 'visible';
        clonedDoc.body.style.maxHeight = 'none';
      }
      if (clonedDoc.documentElement) {
        clonedDoc.documentElement.style.overflow = 'visible';
        clonedDoc.documentElement.style.maxHeight = 'none';
      }

      // Call user's custom onclone callback if provided
      if (typeof userOnClone === 'function') {
        userOnClone(clonedDoc, clonedElement);
      }
    },
    ...restOptions
  };

  return await html2canvas(element, defaultOptions);
};
