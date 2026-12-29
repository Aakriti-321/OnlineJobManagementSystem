import dotenv from "dotenv";
import { fileURLToPath } from "node:url";
import pg from "pg";

// Resolve the backend configuration independently of the launch directory.
dotenv.config({ path: fileURLToPath(new URL("../../.env", import.meta.url)), quiet: true });

const pool = new pg.Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_DATABASE,
    port: process.env.DB_PORT,
    password: process.env.DB_PASSWORD,
    connectionTimeoutMillis: 8000
});

export default pool;
