import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import pg from 'pg';

const file = fileURLToPath(new URL('../.env', import.meta.url));
const password = process.env.PORTAL_SETUP_PASSWORD;
if (!password) {
    console.error('No password entered. No settings changed.');
    process.exit(1);
}
const original = fs.readFileSync(file, 'utf8');
const settings = dotenv.parse(original);
const pool = new pg.Pool({
    user: settings.DB_USER, host: settings.DB_HOST, database: settings.DB_DATABASE,
    port: settings.DB_PORT, password, connectionTimeoutMillis: 8000
});
try {
    await pool.query('SELECT 1');
} catch (error) {
    console.error(error.code === '28P01'
        ? 'PostgreSQL rejected that password. No settings changed.'
        : 'Could not connect to PostgreSQL (' + (error.code || 'connection error') + '). No settings changed.');
    process.exitCode = 1;
} finally {
    await pool.end();
}
if (!process.exitCode) {
    // Choose a dotenv representation that round trips even for passwords with # or quotes.
    const variants = ["'" + password + "'", '"' + password + '"', '`' + password + '`', password];
    const encoded = variants.find(value => dotenv.parse('DB_PASSWORD=' + value + '\n').DB_PASSWORD === password);
    if (encoded === undefined) {
        console.error('This password cannot be represented on one dotenv line. No settings changed.');
        process.exitCode = 1;
    } else {
        const line = 'DB_PASSWORD=' + encoded;
        const updated = /^\s*DB_PASSWORD\s*=.*$/m.test(original)
            ? original.replace(/^\s*DB_PASSWORD\s*=.*$/m, () => line)
            : original + '\n' + line + '\n';
        fs.writeFileSync(file, updated, 'utf8');
        console.log('PostgreSQL connection verified. Updated backend/.env.');
    }
}
