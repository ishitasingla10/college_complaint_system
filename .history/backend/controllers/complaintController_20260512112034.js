
const pool = require('../config/db');
const nodemailer = require('nodemailer');
require('dotenv').config();

// Setup nodemailer transporter (email/password will be set in .env)
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.LOGIC_EMAIL,
    // pass: "xrmz nfnx kwes kfav",

    pass:"itum xgvj iogd gjju",
  },
});

// Helper to send complaint email
async function sendComplaintEmail({ category, description, imagePath, studentId }) {
  const mailOptions = {
    from: process.env.LOGIC_EMAIL,
    to: process.env.LOGIC_EMAIL, // Send to logic email
    subject: 'New Complaint Filed',
    html: `<h3>New Complaint Filed</h3>
      <p><b>Student ID:</b> ${studentId}</p>
      <p><b>Category:</b> ${category}</p>
      <p><b>Description:</b> ${description}</p>
      ${imagePath ? `<p><b>Image:</b> ${imagePath}</p>` : ''}`,
  };
  try {
    await transporter.sendMail(mailOptions);
  } catch (err) {
    console.error('Error sending complaint email:', err);
  }
}


// Submit Complaint
const submitComplaint = async (req, res) => {
  try {
    const { category, description } = req.body;
    const studentId = req.userId;
    const imagePath = req.file ? `/uploads/${req.file.filename}` : null;

    if (!category || !description) {
      return res.status(400).json({ message: 'Category and description are required' });
    }

    const connection = await pool.getConnection();

    await connection.query(
      'INSERT INTO complaints (student_id, category, description, image_path, status) VALUES (?, ?, ?, ?, ?)',
      [studentId, category, description, imagePath, 'Pending']
    );

    connection.release();

    // Send email notification (do not block response)
    sendComplaintEmail({ category, description, imagePath, studentId });

    res.status(201).json({ message: 'Complaint submitted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get Complaints by Student
const getComplaints = async (req, res) => {
  try {
    const studentId = req.userId;

    const connection = await pool.getConnection();

    const [complaints] = await connection.query(
      'SELECT * FROM complaints WHERE student_id = ? ORDER BY created_at DESC',
      [studentId]
    );

    connection.release();

    res.status(200).json(complaints);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get Complaint by ID
const getComplaintById = async (req, res) => {
  try {
    const { id } = req.params;
    const studentId = req.userId;

    const connection = await pool.getConnection();

    const [complaints] = await connection.query(
      'SELECT * FROM complaints WHERE id = ? AND student_id = ?',
      [id, studentId]
    );

    if (complaints.length === 0) {
      connection.release();
      return res.status(404).json({ message: 'Complaint not found' });
    }

    connection.release();

    res.status(200).json(complaints[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = {
  submitComplaint,
  getComplaints,
  getComplaintById,
};
