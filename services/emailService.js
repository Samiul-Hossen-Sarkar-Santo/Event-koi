/**
 * Email Service for Event Koi Platform
 * Uses Nodemailer for sending transactional emails
 */

const nodemailer = require('nodemailer');

// Create transporter based on environment
let transporter;

if (process.env.NODE_ENV === 'production') {
  // Production: Use real SMTP credentials
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT || 587,
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });
} else {
  // Development: Use Ethereal (fake SMTP for testing)
  // Emails won't actually send, but you can preview them
  transporter = nodemailer.createTransport({
    host: 'smtp.ethereal.email',
    port: 587,
    auth: {
      user: process.env.ETHEREAL_USER || '',
      pass: process.env.ETHEREAL_PASS || ''
    }
  });
}

const FROM_EMAIL = process.env.FROM_EMAIL || 'noreply@eventkoi.com';
const PLATFORM_NAME = 'Event Koi?!';

/**
 * Send email wrapper with error handling
 */
async function sendEmail(to, subject, html, text) {
  try {
    // Skip if no transporter configured (development without Ethereal)
    if (!transporter || (!process.env.SMTP_USER && !process.env.ETHEREAL_USER)) {
      console.log('[Email Service] Email sending skipped (no SMTP configured)');
      console.log(`  To: ${to}`);
      console.log(`  Subject: ${subject}`);
      return { skipped: true, message: 'No SMTP configured' };
    }

    const info = await transporter.sendMail({
      from: `"${PLATFORM_NAME}" <${FROM_EMAIL}>`,
      to,
      subject,
      text: text || subject,
      html
    });

    console.log('[Email Service] Email sent:', info.messageId);
    
    // If using Ethereal, log preview URL
    if (process.env.NODE_ENV !== 'production') {
      console.log('[Email Service] Preview URL:', nodemailer.getTestMessageUrl(info));
    }

    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('[Email Service] Failed to send email:', error.message);
    return { success: false, error: error.message };
  }
}

/**
 * Send sponsor inquiry status notification
 */
