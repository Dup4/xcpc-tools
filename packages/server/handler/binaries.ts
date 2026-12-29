import path from 'node:path';
import { Context } from 'cordis';
import { Handler, NotFoundError } from '@hydrooj/framework';
import { config } from '../config';
import { fs } from '../utils';

const binariesDirectory = () => path.resolve(process.cwd(), String(config.binariesDir || 'binaries'));

const listBinaries = () => {
    const directory = binariesDirectory();
    if (!fs.existsSync(directory)) return [];
    return fs.readdirSync(directory, { withFileTypes: true })
        .filter((entry: any) => entry.isFile() && !entry.name.startsWith('.'))
        .map((entry: any) => {
            const stat = fs.statSync(path.join(directory, entry.name));
            return {
                name: entry.name,
                size: stat.size,
                updatedAt: stat.mtimeMs,
            };
        })
        .sort((left, right) => left.name.localeCompare(right.name));
};

const escapeHTML = (value: string) => value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const formatSize = (size: number) => {
    if (size >= 1024 * 1024) return `${(size / 1024 / 1024).toFixed(1)} MiB`;
    if (size >= 1024) return `${(size / 1024).toFixed(1)} KiB`;
    return `${size} B`;
};

class BinariesIndexHandler extends Handler {
    noCheckPermView = true;
    notUsage = true;

    async get() {
        const files = listBinaries();
        this.response.addHeader('Cache-Control', 'no-store');
        this.response.addHeader('Access-Control-Allow-Origin', '*');
        this.response.addHeader('Access-Control-Allow-Methods', 'GET, HEAD');
        if (this.request.json) {
            this.response.body = { files };
            return;
        }
        const items = files.map((file) => (
            `    <li><a href="/binaries/${encodeURIComponent(file.name)}">${escapeHTML(file.name)}</a> <span>${formatSize(file.size)}</span></li>`
        )).join('\n');
        this.response.type = 'text/html';
        this.response.body = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>XCPC Tools binaries</title>
  <style>
    body { font-family: system-ui, sans-serif; margin: 2rem; }
    li { margin: 0.4rem 0; }
    span { color: #666; margin-left: 0.5rem; }
  </style>
</head>
<body>
  <h1>XCPC Tools binaries</h1>
  <ul>
${items || '    <li>No binaries available.</li>'}
  </ul>
</body>
</html>
`;
    }
}

class BinaryDownloadHandler extends Handler {
    noCheckPermView = true;
    notUsage = true;

    async get(params: any) {
        const filename = String(params.filename || '');
        if (filename.length > 255 || !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(filename)) {
            throw new NotFoundError();
        }
        const filePath = path.join(binariesDirectory(), filename);
        let stat;
        try {
            stat = fs.statSync(filePath);
        } catch {
            throw new NotFoundError();
        }
        if (!stat.isFile()) throw new NotFoundError();
        this.response.type = 'application/octet-stream';
        this.response.addHeader('Cache-Control', 'public, max-age=300');
        this.response.addHeader('Content-Length', String(stat.size));
        this.response.addHeader('X-Content-Type-Options', 'nosniff');
        this.response.attachment(filename, fs.createReadStream(filePath));
        this.response.addHeader('Content-Type', 'application/octet-stream');
    }
}

export async function apply(ctx: Context) {
    if (!config.binariesDir) return;
    ctx.Route('binaries', '/binaries', BinariesIndexHandler);
    ctx.Route('binary_download', '/binaries/:filename', BinaryDownloadHandler);
}
