/**
 * <bddc-foster-reimbursement> — Wix Studio Custom Element
 * Big Dogs Don't Cry Animal Rescue — public Foster Reimbursement page
 *
 * Shows the Google Apps Script form in gas/foster-reimbursement/ (Code.gs + Form.html)
 * on bigdogsdontcry.com, sized to fit its content so there's no inner scrollbar.
 *
 * Usage in Wix Studio:
 *   1. Deploy the Apps Script web app (steps at the top of gas/foster-reimbursement/Code.gs)
 *      and paste its /exec URL into GAS_WEB_APP_URL below (or set the element's
 *      data-form-url attribute to it).
 *   2. Create a public page with the URL slug /foster-reimbursement
 *   3. Add a Custom Element, stretched to full width
 *   4. Server URL: https://cdn.jsdelivr.net/gh/justthescript/BDDC-Pages@main/bddc-foster-reimbursement.js
 *   5. Tag Name:   bddc-foster-reimbursement
 *
 * The site footer links to https://www.bigdogsdontcry.com/foster-reimbursement.
 */

(function () {
  const GAS_WEB_APP_URL = 'https://script.google.com/macros/s/AKfycbxwkT5hnnU_mQe2SpQTt70mO-KxIHBJSg3ceFONsqNvsrWMF1BNExESCkklkZZRoUSF/exec';

  class BDDCFosterReimbursement extends HTMLElement {
    connectedCallback() {
      if (this.shadowRoot) return;
      const url = this.getAttribute('data-form-url') || GAS_WEB_APP_URL;
      const root = this.attachShadow({ mode: 'open' });
      root.innerHTML = `
        <style>
          :host { display: block; width: 100%; }
          .wrap { position: relative; width: 100%; min-height: 400px; }
          iframe {
            display: block;
            width: 100%;
            height: 2000px;
            border: 0;
            background: #fff;
          }
          .loading {
            position: absolute;
            inset: 0 0 auto 0;
            padding: 80px 20px;
            text-align: center;
            font-family: "Raleway", "Segoe UI", system-ui, sans-serif;
            color: #c2255c;
            font-weight: 600;
          }
          .loading[hidden] { display: none; }
          .fallback {
            text-align: center;
            padding: 12px 20px 24px;
            font: 14px "Raleway", "Segoe UI", system-ui, sans-serif;
            color: #555;
          }
          .fallback a { color: #c2255c; font-weight: 700; }
        </style>
        <div class="wrap">
          <div class="loading">🐾 Loading the reimbursement form…</div>
          <iframe title="Foster Reimbursement Form" src="${url.replace(/"/g, '&quot;')}"
                  allow="camera" loading="eager"></iframe>
        </div>
        <p class="fallback">
          Form not loading? <a href="${url.replace(/"/g, '&quot;')}" target="_blank" rel="noopener">Open it in a new tab</a>.
        </p>
      `;

      const iframe = root.querySelector('iframe');
      const loading = root.querySelector('.loading');
      iframe.addEventListener('load', () => { loading.hidden = true; });

      this._onMessage = (e) => {
        let host = '';
        try { host = new URL(e.origin).hostname; } catch (err) { return; }
        const okOrigin = /(^|\.)googleusercontent\.com$|(^|\.)script\.google\.com$/.test(host);
        if (!okOrigin || !e.data || typeof e.data !== 'object') return;
        if (e.data.type === 'bddc-foster-reimb-height') {
          const h = Math.max(400, Math.min(10000, Number(e.data.height) || 0));
          iframe.style.height = h + 'px';
          loading.hidden = true;
        } else if (e.data.type === 'bddc-foster-reimb-scroll') {
          this.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      };
      window.addEventListener('message', this._onMessage);
    }

    disconnectedCallback() {
      if (this._onMessage) window.removeEventListener('message', this._onMessage);
    }
  }

  if (!customElements.get('bddc-foster-reimbursement')) {
    customElements.define('bddc-foster-reimbursement', BDDCFosterReimbursement);
  }
})();
