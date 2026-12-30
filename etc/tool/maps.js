/* maps.js
 * Read our map resources and report some totals.
 */
 
const fs = require("fs");

const srcdir = "src/data/map";

const total = {
  filec: 0,
  area: 0,
};

for (const base of fs.readdirSync(srcdir)) {
  const path = srcdir + "/" + base;
  const src = fs.readFileSync(path);
  
  /* Binary maps are dead simple: 4-byte signature, 1-byte width, 1-byte height, then other stuff. (see adv_map.h).
   * We just validate the signature, and read those dimensions.
   */
  if (
    (src.length < 6) ||
    (src[0] !== 0x00) || (src[1] !== 0x4d) || (src[2] !== 0x50) || (src[3] !== 0xff)
  ) throw new Error(`${path}: Signature mismatch`);
  const w = src[4];
  const h = src[5];
  if ((w !== 40) || (h !== 22)) {
    console.log(`${path}:WARNING: Expected 40x22, found ${w}x${h}. Using it anyway.`);
  }
  total.filec++;
  total.area += w * h;
}

console.log(`${srcdir}: ${total.area} m**2 in ${total.filec} files (file = screenful)`);
