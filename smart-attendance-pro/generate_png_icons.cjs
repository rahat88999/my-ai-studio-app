const { Jimp } = require("jimp");
const path = require("path");
const fs = require("fs");

async function main() {
  const publicDir = path.join(process.cwd(), "public");
  if (!fs.existsSync(publicDir)) {
    fs.mkdirSync(publicDir, { recursive: true });
  }

  const sourceJpg = path.join(publicDir, "icon-512.jpg");

  if (!fs.existsSync(sourceJpg)) {
    console.error(`Source image not found at ${sourceJpg}. Creating a solid green fallback.`);
    // Create a fallback solid emerald image
    const fallback = new Jimp({ width: 512, height: 512, color: 0x10b981ff });
    await fallback.write(path.join(publicDir, "icon-512.jpg"));
  }

  console.log(`Loading source image: ${sourceJpg}`);
  const image = await Jimp.read(sourceJpg);

  // 1. Save 512x512 PNG
  const icon512Path = path.join(publicDir, "icon-512.png");
  const resized512 = image.clone().resize({ w: 512, h: 512 });
  await resized512.write(icon512Path);
  console.log(`Successfully wrote ${icon512Path}`);

  // 2. Resize to 192x192 and save
  const icon192Path = path.join(publicDir, "icon-192.png");
  const resized192 = image.clone().resize({ w: 192, h: 192 });
  await resized192.write(icon192Path);
  console.log(`Successfully wrote ${icon192Path}`);

  // 3. Generate beautiful screenshots for PWABuilder
  // Screenshot 1: Desktop (1280x720) with slate background and icon centered
  const screenshot1 = new Jimp({ width: 1280, height: 720, color: 0x0f172aff }); // Slate-900 background
  // Composite the icon in the center
  const centeredIcon = image.clone().resize({ w: 256, h: 256 });
  screenshot1.composite(centeredIcon, 1280 / 2 - 128, 720 / 2 - 180);
  
  // Write screenshot 1
  const ss1Path = path.join(publicDir, "screenshot-desktop.png");
  await screenshot1.write(ss1Path);
  console.log(`Successfully wrote ${ss1Path}`);

  // Screenshot 2: Mobile (720x1280) with green background and icon centered
  const screenshot2 = new Jimp({ width: 720, height: 1280, color: 0x10b981ff }); // Emerald-500 background
  const centeredIcon2 = image.clone().resize({ w: 256, h: 256 });
  screenshot2.composite(centeredIcon2, 720 / 2 - 128, 1280 / 2 - 200);

  // Write screenshot 2
  const ss2Path = path.join(publicDir, "screenshot-mobile.png");
  await screenshot2.write(ss2Path);
  console.log(`Successfully wrote ${ss2Path}`);

  console.log("PWA Assets conversion completed successfully! ✨");
}

main().catch(err => {
  console.error("Error generating PWA assets:", err);
  process.exit(1);
});
