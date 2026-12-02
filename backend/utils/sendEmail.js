const axios = require('axios');

const sendEmail = async (options) => {
  try {
    const response = await axios.post(
      'https://api.brevo.com/v3/smtp/email',
      {
        // Replace with the email address you verified in Step 2
        sender: { name: 'KrishiBondhu AI', email: 'your_verified_email@gmail.com' }, 
        to: [{ email: options.email }],
        subject: options.subject,
        textContent: options.message,
      },
      {
        headers: {
          'api-key': process.env.BREVO_API_KEY,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
      }
    );
    
    console.log('Email sent successfully via Brevo:', response.data.messageId);
    return response.data;
  } catch (error) {
    console.error('Failed to send email via Brevo:', error.response?.data || error.message);
    throw new Error('Email could not be sent');
  }
};

module.exports = sendEmail;