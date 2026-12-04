const sharp = require("sharp");
const fs = require("fs");

async function feather() {
  const width = 180;
  const height = 155;

  // Create an SVG mask with radial / rounded rectangular gradient
  // Center is white (alpha 1), border is black (alpha 0)
  const maskSvg = `
    <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="grad" cx="50%" cy="50%" r="50%" fx="50%" fy="50%">
          <stop offset="65%" stop-color="#ffffff" stop-opacity="1" />
          <stop offset="90%" stop-color="#ffffff" stop-opacity="0.6" />
          <stop offset="100%" stop-color="#ffffff" stop-opacity="0" />
        </radialGradient>
      </defs>
      <rect width="${width}" height="${height}" fill="url(#grad)" />
    </svg>
  `;
  const maskBuffer = Buffer.from(maskSvg);

  const targets = [
    "student-coursework-3d.png",
    "student-independent-3d.png",
    "student-referat-3d.png",
    "student-presentation-3d.png",
  ];

  for (const name of targets) {
    const filePath = `public/images/${name}`;
    const featheredBuffer = await sharp(filePath)
      .composite([
        {
          input: maskBuffer,
          blend: "dest-in",
        },
      ])
      .png()
      .toBuffer();

    fs.writeFileSync(filePath, featheredBuffer);
    fs.writeFileSync(
      `C:/Users/user/.gemini/antigravity/brain/d27d4c4e-1061-4b69-a264-31ea038e9044/${name}`,
      featheredBuffer
    );
    console.log("Feathered & saved:", name);
  }
}

feather().catch(console.error);
