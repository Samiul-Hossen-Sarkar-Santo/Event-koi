/**
 * Client-side HTML Sanitization Utility
 * Prevents XSS attacks when rendering user-generated content
 */

const Sanitizer = {
  /**
   * HTML entity map for escaping
   */
  entityMap: {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#x27;',
    '/': '&#x2F;',
    '`': '&#x60;',
    '=': '&#x3D;'
  },

  /**
   * Escape HTML entities to prevent XSS
   * @param {string} str - String to escape
   * @returns {string} Escaped string safe for innerHTML
   */
  escapeHtml(str) {
    if (typeof str !== 'string') return '';
    return str.replace(/[&<>"'`=\/]/g, (s) => this.entityMap[s]);
  },

  /**
   * Sanitize HTML content - allows only safe tags
   * @param {string} html - HTML string to sanitize
   * @returns {string} Sanitized HTML
   */
  sanitizeHtml(html) {
    if (typeof html !== 'string') return '';
    
    // Create a temporary element
    const temp = document.createElement('div');
    temp.innerHTML = html;
    
    // Remove dangerous elements
    const dangerousTags = ['script', 'iframe', 'object', 'embed', 'form', 'input', 'button', 'textarea', 'select', 'style', 'link', 'meta', 'base'];
    dangerousTags.forEach(tag => {
      const elements = temp.querySelectorAll(tag);
      elements.forEach(el => el.remove());
    });
    
    // Remove dangerous attributes from all elements
    const allElements = temp.querySelectorAll('*');
    allElements.forEach(el => {
      // Remove event handlers and dangerous attributes
      const attrs = Array.from(el.attributes);
      attrs.forEach(attr => {
        const name = attr.name.toLowerCase();
        const value = attr.value.toLowerCase();
        
        // Remove on* event handlers
        if (name.startsWith('on')) {
          el.removeAttribute(attr.name);
        }
        // Remove javascript: URLs
        if (value.includes('javascript:') || value.includes('data:') || value.includes('vbscript:')) {
          el.removeAttribute(attr.name);
        }
        // Remove dangerous attributes
        if (['srcdoc', 'formaction', 'xlink:href'].includes(name)) {
          el.removeAttribute(attr.name);
        }
      });
      
      // Only allow safe href values
      if (el.hasAttribute('href')) {
        const href = el.getAttribute('href').toLowerCase().trim();
        if (href.startsWith('javascript:') || href.startsWith('data:') || href.startsWith('vbscript:')) {
          el.removeAttribute('href');
        }
      }
      
      // Only allow safe src values
      if (el.hasAttribute('src')) {
        const src = el.getAttribute('src').toLowerCase().trim();
        if (src.startsWith('javascript:') || src.startsWith('data:text/html') || src.startsWith('vbscript:')) {
          el.removeAttribute('src');
        }
      }
    });
    
    return temp.innerHTML;
  },

  /**
   * Sanitize for use in URLs
   * @param {string} str - String to encode
   * @returns {string} URL-safe string
   */
  encodeUrl(str) {
    if (typeof str !== 'string') return '';
    return encodeURIComponent(str);
  },

  /**
   * Sanitize for use in HTML attributes
   * @param {string} str - String to sanitize
   * @returns {string} Attribute-safe string
   */
  sanitizeAttribute(str) {
    if (typeof str !== 'string') return '';
    return str.replace(/['"<>&]/g, (s) => this.entityMap[s]);
  },

  /**
   * Create safe text node (safest option for plain text)
   * @param {string} str - Text content
   * @returns {Text} Text node
   */
  createTextNode(str) {
    return document.createTextNode(str || '');
  },

  /**
   * Safely set text content of an element
   * @param {HTMLElement} element - Element to update
   * @param {string} text - Text to set
   */
  setTextContent(element, text) {
    if (element) {
      element.textContent = text || '';
    }
  },

  /**
   * Safely set innerHTML with sanitization
   * @param {HTMLElement} element - Element to update
   * @param {string} html - HTML to set (will be sanitized)
   */
  setInnerHTML(element, html) {
    if (element) {
      element.innerHTML = this.sanitizeHtml(html);
    }
  }
};

// Make available globally
window.Sanitizer = Sanitizer;
