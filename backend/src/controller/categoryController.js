
import pool from "../db/db.js";
export const getCategories = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT category_id, category_name FROM categories ORDER BY category_id ASC'
    );

    res.status(200).json({
      success: true,
      categories: result.rows
    });

  } catch (error) {
    console.error('Get categories error:', error);

    res.status(500).json({
      success: false,
      message: 'Failed to fetch categories'
    });
  }
};
