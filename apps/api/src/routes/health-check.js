export default async (req, res) => {
    const smtpConfigured = !!(process.env.MAIL_SMTP_HOST && 
                              process.env.MAIL_SMTP_PORT && 
                              process.env.MAIL_SMTP_USERNAME && 
                              process.env.MAIL_SMTP_PASSWORD && 
                              process.env.MAIL_SENDER_ADDRESS);
    
    res.json({
        status: 'ok',
        smtpConfigured: smtpConfigured
    });
};