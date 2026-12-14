// A stand-in for real checks and builds: looks for empty texts and reports what it found.
import { texts } from "../site/texts.mjs";

const empty = Object.entries(texts).filter(([, value]) => !String(value).trim());
if (empty.length) {
  console.error(`Empty texts: ${empty.map(([key]) => key).join(", ")}`);
  process.exit(1);
}
console.log(process.argv.includes("--build") ? "Demo site built (nothing was sent anywhere)." : `Texts are fine: ${Object.keys(texts).length} entries.`);
