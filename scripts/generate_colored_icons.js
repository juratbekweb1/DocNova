const sharp = require("sharp");
const fs = require("fs");

async function generateColoredIcons() {
  // 1. Mustaqil ish -> Purple / Violet
  // Hue shift: Blue (around 215) to Purple/Magenta (around 280) -> +65 deg
  await sharp("public/images/student-independent-3d.png")
    .modulate({
      hue: 70, // shifts cyan/blue to gorgeous purple/fuchsia
      saturation: 1.3,
      brightness: 1.05,
    })
    .png()
    .toFile("public/images/student-independent-3d-purple.png");

  // 2. Referat -> Emerald / Green
  // Hue shift: Blue to Green -> -90 deg (270 deg)
  await sharp("public/images/student-referat-3d.png")
    .modulate({
      hue: 240, // shifts blue to emerald/green
      saturation: 1.4,
      brightness: 1.1,
    })
    .png()
    .toFile("public/images/student-referat-3d-green.png");

  // 3. Presentation -> Golden Amber / Orange
  // Hue shift: Blue to Amber/Orange -> 160 deg
  await sharp("public/images/student-presentation-3d.png")
    .modulate({
      hue: 165, // shifts blue to vibrant amber/orange
      saturation: 1.5,
      brightness: 1.12,
    })
    .png()
    .toFile("public/images/student-presentation-3d-amber.png");

  console.log("Successfully generated multicolored 3D icons!");
}

generateColoredIcons().catch(console.error);
