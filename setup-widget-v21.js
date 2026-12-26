const { execFileSync } = require("child_process");
const path = require("path");
execFileSync(process.execPath, [path.join(__dirname, "scripts", "sync-native-android.mjs")], { stdio: "inherit" });
