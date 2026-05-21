const pool = require('../config/db');
const nodemailer = require('nodemailer');
require('dotenv').config();

// Setup nodemailer transporter
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.LOGIC_EMAIL,
    pass: process.env.LOGIC_EMAIL_PASSWORD,
  },
});

// Helper to send feedback email
async function sendFeedbackEmail({
  teacherName,
  courseName,
  rating,
  comments,
  studentId,
}) {

  // Don't send emails during testing
  if (process.env.NODE_ENV === 'test') {
    return;
  }

  const mailOptions = {
    from: process.env.LOGIC_EMAIL,
    to: process.env.LOGIC_EMAIL,
    subject: 'New Feedback Submitted',
    html: `
      <h3>New Feedback Submitted</h3>

      <p><b>Student ID:</b> ${studentId}</p>

      <p><b>Teacher Name:</b> ${teacherName}</p>

      <p><b>Course Name:</b> ${courseName}</p>

      <p><b>Rating:</b> ${rating}</p>

      <p><b>Comments:</b> ${comments || ''}</p>
    `,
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

    const {
      teacherName,
      courseName,
      rating,
      comments,
    } = req.body;

    const studentId = req.userId;

    // Validation
    if (!teacherName || !courseName || !rating) {
      return res.status(400).json({
        message: 'Teacher name, course name, and rating are required'
      });
    }

    // Rating validation
    if (rating < 1 || rating > 5) {
      return res.status(400).json({
        message: 'Rating must be between 1 and 5'
      });
    }

    // DB connection
    const connection = await pool.getConnection();

    // Insert feedback
    await connection.query(
      `INSERT INTO feedback 
      (student_id, teacher_name, course_name, rating, comments) 
      VALUES (?, ?, ?, ?, ?)`,
      [
        studentId,
        teacherName,
        courseName,
        rating,
        comments || ''
      ]
    );

    // Release connection
    connection.release();

    // Send email notification
    sendFeedbackEmail({
      teacherName,
      courseName,
      rating,
      comments,
      studentId,
    });

    // Response
    res.status(201).json({
      message: 'Feedback submitted successfully'
    });

  } catch (error) {

    console.error(error);

    res.status(500).json({
      message: 'Server error',
      error: error.message
    });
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

    res.status(500).json({
      message: 'Server error',
      error: error.message
    });
  }
};

module.exports = {
  submitFeedback,
  getFeedback,
};