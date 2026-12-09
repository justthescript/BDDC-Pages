/**
 * <bddc-foster-reimbursement> — Wix Studio Custom Element
 * Big Dogs Don't Cry Animal Rescue — public Foster Reimbursement form
 *
 * The form is built right into the page. Each submission is sent in the background to the
 * Google Apps Script web app in gas/foster-reimbursement/Code.gs (its doPost), which saves the
 * receipts to Drive, adds a row to the Sheet and sends the emails. Visitors never load a
 * Google page, so being signed in to several Google accounts can't block the form.
 *
 * Usage in Wix Studio:
 *   1. Create a public page with the URL slug /foster-reimbursement
 *   2. Add a Custom Element, stretched to full width
 *   3. Server URL: https://justthescript.github.io/BDDC-Pages/bddc-foster-reimbursement.js
 *   4. Tag Name:   bddc-foster-reimbursement
 *
 * The site footer links to https://www.bigdogsdontcry.com/foster-reimbursement.
 */

(function () {
  // Apps Script web app (Deploy → Manage deployments). Can be overridden with data-endpoint.
  const GAS_WEB_APP_URL =
    'https://script.google.com/macros/s/AKfycbyDemNQfCZ3Nh19MMafz7AE3l4RcrxdkTzbVZht3UfYED8WGPmh1BpjVHXwWQy7BP0D/exec';

  // Keep in step with CONFIG.APPROVERS in Code.gs (the server only accepts names on its list)
  const APPROVERS = [
    'Krystal Zamora',
    'Patricia Perez',
    'Amanda McKenzie',
    'Nate Weaver',
    'Kelsey Mathis',
    'Tiffani Johnson',
    'Kristyn Broach',
    'Lela Rumback',
    'Ana Rosas'
  ];

  const METHODS = [
    { value: 'Zelle', icon: '⚡' },
    { value: 'Check', icon: '✉️' },
    { value: 'PayPal', icon: '💳' }
  ];

  const MAX_FILES = 5;
  const MAX_FILE_MB = 10;
  const MAX_TOTAL_MB = 30;
  const CONTACT_EMAIL = 'bigdogsdontcryrescue@gmail.com';

  const HERO_IMAGE = 'https://static.wixstatic.com/media/bc59b6_604fb6f09a314f219daf30e354c81e5a~mv2.webp';
  const PAW_ICON_URL = 'https://static.wixstatic.com/media/bc59b6_45db072b49a5427f930919d18683e36d~mv2.png';

  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const isPhone = (v) => v.replace(/\D/g, '').length >= 10;

  (function ensureFont() {
    if (document.querySelector('link[data-bddc-raleway]')) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=Raleway:wght@400;500;600;700&display=swap';
    link.setAttribute('data-bddc-raleway', '');
    document.head.appendChild(link);
  })();

  class BDDCFosterReimbursement extends HTMLElement {
    connectedCallback() {
      if (this.shadowRoot) return;
      this.endpoint = this.getAttribute('data-endpoint') || GAS_WEB_APP_URL;
      this.selected = [];
      this.attachShadow({ mode: 'open' });
      this.render();
      this.bind();
    }

    $(id) { return this.shadowRoot.getElementById(id); }

    render() {
      this.shadowRoot.innerHTML = `
        <style>${STYLES}</style>

        <section class="hero">
          <div>
            <div class="hero-badge">🐾 For Fosters</div>
            <h1>Foster Reimbursement</h1>
            <p>Thank you for caring for our dogs. Let's pay you back.</p>
          </div>
        </section>

        <div class="page-body">
          <section class="info-callout">
            <div class="callout-icon" aria-hidden="true">📋</div>
            <div>
              <strong>Before you submit:</strong>
              <ul>
                <li>Expenses must be approved by a BDDC team member <em>before</em> you buy.</li>
                <li>Have a clear photo or PDF of every receipt ready.</li>
                <li>For Zelle or PayPal, have the phone number or email on that account handy.</li>
              </ul>
            </div>
          </section>

          <section class="form-card">
            <div class="paw-watermark" aria-hidden="true"></div>

            <form id="form" novalidate>
              <h3 class="section-title">Your Information</h3>
              <div class="grid">
                <div class="row">
                  <label for="firstName">First Name<span class="req">*</span></label>
                  <input type="text" id="firstName" autocomplete="given-name" maxlength="80">
                  <span class="err">Please enter your first name.</span>
                </div>
                <div class="row">
                  <label for="lastName">Last Name<span class="req">*</span></label>
                  <input type="text" id="lastName" autocomplete="family-name" maxlength="80">
                  <span class="err">Please enter your last name.</span>
                </div>
                <div class="row">
                  <label for="email">Email<span class="req">*</span></label>
                  <input type="email" id="email" autocomplete="email" maxlength="120">
                  <span class="err">Please enter a valid email.</span>
                </div>
                <div class="row">
                  <label for="phone">Phone<span class="req">*</span></label>
                  <input type="tel" id="phone" autocomplete="tel" maxlength="30" placeholder="(555) 555-5555">
                  <span class="err">Please enter a valid phone number.</span>
                </div>
              </div>

              <h3 class="section-title">Expense</h3>
              <div class="grid">
                <div class="row">
                  <label for="petName">Foster Pet Name<span class="req">*</span></label>
                  <input type="text" id="petName" maxlength="120" placeholder="e.g., Bianca">
                  <span class="err">Please enter your foster pet's name.</span>
                </div>
                <div class="row">
                  <label for="amount">Amount<span class="req">*</span></label>
                  <div class="prefix-wrap">
                    <span class="prefix">$</span>
                    <input type="number" id="amount" min="0.01" step="0.01" inputmode="decimal" placeholder="0.00">
                  </div>
                  <span class="err">Please enter the amount to reimburse.</span>
                </div>
                <div class="row span-2">
                  <label for="approvedBy">Approved By<span class="req">*</span></label>
                  <select id="approvedBy">
                    <option value="">Select who approved this expense…</option>
                    ${APPROVERS.map((a) => `<option value="${esc(a)}">${esc(a)}</option>`).join('')}
                  </select>
                  <span class="err">Please choose who approved this expense.</span>
                </div>
                <div class="row span-2">
                  <label for="notes">Notes <span class="hint">(optional)</span></label>
                  <textarea id="notes" rows="2" maxlength="1000" placeholder="What was purchased, or anything else we should know"></textarea>
                </div>
              </div>

              <h3 class="section-title">Receipt</h3>
              <div class="row" id="filesRow">
                <label for="files">Upload Receipt<span class="req">*</span></label>
                <div class="dropzone" id="dropzone">
                  <input type="file" id="files" accept="image/*,application/pdf" multiple>
                  <div class="dz-icon" aria-hidden="true">🧾</div>
                  <div class="dz-title">Tap to choose or drag receipts here</div>
                  <div class="dz-sub">Photos or PDFs · up to ${MAX_FILES} files · ${MAX_FILE_MB} MB each</div>
                </div>
                <ul class="file-list" id="fileList"></ul>
                <span class="err" id="filesErr">Please upload at least one receipt.</span>
              </div>

              <h3 class="section-title">How Should We Pay You?</h3>
              <div class="row" id="methodRow">
                <label id="methodLabel">Reimbursement Method<span class="req">*</span></label>
                <div class="methods" role="radiogroup" aria-labelledby="methodLabel">
                  ${METHODS.map((m) => `
                    <label class="method">
                      <input type="radio" name="method" value="${m.value}">
                      <span>${m.icon} ${m.value}</span>
                    </label>`).join('')}
                </div>
                <span class="err">Please choose how you'd like to be paid.</span>
              </div>

              <div class="grid" style="margin-top:14px">
                <div class="row span-2" id="accountRow" hidden>
                  <label for="paymentAccount"><span id="accountLabel">Phone or email on your account</span><span class="req">*</span></label>
                  <input type="text" id="paymentAccount" maxlength="120" placeholder="Phone number or email">
                  <p class="hint">Must match the phone number or email registered with your account so the payment reaches you.</p>
                  <span class="err" id="accountErr">Please enter a valid phone number or email.</span>
                </div>
                <div class="row span-2" id="addressRow" hidden>
                  <label for="mailingAddress">Mailing address for your check<span class="req">*</span></label>
                  <textarea id="mailingAddress" rows="3" maxlength="300" autocomplete="street-address" placeholder="Street, City, State ZIP"></textarea>
                  <span class="err">Please enter where we should mail your check.</span>
                </div>
              </div>

              <div class="trap" aria-hidden="true">
                <label for="website">Leave this empty</label>
                <input type="text" id="website" tabindex="-1" autocomplete="off">
              </div>

              <div class="submit-wrap">
                <button type="submit" class="btn" id="submitBtn">💰 Submit Reimbursement</button>
                <div class="status" id="status" aria-live="polite"></div>
              </div>
            </form>

            <div class="success" id="success" aria-live="polite">
              <div class="success-icon">✓</div>
              <h2>Request received!</h2>
              <p>Thank you for fostering with Big Dogs Don't Cry. We'll review your request and follow up soon.</p>
              <p>A confirmation has been sent to <strong id="successEmail"></strong>.</p>
              <div class="ref">Reference # <span id="refNum"></span></div>
              <div><button type="button" class="btn" id="againBtn">Submit another</button></div>
            </div>
          </section>

          <p class="footer-note">
            <strong>Questions about a reimbursement?</strong>
            Email <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>.
          </p>
        </div>
      `;
    }

    bind() {
      const form = this.$('form');
      const fileInput = this.$('files');
      const dropzone = this.$('dropzone');

      form.addEventListener('change', (e) => {
        if (e.target.name === 'method') this.onMethod();
      });
      form.addEventListener('input', (e) => {
        const row = e.target.closest('.row');
        if (row && row.classList.contains('invalid') && String(e.target.value).trim()) row.classList.remove('invalid');
      });

      fileInput.addEventListener('change', () => { this.addFiles(fileInput.files); fileInput.value = ''; });
      ['dragenter', 'dragover'].forEach((ev) =>
        dropzone.addEventListener(ev, (e) => { e.preventDefault(); dropzone.classList.add('drag'); }));
      ['dragleave', 'drop'].forEach((ev) =>
        dropzone.addEventListener(ev, () => dropzone.classList.remove('drag')));
      dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        if (e.dataTransfer && e.dataTransfer.files) this.addFiles(e.dataTransfer.files);
      });

      form.addEventListener('submit', (e) => { e.preventDefault(); this.submit(); });
      this.$('againBtn').addEventListener('click', () => this.reset());
    }

    method() {
      const r = this.shadowRoot.querySelector('input[name="method"]:checked');
      return r ? r.value : '';
    }

    val(id) { return this.$(id).value.trim(); }

    onMethod() {
      const m = this.method();
      this.$('accountRow').hidden = !(m === 'Zelle' || m === 'PayPal');
      this.$('addressRow').hidden = m !== 'Check';
      this.$('accountLabel').textContent = `Phone number or email on your ${m} account`;
      this.$('accountErr').textContent = `Please enter the phone number or email on your ${m} account.`;
      this.$('methodRow').classList.remove('invalid');
    }

    /* ----- Files ----- */

    addFiles(list) {
      const errs = [];
      Array.from(list).forEach((f) => {
        if (!/^image\/|^application\/pdf$/.test(f.type)) { errs.push(`"${f.name}" must be a photo or PDF.`); return; }
        if (f.size > MAX_FILE_MB * 1048576) { errs.push(`"${f.name}" is over ${MAX_FILE_MB} MB.`); return; }
        if (this.selected.length >= MAX_FILES) { errs.push(`You can upload up to ${MAX_FILES} files.`); return; }
        this.selected.push(f);
      });
      this.renderFiles();
      const row = this.$('filesRow');
      if (errs.length) {
        this.$('filesErr').textContent = errs.join(' ');
        row.classList.add('invalid');
      } else {
        this.$('filesErr').textContent = 'Please upload at least one receipt.';
        if (this.selected.length) row.classList.remove('invalid');
      }
    }

    renderFiles() {
      const ul = this.$('fileList');
      ul.innerHTML = '';
      this.selected.forEach((f, i) => {
        const li = document.createElement('li');
        const name = document.createElement('span');
        name.className = 'fname';
        name.textContent = '📎 ' + f.name;
        const size = document.createElement('span');
        size.className = 'fsize';
        size.textContent = fmtSize(f.size);
        name.appendChild(size);
        const rm = document.createElement('button');
        rm.type = 'button';
        rm.setAttribute('aria-label', 'Remove ' + f.name);
        rm.textContent = '×';
        rm.addEventListener('click', () => { this.selected.splice(i, 1); this.renderFiles(); });
        li.append(name, rm);
        ul.appendChild(li);
      });
    }

    /* ----- Validation ----- */

    validate() {
      let first = null;
      const check = (row, ok) => {
        row.classList.toggle('invalid', !ok);
        if (!ok && !first) first = row;
      };
      const rowOf = (id) => this.$(id).closest('.row');

      check(rowOf('firstName'), !!this.val('firstName'));
      check(rowOf('lastName'), !!this.val('lastName'));
      check(rowOf('email'), EMAIL_RE.test(this.val('email')));
      check(rowOf('phone'), isPhone(this.val('phone')));
      check(rowOf('petName'), !!this.val('petName'));
      const amt = parseFloat(this.val('amount'));
      check(rowOf('amount'), isFinite(amt) && amt > 0);
      check(rowOf('approvedBy'), !!this.val('approvedBy'));
      check(this.$('filesRow'), this.selected.length > 0);
      const m = this.method();
      check(this.$('methodRow'), !!m);
      if (m === 'Zelle' || m === 'PayPal') {
        const acct = this.val('paymentAccount');
        check(this.$('accountRow'), EMAIL_RE.test(acct) || isPhone(acct));
      }
      if (m === 'Check') check(this.$('addressRow'), !!this.val('mailingAddress'));

      if (first) {
        first.scrollIntoView({ behavior: 'smooth', block: 'center' });
        const el = first.querySelector('input:not([type=radio]):not([type=file]), select, textarea');
        if (el) el.focus({ preventScroll: true });
      }
      return !first;
    }

    setStatus(cls, html) {
      const s = this.$('status');
      s.className = 'status ' + cls;
      s.innerHTML = html;
    }

    /* ----- Submit ----- */

    async submit() {
      this.setStatus('', '');
      if (!this.validate()) {
        this.setStatus('error', '<strong>⚠️ Please fix the highlighted fields.</strong>');
        return;
      }
      const btn = this.$('submitBtn');
      btn.disabled = true;
      btn.textContent = 'Submitting…';
      this.setStatus('sending', 'Uploading your receipt and submitting your request… This can take a few seconds.');

      try {
        const files = [];
        let total = 0;
        for (const f of this.selected) {
          const prepared = await prepareFile(f);
          total += prepared.bytes;
          files.push({ name: prepared.name, mimeType: prepared.mimeType, base64: prepared.base64 });
        }
        if (total > MAX_TOTAL_MB * 1048576) {
          throw new Error(`Your receipts add up to more than ${MAX_TOTAL_MB} MB. Please send fewer or smaller files.`);
        }

        const m = this.method();
        const data = {
          firstName: this.val('firstName'),
          lastName: this.val('lastName'),
          email: this.val('email'),
          phone: this.val('phone'),
          petName: this.val('petName'),
          amount: this.val('amount'),
          method: m,
          paymentAccount: m === 'Check' ? '' : this.val('paymentAccount'),
          mailingAddress: m === 'Check' ? this.val('mailingAddress') : '',
          approvedBy: this.val('approvedBy'),
          notes: this.val('notes'),
          website: this.$('website').value,
          files
        };

        // text/plain keeps this a "simple" request, so Apps Script needs no CORS preflight.
        // No cookies are sent, so the visitor's Google sign-ins don't matter.
        const res = await fetch(this.endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(data),
          credentials: 'omit',
          redirect: 'follow'
        });
        let result = null;
        try { result = await res.json(); } catch (err) { /* not JSON */ }
        if (!res.ok || !result) throw new Error(`The server didn't answer properly (${res.status}). Please try again.`);
        if (!result.ok) throw new Error(result.error || 'Please try again.');

        this.$('refNum').textContent = result.reference;
        this.$('successEmail').textContent = data.email;
        this.$('form').style.display = 'none';
        this.$('success').classList.add('show');
        this.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } catch (err) {
        console.error('[bddc-foster-reimbursement]', err);
        const msg = err && err.message && !/Failed to fetch|NetworkError|Load failed/i.test(err.message)
          ? err.message
          : 'We couldn\'t reach our server. Check your connection and try again.';
        this.setStatus('error', `<strong>⚠️ We couldn't submit your request.</strong> ${esc(msg)}
          If this keeps happening, email <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>.`);
      } finally {
        btn.disabled = false;
        btn.textContent = '💰 Submit Reimbursement';
      }
    }

    reset() {
      this.$('form').reset();
      this.selected = [];
      this.renderFiles();
      this.$('accountRow').hidden = true;
      this.$('addressRow').hidden = true;
      this.shadowRoot.querySelectorAll('.invalid').forEach((r) => r.classList.remove('invalid'));
      this.setStatus('', '');
      this.$('success').classList.remove('show');
      this.$('form').style.display = '';
      this.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  /* ----- Helpers ----- */

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function fmtSize(b) {
    return b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
  }

  function readAsBase64(blob) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result).split(',')[1] || '');
      r.onerror = () => reject(new Error('Could not read one of your files.'));
      r.readAsDataURL(blob);
    });
  }

  // Phone photos are often 3–8 MB. Shrink large images to a readable size before upload,
  // so submissions are quick on mobile data. PDFs and small images are sent as they are.
  async function prepareFile(file) {
    const MAX_SIDE = 2200;
    if (/^image\/(jpeg|png|webp)$/.test(file.type) && file.size > 600 * 1024) {
      try {
        const img = await loadImage(file);
        const scale = Math.min(1, MAX_SIDE / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const blob = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', 0.85));
        if (blob && blob.size < file.size) {
          return {
            name: file.name.replace(/\.[^.]+$/, '') + '.jpg',
            mimeType: 'image/jpeg',
            base64: await readAsBase64(blob),
            bytes: blob.size
          };
        }
      } catch (err) { /* fall back to the original file */ }
    }
    return { name: file.name, mimeType: file.type, base64: await readAsBase64(file), bytes: file.size };
  }

  function loadImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('bad image')); };
      img.src = url;
    });
  }

  const STYLES = `
    :host {
      --pink: #F5367C;
      --pink-deep: #c2255c;
      --pink-soft: #ffd9ec;
      --pink-bg: #fff7fa;
      --warning: #ffa726;
      --warning-deep: #b65500;
      --warning-bg: #fff4e0;
      --green: #2a9d8f;
      --ink: #2a2a2a;
      --muted: #555;
      --shadow-sm: 0 4px 12px rgba(0,0,0,0.08);
      display: block;
      width: 100%;
      font-family: "Raleway", "Quicksand", "Segoe UI", system-ui, -apple-system, Arial, sans-serif;
      color: var(--ink);
      background: #fff;
    }
    * { box-sizing: border-box; }
    a { color: var(--pink-deep); }
    [hidden] { display: none !important; }

    .hero {
      min-height: 240px;
      background-image:
        linear-gradient(180deg, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0.25) 100%),
        url('${HERO_IMAGE}');
      background-size: cover;
      background-position: center;
      background-color: #fdf8ec;
      display: grid;
      place-items: center;
      padding: 40px 24px;
      text-align: center;
    }
    .hero-badge {
      display: inline-block;
      padding: 8px 20px;
      background: rgba(255,255,255,0.92);
      border: 1px solid var(--pink-soft);
      border-radius: 999px;
      font-weight: 700;
      font-size: 14px;
      letter-spacing: 1px;
      margin-bottom: 16px;
      color: var(--pink-deep);
      box-shadow: 0 4px 14px rgba(245,54,124,0.20);
      text-transform: uppercase;
    }
    .hero h1 {
      margin: 0 0 10px;
      font-size: clamp(32px, 5.5vw, 56px);
      font-weight: 700;
      color: var(--pink);
      text-shadow: 0 2px 14px rgba(255,255,255,0.7);
      line-height: 1.05;
    }
    .hero p {
      margin: 0;
      font-size: clamp(16px, 2vw, 21px);
      font-weight: 600;
      color: #3b3b5c;
      font-style: italic;
      text-shadow: 0 1px 8px rgba(255,255,255,0.7);
    }

    .page-body { max-width: 880px; margin: 0 auto; padding: 30px 20px 48px; }

    .info-callout {
      display: grid;
      grid-template-columns: auto 1fr;
      gap: 18px;
      padding: 20px 24px;
      background: var(--pink-bg);
      border-left: 4px solid var(--pink);
      border-radius: 10px;
      margin-bottom: 26px;
    }
    .callout-icon { font-size: 32px; line-height: 1; }
    .info-callout strong { display: block; margin-bottom: 8px; color: var(--pink-deep); }
    .info-callout ul { margin: 0; padding-left: 18px; }
    .info-callout li { margin: 4px 0; font-size: 14px; line-height: 1.55; }

    .form-card {
      position: relative;
      background: #fff;
      border: 2px solid var(--pink-soft);
      border-radius: 18px;
      padding: clamp(22px, 3vw, 36px);
      box-shadow: var(--shadow-sm);
      overflow: hidden;
    }
    .paw-watermark {
      position: absolute;
      top: -30px; right: -30px;
      width: 180px; height: 180px;
      background: url('${PAW_ICON_URL}') no-repeat center / contain;
      opacity: 0.05;
      transform: rotate(-12deg);
      pointer-events: none;
    }

    .section-title {
      margin: 26px 0 14px;
      color: var(--pink);
      font-size: 13px;
      font-weight: 700;
      letter-spacing: 2px;
      text-transform: uppercase;
      padding-bottom: 8px;
      border-bottom: 2px solid var(--pink-soft);
      position: relative;
    }
    .section-title:first-child { margin-top: 0; }

    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px 18px; position: relative; }
    .row { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
    .row.span-2 { grid-column: span 2; }
    label { font-size: 14px; font-weight: 700; }
    .req { color: var(--pink); margin-left: 2px; }

    input[type="text"], input[type="email"], input[type="tel"], input[type="number"], select, textarea {
      padding: 11px 14px;
      border: 2px solid var(--pink-soft);
      border-radius: 10px;
      font-size: 16px;
      font-family: inherit;
      background: var(--pink-bg);
      color: var(--ink);
      width: 100%;
      transition: border-color .2s ease, background .2s ease, box-shadow .2s ease;
    }
    textarea { resize: vertical; min-height: 70px; }
    input:focus, select:focus, textarea:focus {
      outline: none;
      border-color: var(--pink);
      background: #fff;
      box-shadow: 0 0 0 4px rgba(245,54,124,0.10);
    }
    .invalid input, .invalid select, .invalid textarea, .invalid .dropzone { border-color: var(--warning); }
    .err { display: none; font-size: 12.5px; color: var(--warning-deep); font-weight: 600; }
    .invalid .err { display: block; }
    .hint { margin: 0; font-size: 12.5px; color: var(--muted); font-style: italic; font-weight: 400; }

    .prefix-wrap { display: flex; }
    .prefix {
      padding: 11px 13px;
      background: var(--pink-soft);
      border: 2px solid var(--pink-soft);
      border-right: 0;
      border-radius: 10px 0 0 10px;
      color: var(--pink-deep);
      font-weight: 700;
    }
    .prefix-wrap input { border-radius: 0 10px 10px 0; }

    .methods { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
    .method { position: relative; }
    .method input { position: absolute; opacity: 0; pointer-events: none; }
    .method span {
      display: flex; align-items: center; justify-content: center; gap: 8px;
      padding: 13px 10px;
      border: 2px solid var(--pink-soft);
      border-radius: 12px;
      background: var(--pink-bg);
      font-weight: 700;
      font-size: 15px;
      cursor: pointer;
      transition: all .15s ease;
    }
    .method span:hover { border-color: var(--pink); background: #fff; }
    .method input:checked + span {
      border-color: var(--pink);
      background: var(--pink);
      color: #fff;
      box-shadow: 0 6px 16px rgba(245,54,124,0.25);
    }
    .method input:focus-visible + span { box-shadow: 0 0 0 4px rgba(245,54,124,0.25); }
    .invalid .method span { border-color: var(--warning); }

    .dropzone {
      position: relative;
      border: 2px dashed var(--pink-soft);
      border-radius: 14px;
      background: var(--pink-bg);
      padding: 26px 18px;
      text-align: center;
      cursor: pointer;
      transition: border-color .15s ease, background .15s ease;
    }
    .dropzone:hover, .dropzone.drag { border-color: var(--pink); background: #fff; }
    .dropzone input { position: absolute; inset: 0; opacity: 0; cursor: pointer; width: 100%; }
    .dz-icon { font-size: 34px; }
    .dz-title { font-weight: 700; color: var(--pink-deep); margin: 6px 0 2px; }
    .dz-sub { font-size: 13px; color: var(--muted); }
    .file-list { list-style: none; margin: 4px 0 0; padding: 0; display: grid; gap: 8px; }
    .file-list:empty { display: none; }
    .file-list li {
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
      padding: 9px 12px;
      border: 1px solid var(--pink-soft);
      border-radius: 10px;
      font-size: 14px;
      background: #fff;
    }
    .file-list .fname { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .file-list .fsize { color: var(--muted); font-size: 12.5px; margin-left: 6px; }
    .file-list button {
      border: 0; background: none; color: var(--pink-deep); font-weight: 700;
      cursor: pointer; font-size: 18px; line-height: 1; padding: 2px 6px;
    }

    .trap { position: absolute; left: -10000px; width: 1px; height: 1px; overflow: hidden; }

    .submit-wrap { margin-top: 26px; text-align: center; }
    .btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 8px;
      padding: 15px 36px;
      border-radius: 999px;
      font-weight: 700;
      font-size: 16px;
      font-family: inherit;
      border: 0;
      cursor: pointer;
      color: #fff;
      background: linear-gradient(135deg, var(--pink) 0%, var(--pink-deep) 100%);
      box-shadow: 0 6px 18px rgba(245,54,124,0.30);
      transition: transform .12s ease, box-shadow .2s ease;
    }
    .btn:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 10px 24px rgba(245,54,124,0.40); }
    .btn:disabled { opacity: .65; cursor: not-allowed; }

    .status { margin-top: 14px; font-size: 14px; line-height: 1.5; border-radius: 10px; text-align: left; }
    .status:empty { display: none; }
    .status.sending { padding: 14px 16px; background: var(--pink-bg); color: var(--pink-deep); border-left: 4px solid var(--pink); }
    .status.error { padding: 14px 16px; background: var(--warning-bg); color: var(--warning-deep); border-left: 4px solid var(--warning); }

    .success { display: none; text-align: center; padding: 20px 10px; }
    .success.show { display: block; }
    .success-icon {
      width: 74px; height: 74px; margin: 0 auto 14px;
      border-radius: 50%;
      background: #e7f5ee; color: var(--green);
      display: grid; place-items: center;
      font-size: 38px; font-weight: 700;
    }
    .success h2 { color: var(--pink); margin: 0 0 8px; font-size: 28px; }
    .success p { margin: 6px 0; line-height: 1.6; }
    .ref {
      display: inline-block; margin: 10px 0 18px; padding: 8px 18px;
      background: var(--pink-bg); border: 2px solid var(--pink-soft); border-radius: 999px;
      font-weight: 700; color: var(--pink-deep); letter-spacing: .5px;
    }

    .footer-note { text-align: center; padding: 24px 20px 0; margin: 0; font-size: 14.5px; color: var(--muted); line-height: 1.55; }
    .footer-note a { font-weight: 700; text-decoration: none; }

    @media (max-width: 600px) {
      .grid { grid-template-columns: 1fr; }
      .row.span-2 { grid-column: span 1; }
      .info-callout { grid-template-columns: 1fr; text-align: center; }
      .info-callout ul { text-align: left; }
      .methods { gap: 8px; }
      .method span { font-size: 14px; padding: 12px 6px; }
      .page-body { padding: 22px 14px 36px; }
    }
  `;

  if (!customElements.get('bddc-foster-reimbursement')) {
    customElements.define('bddc-foster-reimbursement', BDDCFosterReimbursement);
  }
})();
