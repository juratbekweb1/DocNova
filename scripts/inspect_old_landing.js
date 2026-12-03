const cp = require("child_process");
const content = cp
  .execSync("git show 90a6c0d:src/components/marketing/landing-page.tsx", {
    maxBuffer: 10 * 1024 * 1024,
  })
  .toString();
const matches = content.match(/<section[\s\S]*?<\/section>/g);
console.log("Sections count:", matches ? matches.length : 0);
if (matches) {
  matches.forEach((s, idx) => {
    const idMatch = s.match(/id=["']([^"']+)["']/);
    const h2Match = s.match(/<h2[^>]*>([\s\S]*?)<\/h2>/);
    console.log(
      idx,
      idMatch ? idMatch[1] : "no-id",
      "-->",
      h2Match ? h2Match[1].replace(/<[^>]+>/g, "").trim() : "no-h2"
    );
  });
}
