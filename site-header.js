/**
 * <bddc-header> — Wix Studio Custom Element
 * Big Dogs Don't Cry Animal Rescue site header
 *
 * Usage in Wix Studio:
 *   1. Open the site Header section (so it shows on every page)
 *   2. Hide / remove the existing native header content
 *   3. Add a Custom Element to the header
 *   4. Server URL: https://justthescript.github.io/BDDC-Pages/site-header.js
 *   5. Tag Name: bddc-header
 *   6. Stretch width to 100%, set height to Auto
 */

(function ensurePoppins() {
  if (document.querySelector('link[data-bddc-fonts]')) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = 'https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700&display=swap';
  link.setAttribute('data-bddc-fonts', '');
  document.head.appendChild(link);
})();

// Silent auction promo bar — remove this block (and its call sites below) once the campaign ends
const PROMO_AUCTION_URL = 'https://www.zeffy.com/en-US/ticketing/big-dogs-dont-cry-incs-silent-auction--2026';
const PROMO_DISMISS_KEY = 'bddc-promo-silent-auction-dismissed';
// Reuses the same signature rescue photo used site-wide as the default page hero
const PROMO_DOG_IMAGE = 'https://source.roboflow.com/Y9smMJiA6ChaOzouCuCKrquv1Zg1/2vZdFHO0AQEK1RrLIN1u/original.jpg';
// Auction closes at 4:00 PM Central on Sunday 10/4 (CDT, -05:00 in October)
const PROMO_SALES_END = new Date('2026-10-04T16:00:00-05:00').getTime();

function promoTimeLeft() {
  const diff = PROMO_SALES_END - Date.now();
  if (diff <= 0) return null;
  return {
    days: Math.floor(diff / 86400000),
    hours: Math.floor((diff % 86400000) / 3600000),
    mins: Math.floor((diff % 3600000) / 60000),
    secs: Math.floor((diff % 60000) / 1000)
  };
}

function promoPad2(n) {
  return String(n).padStart(2, '0');
}

class BddcHeader extends HTMLElement {
  connectedCallback() {
    let dismissed = false;
    try { dismissed = sessionStorage.getItem(PROMO_DISMISS_KEY) === '1'; } catch (e) { /* storage unavailable */ }
    this._promoDismissed = dismissed;

    const shadow = this.attachShadow({ mode: 'open' });
    shadow.innerHTML = this.template();
    this.initInteractions(shadow);
    this.startPromoTimer(shadow);
  }

  disconnectedCallback() {
    if (this._scrollHandler) window.removeEventListener('scroll', this._scrollHandler);
    if (this._resizeHandler) window.removeEventListener('resize', this._resizeHandler);
    if (this._promoTimerInterval) clearInterval(this._promoTimerInterval);
    document.body.style.overflow = '';
  }

  // Ticks the auction-close countdown once a second without re-rendering the whole header
  startPromoTimer(shadow) {
    const block = shadow.querySelector('.promo-countdown-block');
    if (!block) return;

    const tick = () => {
      const t = promoTimeLeft();
      if (!t) {
        block.innerHTML = '<span class="promo-countdown-ended">🔨 Bidding Has Closed</span>';
        clearInterval(this._promoTimerInterval);
        return;
      }
      const days = block.querySelector('[data-unit="days"]');
      const hours = block.querySelector('[data-unit="hours"]');
      const mins = block.querySelector('[data-unit="mins"]');
      const secs = block.querySelector('[data-unit="secs"]');
      if (days) days.textContent = promoPad2(t.days);
      if (hours) hours.textContent = promoPad2(t.hours);
      if (mins) mins.textContent = promoPad2(t.mins);
      if (secs) secs.textContent = promoPad2(t.secs);
    };

    tick();
    this._promoTimerInterval = setInterval(tick, 1000);
  }

