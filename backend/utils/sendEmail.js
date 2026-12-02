const { Resend } = require('resend');
const resend = new Resend(process.env.RESEND_API_KEY);

const sendEmail = async (options) => {
  try {
    const { data, error } = await resend.emails.send({
      // Resend's test sender. For production, verify your own domain.
      from: 'KrishiBondhu AI <onboarding@resend.dev>', 
      to: [options.email],
      subject: options.subject,
      text: options.message,
    });

    if (error) {
      console.error('Resend API Error:', error);
      throw new Error(error.message);
    }

    console.log('Email sent successfully via Resend:', data);
    return data;
  } catch (error) {
    console.error('Failed to send email:', error.message);
    throw error;
  }
};

module.exports = sendEmail;