async function sendSponsorInquiryNotification(inquiry, event, status) {
  const { email, company, contact } = inquiry;
  const eventTitle = event.title;
  
  let subject, html, statusMessage, nextSteps;

  if (status === 'approved') {
    subject = `🎉 Great News! Your Sponsorship Inquiry for "${eventTitle}" Has Been Approved`;
    statusMessage = 'We are pleased to inform you that your sponsorship inquiry has been <strong style="color: #16a34a;">approved</strong>!';
    nextSteps = `
      <p>The event organizer will be in touch with you shortly to discuss the next steps, including:</p>
      <ul style="margin: 15px 0; padding-left: 20px;">
        <li>Sponsorship package details and benefits</li>
        <li>Payment arrangements</li>
        <li>Branding and promotional materials</li>
        <li>Event logistics and timeline</li>
      </ul>
      <p>If you have any immediate questions, please reply to this email or contact the organizer directly.</p>
    `;
  } else if (status === 'rejected') {
    subject = `Update on Your Sponsorship Inquiry for "${eventTitle}"`;
    statusMessage = 'After careful consideration, we regret to inform you that your sponsorship inquiry has been <strong style="color: #dc2626;">declined</strong> at this time.';
    nextSteps = `
      <p>This decision may be due to various factors such as:</p>
      <ul style="margin: 15px 0; padding-left: 20px;">
        <li>Limited sponsorship slots available</li>
        <li>Alignment with event goals and audience</li>
        <li>Timing or budget constraints</li>
      </ul>
      <p>We encourage you to explore other events on our platform that might be a better fit for your sponsorship goals.</p>
      <p>Thank you for your interest, and we hope to work with you on future opportunities!</p>
    `;
  } else if (status === 'contacted') {
    subject = `Your Sponsorship Inquiry for "${eventTitle}" is Being Reviewed`;
    statusMessage = 'The event organizer has reviewed your inquiry and marked it as <strong style="color: #2563eb;">contacted</strong>.';
    nextSteps = `
      <p>This means the organizer is interested in your sponsorship proposal and will reach out to you soon.</p>
      <p>Please keep an eye on your inbox and phone for communication from the event team.</p>
    `;
  } else {
    // Don't send emails for other statuses
    return { skipped: true, message: 'No email sent for this status' };
  }

  html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: linear-gradient(135deg, #dc2626 0%, #991b1b 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
        <h1 style="color: white; margin: 0; font-size: 28px;">${PLATFORM_NAME}</h1>
        <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0;">Sponsorship Inquiry Update</p>
      </div>
      
      <div style="background: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-top: none;">
        <p style="font-size: 16px;">Dear ${contact || company},</p>
        
        <p style="font-size: 16px;">${statusMessage}</p>
        
        <div style="background: #f9fafb; border-left: 4px solid #dc2626; padding: 15px; margin: 20px 0;">
          <p style="margin: 0; font-weight: 600;">Event: ${eventTitle}</p>
          <p style="margin: 5px 0 0 0; color: #6b7280;">Company: ${company}</p>
        </div>
        
        ${nextSteps}
        
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;">
        
        <p style="color: #6b7280; font-size: 14px;">
          Best regards,<br>
          <strong>The ${PLATFORM_NAME} Team</strong>
        </p>
      </div>
      
      <div style="background: #f3f4f6; padding: 20px; text-align: center; border-radius: 0 0 10px 10px; border: 1px solid #e5e7eb; border-top: none;">
        <p style="margin: 0; color: #6b7280; font-size: 12px;">
          This is an automated message from ${PLATFORM_NAME}.<br>
          Please do not reply directly to this email.
        </p>
      </div>
    </body>
    </html>
  `;

  const text = `
    Sponsorship Inquiry Update - ${PLATFORM_NAME}
    
    Dear ${contact || company},
    
    ${status === 'approved' ? 'Great news! Your sponsorship inquiry has been approved!' : 
      status === 'rejected' ? 'Your sponsorship inquiry has been declined.' :
      'Your sponsorship inquiry is being reviewed.'}
    
    Event: ${eventTitle}
    Company: ${company}
    
    ${status === 'approved' ? 'The event organizer will be in touch shortly to discuss next steps.' :
      status === 'rejected' ? 'We encourage you to explore other events on our platform.' :
      'The organizer will reach out to you soon.'}
    
    Best regards,
    The ${PLATFORM_NAME} Team
  `;

  return sendEmail(email, subject, html, text);
}

/**
 * Send question response notification
 */
async function sendQuestionResponseNotification(question, event, response) {
  const { email, name } = question;
  const eventTitle = event.title;

  const subject = `Your Question About "${eventTitle}" Has Been Answered`;

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: linear-gradient(135deg, #dc2626 0%, #991b1b 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
        <h1 style="color: white; margin: 0; font-size: 28px;">${PLATFORM_NAME}</h1>
        <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0;">Question Response</p>
      </div>
      
      <div style="background: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-top: none;">
        <p style="font-size: 16px;">Dear ${name},</p>
        
        <p style="font-size: 16px;">The organizer of <strong>"${eventTitle}"</strong> has responded to your question!</p>
        
        <div style="background: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0;">
          <p style="margin: 0; font-weight: 600; color: #92400e;">Your Question:</p>
          <p style="margin: 10px 0 0 0; color: #78350f;">${question.question}</p>
        </div>
        
        <div style="background: #dcfce7; border-left: 4px solid #16a34a; padding: 15px; margin: 20px 0;">
          <p style="margin: 0; font-weight: 600; color: #166534;">Organizer's Response:</p>
          <p style="margin: 10px 0 0 0; color: #15803d;">${response}</p>
        </div>
        
        <p>Visit the event page to see more details and ask any follow-up questions.</p>
        
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;">
        
        <p style="color: #6b7280; font-size: 14px;">
          Best regards,<br>
          <strong>The ${PLATFORM_NAME} Team</strong>
        </p>
      </div>
      
      <div style="background: #f3f4f6; padding: 20px; text-align: center; border-radius: 0 0 10px 10px; border: 1px solid #e5e7eb; border-top: none;">
        <p style="margin: 0; color: #6b7280; font-size: 12px;">
          This is an automated message from ${PLATFORM_NAME}.<br>
          Please do not reply directly to this email.
        </p>
      </div>
    </body>
    </html>
  `;

  const text = `
    Question Response - ${PLATFORM_NAME}
    
    Dear ${name},
    
    The organizer of "${eventTitle}" has responded to your question!
    
    Your Question: ${question.question}
    
    Organizer's Response: ${response}
    
    Visit the event page to see more details.
    
    Best regards,
    The ${PLATFORM_NAME} Team
  `;

  return sendEmail(email, subject, html, text);
}

module.exports = {
  sendEmail,
  sendSponsorInquiryNotification,
  sendQuestionResponseNotification
};
