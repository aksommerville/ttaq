/* song.js
 * 2026-12-30
 * Read our input songs and report their duration.
 * If we ever want conversion to MIDI, this is the place to do it.
 * Copied this script from ctm. Looks like ctm and ttaq use almost the same format.
 * Differences from ctm:
 *  - Semicolon for line comments.
 *  - Tempo may change between note blocks.
 *  - No "BEGIN" and "END" commands, and the header fields I guess can appear anywhere.
 *  - Sync line doesn't have a leading character, so whitespace must be preserved.
 */
 
const fs = require("fs");

const srcdir = "src/data/song";

const total = {
  filec: 0,
  dur: 0, // seconds
};

/* Read a note block. Multiple lines of text, with a sync line.
 * Apply all findings to (song).
 * For now, we're only interested in duration, so we actually don't look at (chart) at all.
 * Just count the beats.
 */
function readNoteBlock(song, sync, chart, path) {
  for (const ch of sync) {
    if (ch === '>') {
      song.dur += song.beatlen;
    }
  }
}

/* Decode our giant mess and return something:
 * {
 *   dur: seconds
 * }
 */
function readSong(src, path) {
  const song = {
    dur: 0,
    beatlen: 0, // s/beat. Volatile! Unclear whether there should be a default; all our songs do declare it up front.
  };
  
  /* Read all text together.
   * Header mixed up with notes, because tempo can change between blocks.
   */
  let srcp=0, lineno=1;
  let sync = "";
  const chart = []; // {lineno,line}
  for (; srcp<src.length; lineno++) {
    let nlp = src.indexOf(0x0a, srcp);
    if (nlp < 0) nlp = src.length;
    let line = src.toString("utf8", srcp, nlp);
    srcp = nlp + 1;
    line = line.split(";")[0]; // Do not trim whitespace.
    const words = line.split(/\s+/g).filter(v => v);
    if (!words.length) {
      if (sync || chart.length) {
        readNoteBlock(song, sync, chart, path);
        sync = "";
        chart.splice(0, chart.length);
      }
      continue;
    }
    switch (words[0]) {
      case "tempo": {
          const bpm = +words[1];
          if (isNaN(bpm) || (bpm < 1) || (bpm > 9999)) throw new Error(`${path}:${lineno}: Improbable tempo ${JSON.stringify(words[1])}.`);
          song.beatlen = 60 / bpm;
        } break;
      case ">": { // Start of sync line.
          if (sync || chart.length) throw new Error(`${path}:${lineno}: Expected blank line to terminate note block.`);
          sync = line;
        } break;
      default: {
          // Digit or colon starts a note line.
          if (words[0].match(/^[\d:]/)) {
            if (!sync) throw new Error(`${path}:${lineno}: Expected sync line before notes.`);
            chart.push(line);
          } else {
            // Something else, eg "instrument". Ignore.
            //console.log(`${path}:${lineno}:IGNORE: ${line}`);
          }
        }
    }
  }
  if (sync) {
    readNoteBlock(song, sync, chart, path);
  }
  
  return song;
}

for (const base of fs.readdirSync(srcdir)) {
  const path = srcdir + "/" + base;
  const src = fs.readFileSync(path);
  const song = readSong(src, path);
  console.log(`${path}: ${song.dur} s`);
  total.filec += 1;
  total.dur += song.dur;
};

let sec = Math.floor(total.dur);
let min = Math.floor(sec / 60);
sec %= 60;
console.log(`${srcdir}: ${total.filec} songs, ${min}:${sec} total duration.`);
