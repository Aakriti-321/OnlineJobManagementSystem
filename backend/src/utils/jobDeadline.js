
import pool from "../db/db.js";

export async function closeExpiredJobs() {
    try {
        const result = await pool.query(`
            UPDATE jobs
            SET status = 'closed'
            WHERE status = 'active'
              AND deadline < CURRENT_DATE
        `);

        if (result.rowCount > 0) {
            console.log(`${result.rowCount} expired job(s) automatically closed.`);
        }

        return result.rowCount;

    } catch (error) {
        console.error("Error closing expired jobs:", error);
        throw error;
    }
}
