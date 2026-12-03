const fs = require("fs");
const content = fs.readFileSync("src/components/providers/language-provider.tsx", "utf8");
const keys = [
  "featAiWritingTitle",
  "featAiWritingDesc",
  "featAtsTitle",
  "featAtsDesc",
  "featExportTitle",
  "featExportDesc",
  "featPreviewTitle",
  "featPreviewDesc",
  "featTemplatesTitle",
  "featTemplatesDesc",
  "featVersionsTitle",
  "featVersionsDesc",
  "featAiBadge",
  "featAtsBadge",
  "featExportBadge",
  "featPreviewBadge",
  "featTemplatesBadge",
  "featVersionsBadge",
];
keys.forEach((k) => {
  const idx = content.indexOf(k + ":");
  if (idx !== -1) {
    const end = content.indexOf("\n", idx);
    console.log(content.substring(idx, end).trim());
  }
});
