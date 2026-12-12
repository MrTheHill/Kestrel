const axios = require('axios');
const fs = require("fs");
const path = require("path");
const os = require("os")
const { spawn } = require("child_process")
const { createInterface } = require("readline")
require('dotenv').config();

const url = process.env.URL || 'http://localhost:3000/api';    //URL of kestrel server
const token = process.env.TOKEN;
const cursorFile = process.env.CURSOR_FILE || "/var/lib/kestrel-collector/cursor"
const hostname = os.hostname();

let journalProcess = null;
let seenCursor = null;
let batch = [];
let sending = false;

function convert(entry){
  return {
    id: entry.__CURSOR,
    timeStamp: (Number(entry.__REALTIME_TIMESTAMP) / 1000),
    host: hostname,
    unit: entry._SYSTEMD_UNIT || null,
    identifier: entry.SYSLOG_IDENTIFIER || null,
    priority: Number(entry.PRIORITY),
    message: entry.MESSAGE
  }
}

async function getJournal() {
  const cursor = getCursor();
  const args = ["-o", "json", "--all", "-f", "--no-pager"];

  if (cursor) {
    args.push("--after-cursor", cursor);
  } else {
    args.push("-n", "0");
  }

  journalProcess = spawn("journalctl", args, { stdio: ["ignore", "pipe", "inherit"]});
  const readLines = createInterface({ input: journalProcess.stdout})

  for await (const line of readLines){
    let entry = JSON.parse(line);
    seenCursor = entry.cursor;
    batch.push(convert(entry))
    console.log(convert(entry))
  }
}

function getCursor() {
  try { return fs.readFileSync(cursorFile, "utf8").trim() || null; }
  catch { return null; }
}

function saveCursor(cursor) {
  fs.writeFileSync(cursorFile + ".tmp", cursor);
  fs.renameSync(cursorFile + ".tmp", cursorFile);
}

async function sendBatch() {
  if (sending == true || batch.length == 0) return;
  sending = true;

  try {
    while (batch.length > 0) {
      const toSend = batch.splice(0, 500);
      try {
        await axios.post(url, toSend, {
          headers: { Authorization: "Bearer " + token },
          timeout: 30000
        });
      } catch (err) {
        console.error(err.message);
        batch.unshift(...toSend);
        return;
      }

      saveCursor(toSend[toSend.length - 1].id);
    }
  } finally {
    sending = false;
  }
}

fs.mkdirSync(path.dirname(cursorFile), { recursive: true });
getJournal();
setInterval(sendBatch, 10000);