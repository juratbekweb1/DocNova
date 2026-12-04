const cp = require("child_process");
const content = cp
  .execSync("git show 90a6c0d:src/components/marketing/landing-page.tsx", {
    maxBuffer: 10 * 1024 * 1024,
  })
  .toString();

// Let's print out lines 700 to 860 where cards are rendered
const lines = content.split("\n");
console.log(lines.slice(700, 870).join("\n"));
