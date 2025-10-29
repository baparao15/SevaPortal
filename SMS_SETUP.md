# SMS Setup Guide for SevaPortal

This guide explains how to configure SMS services for OTP delivery in SevaPortal.

## SMS Service Options

### Option 1: MSG91 (Recommended for India)

MSG91 is a popular Indian SMS service provider with good delivery rates in India.

1. **Sign up** at [https://msg91.com/](https://msg91.com/)
2. **Get your API credentials**:
   - Login to MSG91 dashboard
   - Go to API section
   - Copy your API Key
3. **Create an OTP template** (required for MSG91):
   - Go to Templates section
   - Create a new OTP template
   - Use this template: `Your SevaPortal ##userType## login OTP is: ##otp##. Valid for 5 minutes. Do not share this OTP with anyone. - Government of India`
   - Get the template ID
4. **Update your .env file**:
   ```
   MSG91_API_KEY=your_actual_api_key
   MSG91_SENDER_ID=SEVPRT
   ```

### Option 2: Twilio (International)

Twilio works globally but may be more expensive for Indian numbers.

1. **Sign up** at [https://twilio.com/](https://twilio.com/)
2. **Get your credentials**:
   - Account SID
   - Auth Token
   - Twilio Phone Number
3. **Update your .env file**:
   ```
   TWILIO_ACCOUNT_SID=your_account_sid
   TWILIO_AUTH_TOKEN=your_auth_token
   TWILIO_PHONE_NUMBER=your_twilio_number
   ```

## Configuration Priority

The system will try SMS services in this order:
1. MSG91 (if MSG91_API_KEY is configured)
2. Twilio (if Twilio credentials are configured)
3. Console logging (if no SMS service is configured)

## Testing

1. Configure your preferred SMS service in the .env file
2. Start the server
3. Try logging in with an Aadhaar number
4. Check the console logs to see if SMS was sent successfully
5. Check your phone for the OTP message

## Troubleshooting

- **SMS not received**: Check console logs for error messages
- **MSG91 errors**: Ensure your template ID is correct and account has sufficient balance
- **Twilio errors**: Verify your credentials and phone number format
- **Phone number format**: The system assumes Indian numbers (+91 prefix for Twilio)

## Cost Considerations

- **MSG91**: Typically ₹0.15-0.25 per SMS for Indian numbers
- **Twilio**: Higher cost, around $0.0075 per SMS

## Security Notes

- Never commit your actual API keys to version control
- Use environment variables for all sensitive credentials
- Regularly rotate your API keys
- Monitor usage to detect any unusual activity