  template() {
    return `
      <style>
        :host {
          display: block;
          width: 100%;
          --primary: #ff4f7b;
          --primary-dark: #e63d68;
          --primary-light: #ff6b92;
          --hover: #4f8cff;
          --text: #2d2d2d;
          --text-muted: #888;
          --bg: #ffffff;
          --bg-soft: #fff4f7;
          --border: #f1d3dc;
          --shadow-sm: 0 1px 3px rgba(0, 0, 0, 0.04), 0 1px 2px rgba(0, 0, 0, 0.06);
          --shadow-md: 0 4px 12px rgba(0, 0, 0, 0.08), 0 2px 4px rgba(0, 0, 0, 0.04);
          --shadow-lg: 0 10px 30px rgba(0, 0, 0, 0.12), 0 4px 10px rgba(0, 0, 0, 0.06);
          --shadow-pink: 0 4px 14px rgba(255, 79, 123, 0.35);
          --shadow-pink-hover: 0 6px 20px rgba(255, 79, 123, 0.45);
          --transition: 220ms cubic-bezier(0.4, 0, 0.2, 1);
          --radius: 12px;
          --radius-pill: 999px;
          font-family: 'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
        }

        *, *::before, *::after {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }

        button { font-family: inherit; }
        a { -webkit-tap-highlight-color: transparent; }

        /* Top accent bar */
        .accent-bar {
          height: 3px;
          background: linear-gradient(90deg, var(--primary) 0%, var(--primary-light) 50%, var(--hover) 100%);
        }

        /* Silent auction promo bar */
        .promo-bar {
          position: relative;
          overflow: hidden;
          background: linear-gradient(115deg, var(--primary-dark) 0%, var(--primary) 42%, #ff7a3d 100%);
          color: #fff;
        }

        /* Diagonal paw-print texture, purely decorative */
        .promo-bar::before {
          content: '🐾 🐾 🐾 🐾 🐾 🐾 🐾 🐾 🐾 🐾 🐾 🐾 🐾 🐾 🐾 🐾';
          position: absolute;
          inset: -10px -20px;
          font-size: 30px;
          line-height: 64px;
          letter-spacing: 30px;
          white-space: nowrap;
          opacity: 0.08;
          transform: rotate(-6deg);
          pointer-events: none;
        }

        /* Slow light sweep for extra shimmer */
        .promo-bar::after {
          content: '';
          position: absolute;
          top: 0;
          bottom: 0;
          left: -40%;
          width: 30%;
          background: linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.16) 50%, transparent 100%);
          animation: promoShimmer 5s ease-in-out infinite;
          pointer-events: none;
        }

        @keyframes promoShimmer {
          0%   { left: -40%; }
          60%  { left: 130%; }
          100% { left: 130%; }
        }

        .promo-inner {
          max-width: 1400px;
          margin: 0 auto;
          padding: 18px 56px 18px 24px;
          display: flex;
          flex-direction: column;
          gap: 14px;
          position: relative;
        }

        .promo-row-top {
          display: flex;
          align-items: center;
          gap: 18px;
          flex-wrap: wrap;
        }

        .promo-photo-frame {
          position: relative;
          flex-shrink: 0;
          width: 88px;
          height: 88px;
          border-radius: 18px;
          overflow: hidden;
          border: 3px solid rgba(255, 255, 255, 0.85);
          box-shadow: 0 8px 20px rgba(0, 0, 0, 0.28);
          background: rgba(255, 255, 255, 0.18);
        }

        .promo-photo-frame img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          object-position: center 40%;
          display: block;
        }

        .promo-photo-paw {
          position: absolute;
          bottom: -6px;
          right: -6px;
          width: 30px;
          height: 30px;
          border-radius: 50%;
          background: #fff;
          color: var(--primary-dark);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 15px;
          box-shadow: 0 3px 8px rgba(0, 0, 0, 0.25);
          animation: promoBounce 2.4s ease-in-out infinite;
        }

        @keyframes promoBounce {
          0%, 100% { transform: translateY(0) rotate(0deg); }
          25%      { transform: translateY(-3px) rotate(-8deg); }
          50%      { transform: translateY(0) rotate(0deg); }
          75%      { transform: translateY(-2px) rotate(6deg); }
        }

        .promo-headline {
          display: flex;
          flex-direction: column;
          gap: 4px;
          min-width: 0;
        }

        .promo-eyebrow {
          font-size: clamp(18px, 2.1vw, 23px);
          font-weight: 800;
          line-height: 1.25;
          letter-spacing: 0.1px;
          text-shadow: 0 2px 10px rgba(0, 0, 0, 0.18);
        }

        .promo-date {
          font-size: 13.5px;
          font-weight: 600;
          opacity: 0.95;
        }

        .promo-countdown-block {
          margin-left: auto;
          flex-shrink: 0;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          background: #fff;
          color: var(--primary-dark);
          border-radius: 16px;
          padding: 9px 20px;
          box-shadow: 0 6px 16px rgba(0, 0, 0, 0.2);
        }

        .promo-countdown-caption {
          font-size: 10.5px;
          font-weight: 800;
          letter-spacing: 0.6px;
          text-transform: uppercase;
          margin-bottom: 5px;
          white-space: nowrap;
        }

        .promo-timer {
          display: flex;
          align-items: flex-start;
          gap: 5px;
        }

        .promo-timer-seg {
          display: flex;
          flex-direction: column;
          align-items: center;
          min-width: 32px;
        }

        .promo-timer-num {
          font-size: 26px;
          font-weight: 800;
          line-height: 1;
          letter-spacing: -0.5px;
          font-variant-numeric: tabular-nums;
        }

        .promo-timer-label {
          font-size: 9px;
          font-weight: 700;
          letter-spacing: 0.5px;
          text-transform: uppercase;
          margin-top: 3px;
          opacity: 0.65;
          white-space: nowrap;
        }

        .promo-timer-colon {
          font-size: 22px;
          font-weight: 800;
          line-height: 1;
          opacity: 0.35;
          padding-top: 1px;
        }

        .promo-countdown-ended {
          font-size: 14px;
          font-weight: 800;
          white-space: nowrap;
        }

        .promo-row-bottom {
          display: flex;
          align-items: center;
          gap: 10px 14px;
          flex-wrap: wrap;
        }

        .promo-badges {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
        }

        .promo-feature-badge {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          background: rgba(255, 255, 255, 0.18);
          border: 1px solid rgba(255, 255, 255, 0.4);
          padding: 6px 13px;
          border-radius: var(--radius-pill);
          font-size: 12.5px;
          font-weight: 700;
          white-space: nowrap;
        }

        .promo-price {
          flex-shrink: 0;
          background: #fff;
          color: var(--primary-dark);
          font-weight: 800;
          font-size: 12.5px;
          padding: 7px 16px;
          border-radius: var(--radius-pill);
          white-space: nowrap;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.16);
        }

        .promo-actions {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-shrink: 0;
          margin-left: auto;
        }

        .promo-cta {
          flex-shrink: 0;
          font-size: 13px;
          font-weight: 700;
          color: var(--primary-dark);
          background: #fff;
          padding: 9px 20px;
          border-radius: var(--radius-pill);
          text-decoration: none;
          white-space: nowrap;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          transition: transform var(--transition), box-shadow var(--transition);
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.18), 0 0 0 0 rgba(255, 255, 255, 0.6);
          animation: promoPulse 2.6s ease-in-out infinite;
        }

        @keyframes promoPulse {
          0%, 100% { box-shadow: 0 2px 8px rgba(0, 0, 0, 0.18), 0 0 0 0 rgba(255, 255, 255, 0.5); }
          50%      { box-shadow: 0 2px 8px rgba(0, 0, 0, 0.18), 0 0 0 7px rgba(255, 255, 255, 0); }
        }

        .promo-cta:hover {
          transform: translateY(-1px) scale(1.03);
          box-shadow: 0 4px 14px rgba(0, 0, 0, 0.26);
          animation-play-state: paused;
        }

        .promo-cta-secondary {
          flex-shrink: 0;
          font-size: 12.5px;
          font-weight: 700;
          color: #fff;
          background: transparent;
          border: 1.5px solid rgba(255, 255, 255, 0.7);
          padding: 8px 18px;
          border-radius: var(--radius-pill);
          text-decoration: none;
          white-space: nowrap;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          transition: background var(--transition), transform var(--transition), border-color var(--transition);
        }

        .promo-cta-secondary:hover {
          background: rgba(255, 255, 255, 0.16);
          border-color: #fff;
          transform: translateY(-1px);
        }

        .promo-close {
          position: absolute;
          top: 14px;
          right: 14px;
          background: rgba(255, 255, 255, 0.14);
          border: 0;
          color: #fff;
          opacity: 0.85;
          cursor: pointer;
          width: 26px;
          height: 26px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: background var(--transition), opacity var(--transition);
          flex-shrink: 0;
        }

        .promo-close:hover {
          background: rgba(255, 255, 255, 0.28);
          opacity: 1;
        }

        .promo-close svg { width: 12px; height: 12px; }

        @media (prefers-reduced-motion: reduce) {
          .promo-photo-paw, .promo-cta, .promo-bar::after { animation: none; }
        }

        @media (max-width: 860px) {
          .promo-countdown-block { margin-left: 0; }
          .promo-actions { margin-left: 0; width: 100%; }
        }

        @media (max-width: 640px) {
          .promo-inner { padding: 16px 44px 16px 16px; gap: 12px; }
          .promo-row-top { gap: 12px; }
          .promo-photo-frame { width: 64px; height: 64px; border-radius: 14px; }
          .promo-eyebrow { font-size: 16px; }
          .promo-date { font-size: 12px; }
          .promo-countdown-block { padding: 7px 14px; width: 100%; }
          .promo-countdown-caption { font-size: 9.5px; }
          .promo-timer-num { font-size: 21px; }
          .promo-timer-label { font-size: 8px; }
          .promo-timer-colon { font-size: 18px; }
          .promo-timer-seg { min-width: 26px; }
          .promo-feature-badge { font-size: 11.5px; padding: 5px 11px; }
          .promo-price { font-size: 11.5px; padding: 6px 13px; }
          .promo-actions { flex-direction: column; }
          .promo-cta, .promo-cta-secondary { width: 100%; justify-content: center; font-size: 13px; padding: 10px 16px; }
        }

        /* Header */
        .header {
          background: var(--bg);
          box-shadow: var(--shadow-sm);
          transition: box-shadow var(--transition), backdrop-filter var(--transition);
          position: relative;
          z-index: 100;
        }

        .header.scrolled {
          box-shadow: var(--shadow-md);
          background: rgba(255, 255, 255, 0.92);
          backdrop-filter: saturate(180%) blur(10px);
          -webkit-backdrop-filter: saturate(180%) blur(10px);
        }

        .nav {
          max-width: 1400px;
          margin: 0 auto;
          padding: 12px 24px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 24px;
          transition: padding var(--transition);
        }

        .header.scrolled .nav {
          padding: 8px 24px;
        }

        /* Logo */
        .logo {
          flex-shrink: 0;
          display: flex;
          align-items: center;
          height: 76px;
          transition: height var(--transition);
        }

        .header.scrolled .logo {
          height: 64px;
        }

        .logo a {
          display: block;
          height: 100%;
          transition: transform var(--transition);
        }

        .logo a:hover {
          transform: scale(1.04);
        }

        .logo img {
          height: 100%;
          width: auto;
          max-width: 300px;
          object-fit: contain;
          display: block;
        }

        /* Desktop Nav */
        .nav-menu {
          display: flex;
          list-style: none;
          gap: 4px;
          align-items: center;
          flex: 1;
          justify-content: center;
        }

        .nav-link, .dropdown-trigger {
          font-size: 14.5px;
          font-weight: 500;
          color: var(--text);
          background: transparent;
          border: 0;
          padding: 10px 16px;
          cursor: pointer;
          text-decoration: none;
          border-radius: var(--radius);
          transition: color var(--transition), background var(--transition), transform var(--transition);
          white-space: nowrap;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          position: relative;
        }

        .nav-link::after {
          content: '';
          position: absolute;
          bottom: 4px;
          left: 50%;
          width: 0;
          height: 2px;
          background: var(--primary);
          border-radius: 2px;
          transition: width var(--transition), left var(--transition);
        }

        .nav-link:hover::after,
        .nav-link:focus-visible::after {
          width: calc(100% - 32px);
          left: 16px;
        }

        .nav-link:hover, .dropdown-trigger:hover,
        .nav-link:focus-visible, .dropdown-trigger:focus-visible {
          color: var(--primary);
          background: var(--bg-soft);
          outline: none;
        }

        .chevron {
          width: 12px;
          height: 12px;
          transition: transform var(--transition);
        }

        .dropdown:hover .chevron,
        .dropdown:focus-within .chevron {
          transform: rotate(180deg);
          color: var(--primary);
        }

        /* Dropdowns */
        .dropdown {
          position: relative;
        }

        .dropdown-menu {
          position: absolute;
          top: calc(100% + 4px);
          left: 50%;
          transform: translateX(-50%) translateY(-8px);
          background: var(--bg);
          border: 1px solid var(--border);
          border-radius: 16px;
          box-shadow: var(--shadow-lg);
          min-width: 220px;
          padding: 12px;
          opacity: 0;
          visibility: hidden;
          pointer-events: none;
          transition: opacity var(--transition), visibility var(--transition), transform var(--transition);
          z-index: 200;
        }

        .dropdown:hover .dropdown-menu,
        .dropdown:focus-within .dropdown-menu {
          opacity: 1;
          visibility: visible;
          pointer-events: auto;
          transform: translateX(-50%) translateY(0);
        }

        /* Mega dropdown for Applications (two columns) */
        .dropdown-menu.mega {
          min-width: 440px;
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 8px;
        }

        .dropdown-section-label {
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: var(--text-muted);
          padding: 6px 12px 8px;
          border-bottom: 1px solid var(--border);
          margin-bottom: 4px;
        }

        .dropdown-link {
          display: flex;
          align-items: center;
          gap: 10px;
          white-space: nowrap;
          padding: 10px 12px;
          color: var(--text);
          text-decoration: none;
          font-size: 14px;
          font-weight: 500;
          border-radius: 8px;
          transition: background var(--transition), color var(--transition), transform var(--transition);
        }

        .dropdown-link::before {
          content: '';
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: var(--border);
          transition: background var(--transition), transform var(--transition);
          flex-shrink: 0;
        }

        .dropdown-link:hover {
          background: var(--bg-soft);
          color: var(--primary);
          transform: translateX(2px);
        }

        .dropdown-link:hover::before {
          background: var(--primary);
          transform: scale(1.4);
        }

        /* CTA Buttons */
        .cta-group {
          display: flex;
          gap: 10px;
          align-items: center;
          flex-shrink: 0;
        }

        .btn {
          font-size: 14px;
          font-weight: 600;
          font-family: inherit;
          padding: 10px 20px;
          border-radius: var(--radius-pill);
          cursor: pointer;
          text-decoration: none;
          transition: all var(--transition);
          white-space: nowrap;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          border: 0;
          line-height: 1;
        }

        .btn-outline {
          color: var(--primary);
          background: transparent;
          border: 2px solid var(--primary);
          padding: 8px 18px;
        }

        .btn-outline:hover {
          background: var(--primary);
          color: white;
          transform: translateY(-2px);
          box-shadow: var(--shadow-pink);
        }

        .btn-primary {
          color: white;
          background: linear-gradient(135deg, var(--primary) 0%, var(--primary-light) 100%);
          box-shadow: var(--shadow-pink);
        }

        .btn-primary:hover {
          background: linear-gradient(135deg, var(--primary-light) 0%, var(--primary) 100%);
          transform: translateY(-2px);
          box-shadow: var(--shadow-pink-hover);
        }

        .btn-primary .heart {
          width: 14px;
          height: 14px;
          transition: transform var(--transition);
        }

        .btn-primary:hover .heart {
          animation: heartbeat 0.8s ease infinite;
        }

        @keyframes heartbeat {
          0%, 100% { transform: scale(1); }
          25% { transform: scale(1.2); }
          50% { transform: scale(1); }
          75% { transform: scale(1.15); }
        }

        /* Mobile bits */
        .mobile-actions {
          display: none;
          align-items: center;
          gap: 10px;
        }

        .hamburger {
          width: 44px;
          height: 44px;
          background: transparent;
          border: 0;
          cursor: pointer;
          padding: 0;
          position: relative;
          flex-shrink: 0;
          border-radius: 10px;
          transition: background var(--transition);
        }

        .hamburger:hover {
          background: var(--bg-soft);
        }

        .hamburger span {
          position: absolute;
          left: 50%;
          top: 50%;
          width: 24px;
          height: 2.5px;
          background: var(--primary);
          border-radius: 3px;
          transform: translate(-50%, -50%);
          transition: all var(--transition);
        }

        .hamburger span:nth-child(1) { transform: translate(-50%, calc(-50% - 7px)); }
        .hamburger span:nth-child(3) { transform: translate(-50%, calc(-50% + 7px)); }

        .hamburger.active span:nth-child(1) {
          transform: translate(-50%, -50%) rotate(45deg);
        }
        .hamburger.active span:nth-child(2) {
          opacity: 0;
          transform: translate(-50%, -50%) scaleX(0);
        }
        .hamburger.active span:nth-child(3) {
          transform: translate(-50%, -50%) rotate(-45deg);
        }

        /* Mobile Overlay */
        .mobile-overlay {
          position: fixed;
          inset: 0;
          background: rgba(20, 10, 20, 0.5);
          backdrop-filter: blur(4px);
          -webkit-backdrop-filter: blur(4px);
          opacity: 0;
          visibility: hidden;
          transition: opacity var(--transition), visibility var(--transition);
          z-index: 9998;
        }

        .mobile-overlay.active {
          opacity: 1;
          visibility: visible;
        }

        .mobile-panel {
          position: fixed;
          top: 0;
          right: 0;
          width: 88%;
          max-width: 360px;
          height: 100vh;
          height: 100dvh;
          background: var(--bg);
          box-shadow: -10px 0 40px rgba(0, 0, 0, 0.15);
          transform: translateX(100%);
          transition: transform 320ms cubic-bezier(0.4, 0, 0.2, 1);
          overflow-y: auto;
          z-index: 9999;
          display: flex;
          flex-direction: column;
        }

        .mobile-overlay.active .mobile-panel {
          transform: translateX(0);
        }

        .mobile-header {
          padding: 18px 20px;
          background: linear-gradient(135deg, var(--primary) 0%, var(--primary-light) 100%);
          color: white;
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-shrink: 0;
        }

        .mobile-title {
          display: flex;
          align-items: center;
          gap: 10px;
          font-weight: 600;
          font-size: 16px;
        }

        .mobile-title .paw {
          width: 22px;
          height: 22px;
        }

        .mobile-close {
          background: rgba(255, 255, 255, 0.2);
          border: 0;
          color: white;
          width: 36px;
          height: 36px;
          border-radius: 50%;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: background var(--transition), transform var(--transition);
        }

        .mobile-close:hover {
          background: rgba(255, 255, 255, 0.3);
          transform: rotate(90deg);
        }

        .mobile-close svg { width: 16px; height: 16px; }

        .mobile-list {
          list-style: none;
          padding: 12px 0;
          flex: 1;
        }

        .mobile-section-label {
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: var(--text-muted);
          padding: 16px 24px 6px;
        }

        .mobile-link, .mobile-toggle {
          display: flex;
          align-items: center;
          justify-content: space-between;
          width: 100%;
          padding: 14px 24px;
          color: var(--text);
          text-decoration: none;
          font-size: 15.5px;
          font-weight: 500;
          background: transparent;
          border: 0;
          cursor: pointer;
          text-align: left;
          font-family: inherit;
          transition: background var(--transition), color var(--transition), padding var(--transition);
        }

        .mobile-link:hover, .mobile-toggle:hover,
        .mobile-link:active, .mobile-toggle:active {
          background: var(--bg-soft);
          color: var(--primary);
          padding-left: 28px;
        }

        .mobile-toggle .chevron {
          width: 14px;
          height: 14px;
          color: var(--text-muted);
          transition: transform var(--transition);
        }

        .mobile-item.open .mobile-toggle .chevron {
          transform: rotate(180deg);
          color: var(--primary);
        }

        .mobile-item.open .mobile-toggle {
          color: var(--primary);
          background: var(--bg-soft);
        }

        .mobile-submenu {
          max-height: 0;
          overflow: hidden;
          transition: max-height 320ms cubic-bezier(0.4, 0, 0.2, 1);
          background: #fafafa;
        }

        .mobile-item.open .mobile-submenu {
          max-height: 600px;
        }

        .mobile-sub-label {
          font-size: 10px;
          font-weight: 600;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: var(--text-muted);
          padding: 12px 24px 4px 32px;
        }

        .mobile-sublink {
          display: block;
          padding: 11px 24px 11px 32px;
          color: var(--text);
          text-decoration: none;
          font-size: 14.5px;
          font-weight: 400;
          transition: background var(--transition), color var(--transition), padding-left var(--transition);
        }

        .mobile-sublink:hover, .mobile-sublink:active {
          background: var(--bg-soft);
          color: var(--primary);
          padding-left: 40px;
        }

        .mobile-footer {
          padding: 16px 20px 24px;
          border-top: 1px solid var(--border);
          display: flex;
          gap: 10px;
          flex-shrink: 0;
        }

        .mobile-footer .btn {
          flex: 1;
          justify-content: center;
        }

        /* Mobile breakpoints */
        @media (max-width: 1200px) {
          .nav-menu { gap: 0; }
          .nav-link, .dropdown-trigger { padding: 9px 10px; font-size: 13.5px; }
          .btn { padding: 9px 16px; font-size: 13px; }
          .btn-outline { padding: 7px 14px; }
        }

        @media (max-width: 920px) {
          .nav-menu, .cta-group { display: none; }
          .mobile-actions { display: flex; }
        }

        /* Short/full label switching for the Apply button on tiny screens */
        .apply-mobile .label-short { display: none; }
        .apply-mobile .label-full { display: inline; }

        @media (max-width: 480px) {
          .nav { padding: 10px 14px; gap: 10px; }
          .logo { height: 64px; }
          .header.scrolled .logo { height: 56px; }
          .logo img { max-width: 210px; }
          .mobile-actions { gap: 10px; }
          .mobile-actions .apply-mobile {
            padding: 7px 12px;
            font-size: 12.5px;
            border-width: 1.5px;
          }
          .mobile-actions .donate-mobile {
            padding: 8px 14px;
            font-size: 12.5px;
          }
        }

        /* Mid-small phones — shrink everything a touch more, keep "Apply Now" */
        @media (max-width: 400px) {
          .nav { padding: 9px 10px; gap: 8px; }
          .logo { height: 58px; }
          .header.scrolled .logo { height: 50px; }
          .logo img { max-width: 170px; }
          .mobile-actions { gap: 8px; }
          .mobile-actions .apply-mobile {
            padding: 6px 10px;
            font-size: 11.5px;
          }
          .mobile-actions .donate-mobile {
            padding: 7px 12px;
            font-size: 11.5px;
          }
          .mobile-actions .donate-mobile .heart {
            width: 12px;
            height: 12px;
          }
          .hamburger { width: 38px; height: 38px; }
        }

        /* Tiniest phones (≤375px including iPhone SE / 344px Android) — swap to "Apply" */
        @media (max-width: 380px) {
          .nav { padding: 8px 10px; gap: 8px; }
          .logo img { max-width: 130px; }
          .apply-mobile .label-full { display: none; }
          .apply-mobile .label-short { display: inline; }
          .mobile-actions { gap: 7px; }
          .mobile-actions .apply-mobile {
            padding: 6px 11px;
            font-size: 11px;
          }
          .mobile-actions .donate-mobile {
            padding: 6px 11px;
            font-size: 11px;
            gap: 4px;
          }
          .hamburger { width: 36px; height: 36px; }
          .hamburger span { width: 20px; }
        }
      </style>

      ${'' /* Promo banner hidden — delete this comment wrapper (and the closing marker below) to show it again
      this._promoDismissed ? '' : `
      <div class="promo-bar" role="region" aria-label="Silent Auction announcement">
        <div class="promo-inner">
          <div class="promo-row-top">
            <div class="promo-photo-frame">
              <img src="${PROMO_DOG_IMAGE}" alt="Big Dogs Don't Cry rescue dog" loading="lazy" onerror="this.remove();" />
              <span class="promo-photo-paw" aria-hidden="true">🐾</span>
            </div>
            <div class="promo-headline">
              <div class="promo-eyebrow">🔨 Silent Auction Is Live!</div>
              <div class="promo-date">⏰ Bidding closes Sunday, Oct 4 at 4 PM</div>
            </div>
            <div class="promo-countdown-block" role="timer" aria-label="Silent auction countdown">
              <div class="promo-countdown-caption">🔨 Auction Ends Oct 4, 4 PM</div>
              <div class="promo-timer">
                <div class="promo-timer-seg"><span class="promo-timer-num" data-unit="days">00</span><span class="promo-timer-label">Days</span></div>
                <span class="promo-timer-colon">:</span>
                <div class="promo-timer-seg"><span class="promo-timer-num" data-unit="hours">00</span><span class="promo-timer-label">Hrs</span></div>
                <span class="promo-timer-colon">:</span>
                <div class="promo-timer-seg"><span class="promo-timer-num" data-unit="mins">00</span><span class="promo-timer-label">Min</span></div>
                <span class="promo-timer-colon">:</span>
                <div class="promo-timer-seg"><span class="promo-timer-num" data-unit="secs">00</span><span class="promo-timer-label">Sec</span></div>
              </div>
            </div>
          </div>
          <div class="promo-row-bottom">
            <div class="promo-badges">
              <span class="promo-feature-badge">📱 Bid Online</span>
              <span class="promo-feature-badge">🎁 Unique Items</span>
              <span class="promo-feature-badge">🐾 Supports Rescue</span>
            </div>
            <div class="promo-actions">
              <a class="promo-cta" href="${PROMO_AUCTION_URL}" target="_blank" rel="noopener noreferrer">🔨 View Auction &amp; Bid</a>
            </div>
          </div>
          <button class="promo-close" type="button" aria-label="Dismiss announcement">${this.closeSvg()}</button>
        </div>
      </div>
      `
      end of hidden promo banner */}

      <header class="header" role="banner">
        <div class="accent-bar"></div>
        <nav class="nav" aria-label="Main navigation">
          <div class="logo">
            <a href="https://www.bigdogsdontcry.com/" target="_top" aria-label="Big Dogs Don't Cry — Home">
              <img src="https://static.wixstatic.com/media/4cb683_a8d649d3589846568a30460f1d077d32~mv2.png" alt="Big Dogs Don't Cry" />
            </a>
          </div>

          <ul class="nav-menu" role="menubar">
            <li role="none">
              <a class="nav-link" href="https://www.bigdogsdontcry.com/" target="_top" role="menuitem">Home</a>
            </li>

            <li class="dropdown" role="none">
              <button class="dropdown-trigger" type="button" aria-haspopup="true" aria-expanded="false" role="menuitem">
                Applications
                ${this.chevronSvg()}
              </button>
              <div class="dropdown-menu" role="menu">
                <a class="dropdown-link" href="https://airtable.com/embed/appWyR26n0mjaXNwu/shrodhuFKkzL5mCjX?backgroundColor=gray" target="_blank" rel="noopener noreferrer">Adoption Application</a>
                <a class="dropdown-link" href="https://board.bigdogsdontcry.com/other-application/" target="_blank" rel="noopener noreferrer">Small &amp; Other Animal Application</a>
                <a class="dropdown-link" href="https://airtable.com/embed/apprlVtBQNP5OwGsI/shrVmvAUUQ6xCKMrf?backgroundColor=gray" target="_blank" rel="noopener noreferrer">Foster Application</a>
                <a class="dropdown-link" href="https://airtable.com/embed/appqKxAMX4xyWWB4j/shrklnKjkfaVYmbV0?backgroundColor=gray" target="_blank" rel="noopener noreferrer">Volunteer Application</a>
              </div>
            </li>

            <li role="none">
              <a class="nav-link" href="https://www.bigdogsdontcry.com/adoptable" target="_top" role="menuitem">View Pets</a>
            </li>

            <li role="none">
              <a class="nav-link" href="https://www.bigdogsdontcry.com/events" target="_top" role="menuitem">Events</a>
            </li>

            <li class="dropdown" role="none">
              <button class="dropdown-trigger" type="button" aria-haspopup="true" aria-expanded="false" role="menuitem">
                Shop
                ${this.chevronSvg()}
              </button>
              <div class="dropdown-menu" role="menu">
                <a class="dropdown-link" href="https://www.zeffy.com/en-US/ticketing/big-dogs-dont-cry-merch-shop" target="_blank" rel="noopener noreferrer">Merch Shop</a>
                <a class="dropdown-link" href="https://www.amazon.com/hz/wishlist/ls/5RKP49Q0QQHF?ref_=wl_share" target="_blank" rel="noopener noreferrer">Amazon Wishlist</a>
              </div>
            </li>

            <li class="dropdown" role="none">
              <button class="dropdown-trigger" type="button" aria-haspopup="true" aria-expanded="false" role="menuitem">
                FAQs
                ${this.chevronSvg()}
              </button>
              <div class="dropdown-menu" role="menu">
                <a class="dropdown-link" href="https://www.bigdogsdontcry.com/adoption-requirements" target="_top">Adoption Requirements</a>
                <a class="dropdown-link" href="https://www.bigdogsdontcry.com/foster-requirements" target="_top">Foster Requirements</a>
              </div>
            </li>

            <li class="dropdown" role="none">
              <button class="dropdown-trigger" type="button" aria-haspopup="true" aria-expanded="false" role="menuitem">
                About Us
                ${this.chevronSvg()}
              </button>
              <div class="dropdown-menu" role="menu">
                <a class="dropdown-link" href="https://www.bigdogsdontcry.com/who-we-are" target="_top">Who We Are</a>
                <a class="dropdown-link" href="https://www.bigdogsdontcry.com/volunteers" target="_top">Volunteers</a>
                <a class="dropdown-link" href="https://www.bigdogsdontcry.com/contact-us-now" target="_top">Contact Us</a>
              </div>
            </li>

            <li class="dropdown" role="none">
              <button class="dropdown-trigger" type="button" aria-haspopup="true" aria-expanded="false" role="menuitem">
                Partners
                ${this.chevronSvg()}
              </button>
              <div class="dropdown-menu" role="menu">
                <a class="dropdown-link" href="https://www.bigdogsdontcry.com/dna-my-dog" target="_top">DNA My Dog</a>
                <a class="dropdown-link" href="https://www.bigdogsdontcry.com/down-south-doggies" target="_top">Down South Doggies</a>
                <a class="dropdown-link" href="https://www.bigdogsdontcry.com/pet-friendly-plate" target="_top">Pet Friendly Plate</a>
              </div>
            </li>
          </ul>

          <div class="cta-group">
            <a class="btn btn-outline" href="https://airtable.com/embed/appWyR26n0mjaXNwu/shrodhuFKkzL5mCjX?backgroundColor=gray" target="_blank" rel="noopener noreferrer">Apply Now</a>
            <a class="btn btn-primary" href="https://www.bigdogsdontcry.com/donations" target="_top">
              ${this.heartSvg()} Donate
            </a>
          </div>

          <div class="mobile-actions">
            <a class="btn btn-outline apply-mobile" href="https://airtable.com/embed/appWyR26n0mjaXNwu/shrodhuFKkzL5mCjX?backgroundColor=gray" target="_blank" rel="noopener noreferrer"><span class="label-full">Apply Now</span><span class="label-short">Apply</span></a>
            <a class="btn btn-primary donate-mobile" href="https://www.bigdogsdontcry.com/donations" target="_top">
              ${this.heartSvg()} Donate
            </a>
            <button class="hamburger" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="mobile-overlay">
              <span></span><span></span><span></span>
            </button>
          </div>
        </nav>
      </header>

      <div class="mobile-overlay" id="mobile-overlay" aria-hidden="true">
        <aside class="mobile-panel" role="dialog" aria-label="Mobile navigation">
          <div class="mobile-header">
            <div class="mobile-title">
              ${this.pawSvg()}
              <span>Menu</span>
            </div>
            <button class="mobile-close" type="button" aria-label="Close menu">
              ${this.closeSvg()}
            </button>
          </div>

          <ul class="mobile-list">
            <li class="mobile-item">
              <a class="mobile-link" href="https://www.bigdogsdontcry.com/" target="_top">Home</a>
            </li>

            <li class="mobile-item">
              <button class="mobile-toggle" type="button" aria-expanded="false">
                Applications
                ${this.chevronSvg()}
              </button>
              <div class="mobile-submenu">
                <a class="mobile-sublink" href="https://airtable.com/embed/appWyR26n0mjaXNwu/shrodhuFKkzL5mCjX?backgroundColor=gray" target="_blank" rel="noopener noreferrer">Adoption Application</a>
                <a class="mobile-sublink" href="https://board.bigdogsdontcry.com/other-application/" target="_blank" rel="noopener noreferrer">Small &amp; Other Animal Application</a>
                <a class="mobile-sublink" href="https://airtable.com/embed/apprlVtBQNP5OwGsI/shrVmvAUUQ6xCKMrf?backgroundColor=gray" target="_blank" rel="noopener noreferrer">Foster Application</a>
                <a class="mobile-sublink" href="https://airtable.com/embed/appqKxAMX4xyWWB4j/shrklnKjkfaVYmbV0?backgroundColor=gray" target="_blank" rel="noopener noreferrer">Volunteer Application</a>
              </div>
            </li>

            <li class="mobile-item">
              <a class="mobile-link" href="https://www.bigdogsdontcry.com/adoptable" target="_top">View Pets</a>
            </li>

            <li class="mobile-item">
              <a class="mobile-link" href="https://www.bigdogsdontcry.com/events" target="_top">Events</a>
            </li>

            <li class="mobile-item">
              <button class="mobile-toggle" type="button" aria-expanded="false">
                Shop
                ${this.chevronSvg()}
              </button>
              <div class="mobile-submenu">
                <a class="mobile-sublink" href="https://www.zeffy.com/en-US/ticketing/big-dogs-dont-cry-merch-shop" target="_blank" rel="noopener noreferrer">Merch Shop</a>
                <a class="mobile-sublink" href="https://www.amazon.com/hz/wishlist/ls/5RKP49Q0QQHF?ref_=wl_share" target="_blank" rel="noopener noreferrer">Amazon Wishlist</a>
              </div>
            </li>

            <li class="mobile-item">
              <button class="mobile-toggle" type="button" aria-expanded="false">
                FAQs
                ${this.chevronSvg()}
              </button>
              <div class="mobile-submenu">
                <a class="mobile-sublink" href="https://www.bigdogsdontcry.com/adoption-requirements" target="_top">Adoption Requirements</a>
                <a class="mobile-sublink" href="https://www.bigdogsdontcry.com/foster-requirements" target="_top">Foster Requirements</a>
                <a class="mobile-sublink" href="https://www.bigdogsdontcry.com/Volunteer" target="_top">Ways to Volunteer</a>
                <a class="mobile-sublink" href="https://www.bigdogsdontcry.com/adoption-information" target="_top">What's Included: Adoption</a>

              </div>
            </li>

            <li class="mobile-item">
              <button class="mobile-toggle" type="button" aria-expanded="false">
                About Us
                ${this.chevronSvg()}
              </button>
              <div class="mobile-submenu">
                <a class="mobile-sublink" href="https://www.bigdogsdontcry.com/who-we-are" target="_top">Who We Are</a>
                <a class="mobile-sublink" href="https://www.bigdogsdontcry.com/volunteer" target="_top">Top Volunteers</a>
                <a class="mobile-sublink" href="https://www.bigdogsdontcry.com/contact-us-now" target="_top">Contact Us</a>
              </div>
            </li>

            <li class="mobile-item">
              <button class="mobile-toggle" type="button" aria-expanded="false">
                Partners
                ${this.chevronSvg()}
              </button>
              <div class="mobile-submenu">
                <a class="mobile-sublink" href="https://www.bigdogsdontcry.com/dna-my-dog" target="_top">DNA My Dog</a>
                <a class="mobile-sublink" href="https://www.bigdogsdontcry.com/down-south-doggies" target="_top">Down South Doggies</a>
                <a class="mobile-sublink" href="https://www.bigdogsdontcry.com/pet-friendly-plate" target="_top">Pet Friendly Plate</a>
              </div>
            </li>
          </ul>

          <div class="mobile-footer">
            <a class="btn btn-outline" href="https://airtable.com/embed/appWyR26n0mjaXNwu/shrodhuFKkzL5mCjX?backgroundColor=gray" target="_blank" rel="noopener noreferrer">Apply Now</a>
            <a class="btn btn-primary" href="https://www.bigdogsdontcry.com/donations" target="_top">
              ${this.heartSvg()} Donate
            </a>
          </div>
        </aside>
      </div>
    `;
  }

