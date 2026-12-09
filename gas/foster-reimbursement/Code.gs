/**
 * Big Dogs Don't Cry Animal Rescue — Foster Reimbursement Form
 * Google Apps Script web app (Code.gs)
 *
 * What it does
 *   - The form fosters see lives on the website: bddc-foster-reimbursement.js on
 *     bigdogsdontcry.com/foster-reimbursement. It sends each submission here, to doPost().
 *     Visitors never load a Google page, so being signed in to several Google accounts
 *     (common on phones) can't stop the form from opening.
 *   - doGet() still serves a standalone copy of the form (Form.html) as a backup link.
 *   - submitReimbursement() handles each submission. It:
 *       1. Validates every field again on the server
 *       2. Saves the receipt files to a Google Drive folder
 *       3. Adds a row to a "Foster Reimbursements" Google Sheet
 *       4. Emails the rescue a notification and the foster a confirmation
 *
 * Setup (one time)
 *   1. Go to https://script.google.com, signed in as the rescue's Google account, and create a new project.
 *   2. Paste this file into Code.gs. Add an HTML file named exactly "Form" and paste Form.html into it
 *      (only needed for the backup link).
 *   3. Check the CONFIG block below (notification email, approver list). If you change the
 *      approver list, change APPROVERS in bddc-foster-reimbursement.js to match.
 *   4. Run the setup() function once from the editor and approve the permissions it asks for.
 *      It creates the Drive folder and the Sheet and prints their links in the execution log.
 *      (To use an existing Sheet or folder, put its ID in CONFIG instead before running setup.)
 *   5. Deploy → New deployment → type "Web app".
 *        Execute as:     Me
 *        Who has access: Anyone
 *      Copy the web app URL (ends in /exec).
 *   6. Paste that URL into GAS_WEB_APP_URL in bddc-foster-reimbursement.js.
 *
 * After changing this code, use Deploy → Manage deployments → Edit → Version: "New version"
 * so the same /exec URL picks up the change.
 */

const CONFIG = {
  // Where new-submission notifications go (comma-separate several addresses)
  NOTIFY_EMAIL: 'Bigdogsdontcryrescue@gmail.com',

  // Leave blank to let setup() create them; or paste an existing ID
  SPREADSHEET_ID: '',
  DRIVE_FOLDER_ID: '',

  SHEET_NAME: 'Foster Reimbursements',
  DRIVE_FOLDER_NAME: 'BDDC Foster Reimbursement Receipts',

  // Who can approve a foster expense (edit as the team changes)
  APPROVERS: [
    'Krystal Zamora',
    'Patricia Perez',
    'Amanda McKenzie',
    'Nate Weaver',
    'Kelsey Mathis',
    'Tiffani Johnson',
    'Kristyn Broach',
    'Lela Rumback',
    'Ana Rosas'
  ],

  PAYMENT_METHODS: ['Zelle', 'Check', 'PayPal'],

  MAX_FILES: 5,
  MAX_FILE_BYTES: 10 * 1024 * 1024, // 10 MB per file
  MAX_TOTAL_BYTES: 30 * 1024 * 1024, // 30 MB per submission
  ALLOWED_MIME: /^(image\/|application\/pdf$)/
};

const HEADERS = [
  'Submitted At', 'Reference #', 'Status',
  'First Name', 'Last Name', 'Email', 'Phone',
  'Foster Pet Name', 'Amount',
  'Reimbursement Method', 'Payment Account (Phone/Email)', 'Mailing Address (Check)',
  'Approved By', 'Notes',
  'Receipt Links'
];

/* ---------------------------------------------------------------- Web app */

