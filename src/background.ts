const manifest = chrome.runtime.getManifest();

// log extension version
console.log(`version: v${manifest.version}`);