  chevronSvg() {
    return `<svg class="chevron" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M3 4.5L6 7.5L9 4.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  }

  heartSvg() {
    return `<svg class="heart" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M12 21s-7-4.5-9.5-9C0.8 8.5 2.5 4 6.5 4c2 0 3.5 1 5.5 3 2-2 3.5-3 5.5-3 4 0 5.7 4.5 4 8-2.5 4.5-9.5 9-9.5 9z"/></svg>`;
  }

  pawSvg() {
    return `<svg class="paw" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><circle cx="5" cy="9" r="2"/><circle cx="9.5" cy="5.5" r="2"/><circle cx="14.5" cy="5.5" r="2"/><circle cx="19" cy="9" r="2"/><path d="M12 11c-3.5 0-6 3-6 5.5 0 1.5 1 3 2.5 3 1.2 0 2-0.5 3.5-0.5s2.3 0.5 3.5 0.5c1.5 0 2.5-1.5 2.5-3 0-2.5-2.5-5.5-6-5.5z"/></svg>`;
  }

  closeSvg() {
    return `<svg viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M3 3L13 13M13 3L3 13" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
  }

  initInteractions(shadow) {
    const header = shadow.querySelector('.header');
    const hamburger = shadow.querySelector('.hamburger');
    const overlay = shadow.querySelector('.mobile-overlay');
    const closeBtn = shadow.querySelector('.mobile-close');

    // Silent auction promo bar dismissal
    const promoBar = shadow.querySelector('.promo-bar');
    const promoClose = shadow.querySelector('.promo-close');
    if (promoClose && promoBar) {
      promoClose.addEventListener('click', () => {
        promoBar.remove();
        try { sessionStorage.setItem(PROMO_DISMISS_KEY, '1'); } catch (e) { /* storage unavailable */ }
      });
    }

    const openMobile = () => {
      hamburger.classList.add('active');
      overlay.classList.add('active');
      hamburger.setAttribute('aria-expanded', 'true');
      hamburger.setAttribute('aria-label', 'Close menu');
      overlay.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
    };

    const closeMobile = () => {
      hamburger.classList.remove('active');
      overlay.classList.remove('active');
      hamburger.setAttribute('aria-expanded', 'false');
      hamburger.setAttribute('aria-label', 'Open menu');
      overlay.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      // Collapse all open submenus
      shadow.querySelectorAll('.mobile-item.open').forEach(item => {
        item.classList.remove('open');
        const t = item.querySelector('.mobile-toggle');
        if (t) t.setAttribute('aria-expanded', 'false');
      });
    };

    hamburger.addEventListener('click', () => {
      hamburger.classList.contains('active') ? closeMobile() : openMobile();
    });

    closeBtn.addEventListener('click', closeMobile);

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeMobile();
    });

    // Mobile submenu toggles
    shadow.querySelectorAll('.mobile-toggle').forEach(toggle => {
      toggle.addEventListener('click', () => {
        const item = toggle.closest('.mobile-item');
        const isOpen = item.classList.toggle('open');
        toggle.setAttribute('aria-expanded', String(isOpen));
      });
    });

    // Close on link click
    shadow.querySelectorAll('.mobile-link, .mobile-sublink').forEach(link => {
      link.addEventListener('click', closeMobile);
    });

    // Escape key closes mobile menu
    this._keyHandler = (e) => {
      if (e.key === 'Escape' && hamburger.classList.contains('active')) closeMobile();
    };
    document.addEventListener('keydown', this._keyHandler);

    // Scroll-aware compaction
    this._scrollHandler = () => {
      if (window.scrollY > 24) header.classList.add('scrolled');
      else header.classList.remove('scrolled');
    };
    window.addEventListener('scroll', this._scrollHandler, { passive: true });
    this._scrollHandler();

    // Auto-close mobile menu on resize to desktop
    this._resizeHandler = () => {
      if (window.innerWidth > 920 && hamburger.classList.contains('active')) {
        closeMobile();
      }
    };
    window.addEventListener('resize', this._resizeHandler);

    // Keyboard support: Enter/Space on dropdown trigger focuses first link
    shadow.querySelectorAll('.dropdown-trigger').forEach(trigger => {
      trigger.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          const firstLink = trigger.parentElement.querySelector('.dropdown-link');
          if (firstLink) firstLink.focus();
        }
      });
    });
  }
}

if (!customElements.get('bddc-header')) {
  customElements.define('bddc-header', BddcHeader);
}
