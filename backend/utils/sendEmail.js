const axios = require('axios');

const sendEmail = async (options) => {
  try {
    const response = await axios.post(
      'https://api.brevo.com/v3/smtp/email',
      {
        // ⚠️ CHANGE THIS to the exact email you verified in Brevo
        sender: { name: 'KrishiBondhu AI', email: 'shskib098@@gmail.com' }, 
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
    // This will print the exact reason Brevo rejected the email to your Render logs
    console.error('Failed to send email via Brevo:', error.response?.data || error.message);
    throw new Error('Email could not be sent');
  }
};

module.exports = sendEmail;