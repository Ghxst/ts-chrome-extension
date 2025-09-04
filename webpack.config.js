const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const CopyWebpackPlugin = require('copy-webpack-plugin');

const pkg = JSON.parse(
    fs.readFileSync(
        path.resolve(
            __dirname,
            'package.json'
        ),
        'utf8'
    )
);

const key = path.resolve(
    __dirname,
    'key.pem'
);

let der = null;

if (fs.existsSync(key)) {
    try {
        const pem = fs.readFileSync(key, 'utf8');
        const pub = crypto.createPublicKey(pem);

        der = pub.export(
            {
                type: 'spki',
                format: 'der'
            }
        );

        const sha = crypto.createHash('sha256').update(der).digest();
        const first16 = sha.subarray(0, 16);

        const a = 'a'.charCodeAt(0);
        extensionId = Array.from(first16)
            .map(
                b => 
                    String.fromCharCode(a + (b >> 4)) + 
                    String.fromCharCode(a + (b & 0x0f))
            )
            .join('');

        fs.writeFileSync(
            path.resolve(
                __dirname,
                'extension_id'
            ),
            extensionId,
            'utf8'
        );

        console.log(`Extension ID: ${extensionId}`);
    } catch (e) {
        console.error(`error reading key.pem: ${e.message}`);
    }
}

module.exports = {
    entry: {
        background: path.resolve(
            __dirname,
            'src/background.ts'
        )
    },
    output: {
        path: path.resolve(
            __dirname,
            'dist'
        ),
        filename: '[name].js',
        clean: false
    },
    resolve: {
        extensions: [
            '.ts',
            '.js'
        ]
    },
    module: {
        rules: [
            {
                test: /\.ts$/,
                use: 'ts-loader',
                exclude: /node_modules/
            }
        ]
    },
    plugins: [
        new CopyWebpackPlugin({
            patterns: [
                {
                    from: 'src/manifest.json',
                    to: 'manifest.json',
                    transform(content) {
                        const base = JSON.parse(content.toString());
                        // Inject distilled PEM if available
                        if (der) {
                            base.key = Buffer.from(der).toString('base64');
                        }
                        // Use version from package.json if empty
                        if (!base.version) {
                            base.version = pkg.version;
                        }
                        // Use description from package.json if empty
                        if (!base.description) {
                            base.description = pkg.description;
                        }
                        return Buffer.from(
                            JSON.stringify(
                                base,
                                null,
                                4
                            )
                        );
                    }
                }
            ]
        })
    ],
    target: 'webworker',
    optimization: {
        minimize: false
    },
    infrastructureLogging: {
        level: 'error'
    },
    stats: 'errors-only'
};
