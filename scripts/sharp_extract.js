const sharp = require("sharp");
const path = require("path");

const src =
  "C:/Users/user/.gemini/antigravity/brain/d27d4c4e-1061-4b69-a264-31ea038e9044/.user_uploaded/media_1793447922982_8fe8f3cf.jpg";

async function extract() {
  const meta = await sharp(src).metadata();
  console.log("Source:", meta.width, meta.height);

  // Exact coordinates from original reference image:
  // Card 1: Kurs ishi (Book) -> left: 352, top: 494, width: 78, height: 68
  // Card 2: Mustaqil ish (Doc + pen) -> left: 488, top: 494, width: 78, height: 68
  // Card 3: Referat (Stacked papers) -> left: 624, top: 494, width: 78, height: 68
  // Card 4: Presentation (Board with chart) -> left: 758, top: 494, width: 82, height: 68

  const targets = [
    { name: "student-coursework-3d.png", left: 352, top: 494, width: 78, height: 68 },
    { name: "student-independent-3d.png", left: 488, top: 494, width: 78, height: 68 },
    { name: "student-referat-3d.png", left: 624, top: 494, width: 78, height: 68 },
    { name: "student-presentation-3d.png", left: 758, top: 494, width: 82, height: 68 },
  ];

  for (const t of targets) {
    // Crop & resize to 2x (e.g. 160x140) with Lanczos3 for crisp retina rendering
    const outPath = path.join("public/images", t.name);
    await sharp(src)
      .extract({ left: t.left, top: t.top, width: t.width, height: t.height })
      .resize(180, 155, {
        kernel: sharp.kernel.lanczos3,
        fit: "contain",
        background: { r: 9, g: 17, b: 38, alpha: 0 },
      })
      .png({ quality: 100 })
      .toFile(outPath);

    console.log("Generated:", t.name);
  }
}

extract().catch(console.error);
