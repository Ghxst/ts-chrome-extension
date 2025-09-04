const fs = require("fs");
const os = require("os");
const path = require("path");
const {spawn } = require("child_process");

switch (process.platform) {
    case 'win32':
        chrome = path.join(
            process.env.PROGRAMFILES,
            'Google/Chrome/Application/chrome.exe',
        );
        break;
    case 'darwin':
        chrome = `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`;
        break;
    case 'linux':
        chrome = `/opt/google/chrome/chrome`;
        break;
}

const dist = path.join(__dirname, 'dist');

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'chrome-profile-'));

let args = [
    `--load-extension=${dist}`,
    '--disable-features=DisableLoadExtensionCommandLineSwitch',
    `--user-data-dir=${profile}`,
    '--no-first-run',
    '--no-default-browser-check',
];

const idPath = path.join(__dirname, 'extension_id');

if (fs.existsSync(idPath)) {
    const extensionId = fs.readFileSync(idPath, 'utf8').trim();
    args.push(`--allowlisted-extension-id=${extensionId}`);
    const debugPort = 42069; // make this random or something
    args.push(`--remote-debugging-port=${debugPort}`);
}

const cp = spawn(chrome, args, { stdio: 'inherit' });

cp.on('error', e => {
    console.error('Failed to launch Chrome:', e.message);
    process.exit(1);
});

