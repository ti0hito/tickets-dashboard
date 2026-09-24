const fs = require("node:fs");
const path = require("node:path");

const target = path.join(process.cwd(), "node_modules/@opennextjs/aws/dist/build/copyTracedFiles.js");

if (fs.existsSync(target)) {
  try {
    let content = fs.readFileSync(target, "utf8");
    if (!content.includes('process.platform === "win32" ? "junction" : undefined')) {
      content = content.replace(
        "symlinkSync(symlink, to);",
        'symlinkSync(symlink, to, process.platform === "win32" ? "junction" : undefined);'
      );
      fs.writeFileSync(target, content, "utf8");
      console.log("✅ Patched @opennextjs/aws for Windows junction support");
    }
  } catch (err) {
    console.warn("⚠️ Could not patch @opennextjs/aws:", err.message);
  }
}
