/**
 * Human Matrix careers form -> this Google Sheet. Pattern from the Apricity site's Code.gs.
 * Paste into Extensions > Apps Script of the sheet, run setup() once, then Deploy > New deployment > Web app
 * (Execute as: Me, Who has access: Anyone). Put the /exec URL in NEXT_PUBLIC_CAREERS_SCRIPT_URL.
 * The site POSTs JSON as text/plain. Resumes arrive as { resume: { name, type, data } } (base64) and go to a private Drive folder.
 */
var NOTIFY_EMAIL = "palkesh@apricitydigital.in"; // TEST address; switch to hr@humanmatrix.co.in before launch. "" turns it off
var RESUME_FOLDER = "HMS Career Resumes";
var MAX_FILE_BYTES = 5 * 1024 * 1024;
var FILE_TYPES = ["pdf", "doc", "docx"];
var HEADERS = ["Timestamp", "Name", "Email", "Phone", "Current city", "Preferred location", "Department", "Role", "Experience", "Qualification", "LinkedIn", "Resume", "Status"];
var SHEET = "Career Applications";

function doPost(e) {
  try {
    var body = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    // Honeypot: people never see the "website" field, bots fill it. Pretend success, store nothing.
    if (body.website) return reply({ ok: true });
    if (body.form === "contact") return saveContact(body);
    if (body.form !== "career") throw new UserError("Unknown form.");

    var name = text(body.name, 100, true, "Name");
    var row = [
      new Date(), name, emailOf(body.email), text(body.phone, 30, true, "Phone"), text(body.city, 60), text(body.location, 60),
      text(body.department, 60), text(body.role, 100), text(body.experience, 40), text(body.qualification, 100),
      text(body.linkedin, 200), body.resume ? saveResume(body.resume, name) : "", "New",
    ];

    // The lock stops two submissions from landing on the same row at the same moment.
    var lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      sheet().appendRow(row.map(safeCell));
    } finally {
      lock.releaseLock();
    }

    if (NOTIFY_EMAIL) {
      try {
        MailApp.sendEmail(NOTIFY_EMAIL, "New career application: " + name, HEADERS.map(function (h, i) { return h + ": " + row[i]; }).join("\n"));
      } catch (mailErr) {
        console.error(mailErr); // the row is saved; a failed alert must not fail the submission
      }
    }
    return reply({ ok: true });
  } catch (err) {
    console.error(err);
    return reply({ ok: false, error: err instanceof UserError ? err.message : "Could not save. Please try again." });
  }
}

var CONTACT_NOTIFY = "palkesh@apricitydigital.in"; // TEST address; switch to info@humanmatrix.co.in before launch. "" turns it off
var CONTACT_SHEET = "Enquiries";
var CONTACT_HEADERS = ["Timestamp", "Name", "Organisation", "Who they are", "City", "Email", "Phone", "From page", "Message", "Status"];

/** Contact page enquiries go to their own tab of the same sheet. */
function saveContact(body) {
  var name = text(body.name, 100, true, "Name");
  var row = [
    new Date(), name, text(body.organisation, 120), text(body.buyer, 60), text(body.city, 60), emailOf(body.email),
    text(body.phone, 30), text(body.from, 100), text(body.message, 1500, true, "Message"), "New",
  ];
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var ss = SpreadsheetApp.getActive();
    var sh = ss.getSheetByName(CONTACT_SHEET);
    if (!sh) {
      sh = ss.insertSheet(CONTACT_SHEET);
      sh.appendRow(CONTACT_HEADERS);
      sh.setFrozenRows(1);
      sh.getRange(1, 1, 1, CONTACT_HEADERS.length).setFontWeight("bold");
    }
    sh.appendRow(row.map(safeCell));
  } finally {
    lock.releaseLock();
  }
  if (CONTACT_NOTIFY) {
    try {
      MailApp.sendEmail(CONTACT_NOTIFY, "New enquiry: " + name, CONTACT_HEADERS.map(function (h, i) { return h + ": " + row[i]; }).join("\n"));
    } catch (mailErr) {
      console.error(mailErr);
    }
  }
  return reply({ ok: true });
}

function doGet() {
  return reply({ ok: true, service: "hms-careers" });
}

function UserError(message) {
  this.message = message;
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function text(value, max, required, label) {
  var s = value == null ? "" : String(value).trim();
  if (required && !s) throw new UserError(label + " is required.");
  if (s.length > max) throw new UserError((label || "A field") + " is too long.");
  return s;
}

function emailOf(value) {
  var s = text(value, 200, true, "Email");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) throw new UserError("Enter a valid email address.");
  return s;
}

/** A leading quote stops the sheet from running cells that start with = + - @ as formulas. */
function safeCell(v) {
  return typeof v === "string" && /^[=+\-@]/.test(v) ? "'" + v : v;
}

function sheet() {
  var ss = SpreadsheetApp.getActive();
  var sh = ss.getSheetByName(SHEET);
  if (!sh) {
    sh = ss.insertSheet(SHEET);
    sh.appendRow(HEADERS);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold");
  }
  return sh;
}

function saveResume(file, who) {
  if (!file.data || !file.name) throw new UserError("Resume is missing.");
  var ext = String(file.name).split(".").pop().toLowerCase();
  if (FILE_TYPES.indexOf(ext) === -1) throw new UserError("Resume must be a PDF or Word file.");
  var bytes = Utilities.base64Decode(file.data);
  if (bytes.length > MAX_FILE_BYTES) throw new UserError("File is too large (max 5 MB).");
  var stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd HHmm");
  var safeName = (stamp + " " + who).replace(/[^\w .-]/g, "").trim() + "." + ext;
  var blob = Utilities.newBlob(bytes, file.type || "application/octet-stream", safeName);
  return resumeFolder().createFile(blob).getUrl(); // inherits the folder's sharing: private to the owner
}

function resumeFolder() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty("RESUME_FOLDER_ID");
  if (id) {
    try {
      return DriveApp.getFolderById(id);
    } catch (e) {
      // folder was deleted: make a new one below
    }
  }
  var folder = DriveApp.createFolder(RESUME_FOLDER);
  props.setProperty("RESUME_FOLDER_ID", folder.getId());
  return folder;
}

/** Run once from the editor to create the tab and grant permissions. */
function setup() {
  sheet();
  resumeFolder();
}