function doGet() {
  const tpl = HtmlService.createTemplateFromFile('Form');
  tpl.approvers = CONFIG.APPROVERS;
  tpl.methods = CONFIG.PAYMENT_METHODS;
  tpl.maxFiles = CONFIG.MAX_FILES;
  tpl.maxFileMb = Math.round(CONFIG.MAX_FILE_BYTES / (1024 * 1024));
  return tpl.evaluate()
    .setTitle("Foster Reimbursement | Big Dogs Don't Cry")
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * Receives submissions from the form on the website (bddc-foster-reimbursement.js).
 * The body is JSON sent as text/plain, so the browser makes a simple request with no preflight.
 * Always answers with JSON: { ok: true, reference } or { ok: false, error }.
 */
function doPost(e) {
  let result;
  try {
    const body = e && e.postData && e.postData.contents;
    if (!body) throw new Error('No form data was received.');
    let data;
    try {
      data = JSON.parse(body);
    } catch (err) {
      throw new Error('The form data could not be read.');
    }
    // Spam trap: a hidden field real visitors never fill in
    if (data && data.website) {
      result = { ok: true, reference: 'FR-0' };
    } else {
      result = submitReimbursement(data);
    }
  } catch (err) {
    console.error(err);
    result = { ok: false, error: (err && err.message) || 'Something went wrong. Please try again.' };
  }
  return ContentService.createTextOutput(JSON.stringify(result))
    .setMimeType(ContentService.MimeType.JSON);
}

/* ---------------------------------------------------------------- Setup */

/** Run once from the editor. Creates (or finds) the Sheet and Drive folder. */
function setup() {
  const ss = getSpreadsheet_();
  const folder = getFolder_();
  Logger.log('Sheet:  ' + ss.getUrl());
  Logger.log('Folder: ' + folder.getUrl());
}

function getSpreadsheet_() {
  const props = PropertiesService.getScriptProperties();
  const id = CONFIG.SPREADSHEET_ID || props.getProperty('SPREADSHEET_ID');
  let ss;
  if (id) {
    ss = SpreadsheetApp.openById(id);
  } else {
    ss = SpreadsheetApp.create(CONFIG.SHEET_NAME);
    props.setProperty('SPREADSHEET_ID', ss.getId());
  }
  let sheet = ss.getSheetByName(CONFIG.SHEET_NAME);
  if (!sheet) {
    sheet = ss.getSheets().length === 1 && ss.getSheets()[0].getLastRow() === 0
      ? ss.getSheets()[0].setName(CONFIG.SHEET_NAME)
      : ss.insertSheet(CONFIG.SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.getRange(1, 1, 1, HEADERS.length)
      .setFontWeight('bold').setBackground('#F5367C').setFontColor('#ffffff');
    sheet.setFrozenRows(1);
  }
  return ss;
}

function getFolder_() {
  const props = PropertiesService.getScriptProperties();
  const id = CONFIG.DRIVE_FOLDER_ID || props.getProperty('DRIVE_FOLDER_ID');
  if (id) return DriveApp.getFolderById(id);
  const folder = DriveApp.createFolder(CONFIG.DRIVE_FOLDER_NAME);
  props.setProperty('DRIVE_FOLDER_ID', folder.getId());
  return folder;
}

/* ---------------------------------------------------------------- Submit */

/**
 * Called by doPost() for the website form, and from Form.html via google.script.run.
 * @param {Object} data  { firstName, lastName, email, phone, petName, amount, method,
 *                         paymentAccount, mailingAddress, approvedBy, notes,
 *                         files: [{ name, mimeType, base64 }] }
 * @return {{ ok: true, reference: string }}
 */
function submitReimbursement(data) {
  const clean = validate_(data || {});

  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const submittedAt = new Date();
    const reference = 'FR-' + Utilities.formatDate(submittedAt, Session.getScriptTimeZone(), 'yyMMdd-HHmmss')
      + '-' + Math.floor(Math.random() * 900 + 100);

    // 1. Save receipts
    const folder = getFolder_();
    const safeName = (clean.lastName + '_' + clean.firstName).replace(/[^\w\-]+/g, '_');
    const fileLinks = clean.files.map(function (f, i) {
      const ext = (f.name.match(/\.[A-Za-z0-9]{1,5}$/) || [''])[0];
      const fileName = reference + '_' + safeName + '_receipt' + (i + 1) + ext;
      const blob = Utilities.newBlob(Utilities.base64Decode(f.base64), f.mimeType, fileName);
      return folder.createFile(blob).getUrl();
    });

    // 2. Log to sheet
    const sheet = getSpreadsheet_().getSheetByName(CONFIG.SHEET_NAME);
    sheet.appendRow([
      submittedAt, reference, 'Pending',
      clean.firstName, clean.lastName, clean.email, clean.phone,
      clean.petName, clean.amount,
      clean.method, clean.paymentAccount, clean.mailingAddress,
      clean.approvedBy, clean.notes,
      fileLinks.join('\n')
    ]);
    sheet.getRange(sheet.getLastRow(), 9).setNumberFormat('$#,##0.00');

    // 3. Emails
    sendNotification_(clean, reference, fileLinks);
    sendConfirmation_(clean, reference);

    return { ok: true, reference: reference };
  } finally {
    lock.releaseLock();
  }
}

function validate_(d) {
  const str = function (v, max) { return String(v == null ? '' : v).trim().slice(0, max || 200); };
  const c = {
    firstName: str(d.firstName, 80),
    lastName: str(d.lastName, 80),
    email: str(d.email, 120).toLowerCase(),
    phone: str(d.phone, 30),
    petName: str(d.petName, 120),
    amount: Number(d.amount),
    method: str(d.method, 20),
    paymentAccount: str(d.paymentAccount, 120),
    mailingAddress: str(d.mailingAddress, 300),
    approvedBy: str(d.approvedBy, 80),
    notes: str(d.notes, 1000),
    files: Array.isArray(d.files) ? d.files : []
  };

  const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const isPhone = function (v) { return v.replace(/\D/g, '').length >= 10; };

  if (!c.firstName || !c.lastName) throw new Error('Please enter your first and last name.');
  if (!emailRe.test(c.email)) throw new Error('Please enter a valid email address.');
  if (!isPhone(c.phone)) throw new Error('Please enter a valid phone number.');
  if (!c.petName) throw new Error('Please enter your foster pet\'s name.');
  if (!isFinite(c.amount) || c.amount <= 0 || c.amount > 100000) throw new Error('Please enter a valid amount.');
  c.amount = Math.round(c.amount * 100) / 100;
  if (CONFIG.PAYMENT_METHODS.indexOf(c.method) === -1) throw new Error('Please choose a reimbursement method.');

  if (c.method === 'Zelle' || c.method === 'PayPal') {
    if (!(emailRe.test(c.paymentAccount) || isPhone(c.paymentAccount))) {
      throw new Error('Please enter the phone number or email on your ' + c.method + ' account.');
    }
    c.mailingAddress = '';
  } else {
    if (!c.mailingAddress) throw new Error('Please enter the mailing address for your check.');
    c.paymentAccount = '';
  }

  if (CONFIG.APPROVERS.indexOf(c.approvedBy) === -1) throw new Error('Please choose who approved this expense.');

  if (c.files.length === 0) throw new Error('Please upload at least one receipt.');
  if (c.files.length > CONFIG.MAX_FILES) throw new Error('Please upload no more than ' + CONFIG.MAX_FILES + ' files.');
  let total = 0;
  c.files = c.files.map(function (f) {
    const name = str(f && f.name, 120) || 'receipt';
    const mimeType = str(f && f.mimeType, 100);
    const base64 = String((f && f.base64) || '');
    if (!CONFIG.ALLOWED_MIME.test(mimeType)) throw new Error('"' + name + '" must be an image or a PDF.');
    if (base64.length * 0.75 > CONFIG.MAX_FILE_BYTES) {
      throw new Error('"' + name + '" is larger than ' + Math.round(CONFIG.MAX_FILE_BYTES / 1048576) + ' MB.');
    }
    total += base64.length * 0.75;
    if (total > CONFIG.MAX_TOTAL_BYTES) {
      throw new Error('Your receipts add up to more than ' + Math.round(CONFIG.MAX_TOTAL_BYTES / 1048576) + ' MB. Please send fewer or smaller files.');
    }
    return { name: name, mimeType: mimeType, base64: base64 };
  });

  return c;
}

/* ---------------------------------------------------------------- Email */

function money_(n) {
  return '$' + n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function esc_(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function emailShell_(title, inner) {
  return '<div style="font-family:Arial,Helvetica,sans-serif;max-width:600px;margin:0 auto;color:#2a2a2a">'
    + '<div style="background:#F5367C;color:#fff;padding:18px 24px;border-radius:12px 12px 0 0">'
    + '<div style="font-size:12px;letter-spacing:2px;text-transform:uppercase;opacity:.9">Big Dogs Don\'t Cry</div>'
    + '<div style="font-size:22px;font-weight:bold;margin-top:4px">' + esc_(title) + '</div></div>'
    + '<div style="border:2px solid #ffd9ec;border-top:0;padding:20px 24px;border-radius:0 0 12px 12px">'
    + inner + '</div></div>';
}

function detailRows_(c, reference) {
  const rows = [
    ['Reference #', reference],
    ['Name', c.firstName + ' ' + c.lastName],
    ['Email', c.email],
    ['Phone', c.phone],
    ['Foster Pet', c.petName],
    ['Amount', money_(c.amount)],
    ['Method', c.method],
    c.method === 'Check' ? ['Mail Check To', c.mailingAddress] : [c.method + ' Account', c.paymentAccount],
    ['Approved By', c.approvedBy]
  ];
  if (c.notes) rows.push(['Notes', c.notes]);
  return '<table style="width:100%;border-collapse:collapse;font-size:14px">'
    + rows.map(function (r) {
      return '<tr><td style="padding:6px 10px 6px 0;color:#c2255c;font-weight:bold;vertical-align:top;white-space:nowrap">'
        + esc_(r[0]) + '</td><td style="padding:6px 0">' + esc_(r[1]).replace(/\n/g, '<br>') + '</td></tr>';
    }).join('') + '</table>';
}

function sendNotification_(c, reference, fileLinks) {
  const links = fileLinks.map(function (u, i) {
    return '<li><a href="' + esc_(u) + '">Receipt ' + (i + 1) + '</a></li>';
  }).join('');
  const sheetUrl = getSpreadsheet_().getUrl();
  const html = emailShell_('New Foster Reimbursement',
    '<p style="margin-top:0">A foster submitted a reimbursement request.</p>'
    + detailRows_(c, reference)
    + '<p style="margin-bottom:4px"><strong>Receipts</strong></p><ul style="margin-top:0">' + links + '</ul>'
    + '<p><a href="' + esc_(sheetUrl) + '">Open the reimbursement sheet</a></p>');
  MailApp.sendEmail({
    to: CONFIG.NOTIFY_EMAIL,
    // Google only sends from this account's own address, so the foster's name is shown
    // as the sender and Reply goes straight to the foster's email.
    replyTo: c.email,
    subject: 'Foster Reimbursement ' + money_(c.amount) + ' — ' + c.firstName + ' ' + c.lastName + ' (' + c.petName + ')',
    htmlBody: html,
    name: (c.firstName + ' ' + c.lastName).replace(/["<>,;]/g, '') + ' via Foster Form'
  });
}

function sendConfirmation_(c, reference) {
  const html = emailShell_('We got your reimbursement request',
    '<p style="margin-top:0">Hi ' + esc_(c.firstName) + ',</p>'
    + '<p>Thank you for fostering ' + esc_(c.petName) + '! We received your reimbursement request. '
    + 'Here is what you sent us:</p>'
    + detailRows_(c, reference)
    + '<p>Questions? Reply to this email or write to '
    + '<a href="mailto:bigdogsdontcryrescue@gmail.com">bigdogsdontcryrescue@gmail.com</a> '
    + 'and include your reference number.</p>'
    + '<p style="margin-bottom:0">🐾 Big Dogs Don\'t Cry Animal Rescue</p>');
  MailApp.sendEmail({
    to: c.email,
    replyTo: CONFIG.NOTIFY_EMAIL.split(',')[0].trim(),
    subject: 'Your BDDC foster reimbursement request (' + reference + ')',
    htmlBody: html,
    name: "Big Dogs Don't Cry Rescue"
  });
}
