
const pool = require('../config/db');
const nodemailer = require('nodemailer');
require('dotenv').config();

// Setup nodemailer transporter (email/password will be set in .env)
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.LOGIC_EMAIL,
    pass: process.env.LOGIC_EMAIL_PASSWORD,
  },
});

// Helper to send feedback email
async function sendFeedbackEmail({ teacherName, courseName, rating, comments, studentId }) {
  const mailOptions = {
    from: process.env.LOGIC_EMAIL,
    to: process.env.LOGIC_EMAIL, // Send to logic email
    subject: 'New Feedback Submitted',
    html: `<h3>New Feedback Submitted</h3>
      <p><b>Student ID:</b> ${studentId}</p>
      <p><b>Teacher Name:</b> ${teacherName}</p>
      <p><b>Course Name:</b> ${courseName}</p>
      <p><b>Rating:</b> ${rating}</p>
      <p><b>Comments:</b> ${comments || ''}</p>`
  };
  try {
    await transporter.sendMail(mailOptions);
  } catch (err) {
    console.error('Error sending feedback email:', err);
  }
}


// Submit Feedback
const submitFeedback = async (req, res) => {
  try {
    const { teacherName, courseName, rating, comments } = req.body;
    const studentId = req.userId;

    if (!teacherName || !courseName || !rating) {
      return res.status(400).json({ message: 'Teacher name, course name, and rating are required' });
    }

    if (rating < 1 || rating > 5) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5' });
    }

    const connection = await pool.getConnection();

    await connection.query(
      'INSERT INTO feedback (student_id, teacher_name, course_name, rating, comments) VALUES (?, ?, ?, ?, ?)',
      [studentId, teacherName, courseName, rating, comments || '']
    );

    connection.release();

    // Send email notification (do not block response)
    sendFeedbackEmail({ teacherName, courseName, rating, comments, studentId });

    res.status(201).json({ message: 'Feedback submitted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get Feedback by Student
const getFeedback = async (req, res) => {
  try {
    const studentId = req.userId;

    const connection = await pool.getConnection();

    const [feedback] = await connection.query(
      'SELECT * FROM feedback WHERE student_id = ? ORDER BY created_at DESC',
      [studentId]
    );

    connection.release();

    res.status(200).json(feedback);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = {
  submitFeedback,
  getFeedback,
};
