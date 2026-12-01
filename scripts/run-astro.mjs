import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

// Detrás de un proxy corporativo Node no confía en sus certificados;
// si existe el PEM exportado de Windows se pasa a Node sin desactivar TLS.
const env = { ...process.env };
const pem = join(homedir(), '.certs', 'windows-roots.pem');
if (!env.NODE_EXTRA_CA_CERTS && existsSync(pem)) env.NODE_EXTRA_CA_CERTS = pem;

const astro = join(process.cwd(), 'node_modules', 'astro', 'astro.js');
const child = spawn(process.execPath, [astro, ...process.argv.slice(2)], { stdio: 'inherit', env });
child.on('exit', (code) => process.exit(code ?? 0));
