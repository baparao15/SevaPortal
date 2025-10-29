# MySQL Setup Guide for SevaPortal

## Step 1: Start MySQL Server

### If you have MySQL Workbench installed:

1. **Open MySQL Workbench**
2. **Start MySQL Server:**
   - Look for "MySQL Connections" section
   - Click on your local connection (usually "Local instance 3306")
   - If server is not running, you'll see "Server Status: Stopped"
   - Click "Start Server" or use Windows Services

### Alternative - Start via Windows Services:
1. Press `Win + R`, type `services.msc`
2. Find "MySQL80" or "MySQL" service
3. Right-click → Start

### Alternative - Start via Command Line (as Administrator):
```cmd
net start mysql80
```

## Step 2: Create Database

1. **Open MySQL Workbench**
2. **Connect to your local server**
3. **Open the setup script:**
   - File → Open SQL Script
   - Select `setup_database.sql` from the project folder
4. **Execute the script:**
   - Click the lightning bolt icon (Execute)
   - This will create the database and all tables with sample data

## Step 3: Verify Database Creation

Run this query to check:
```sql
USE sevaportal;
SHOW TABLES;
SELECT COUNT(*) as 'Total Users' FROM users;
SELECT COUNT(*) as 'Government Employees' FROM government_employees;
```

## Test Login Credentials

### Citizens (use any of these Aadhaar numbers):
- `123456789012` - Rajesh Kumar Singh
- `234567890123` - Priya Sharma Gupta  
- `345678901234` - Amit Singh Rajput
- `456789012345` - Sunita Devi Kumari
- `567890123456` - Vikram Patel Shah
- `678901234567` - Anita Verma Joshi
- `789012345678` - Rohit Agarwal Bansal
- `890123456789` - Kavita Mishra Tiwari
- `901234567890` - Deepak Yadav Kumar
- `012345678901` - Meera Jain Agarwal

### Government Employees (use any of these Aadhaar numbers):
- `111222333444` - Dr. Rajesh Kumar Sharma (Joint Secretary, MEITY)
- `222333444555` - Smt. Priya Singh Chauhan (Deputy Director General, DOP)
- `333444555666` - Shri Amit Kumar Gupta (Assistant Director General, UIDAI)  
- `444555666777` - Dr. Sunita Verma Joshi (Commissioner of Income Tax, ITD)

**Note**: All OTPs will be sent to `uselessac17@gmail.com` and `798980722` as configured.

## System Features

### For Citizens:
- View all their documents (Aadhaar, PAN, Voter ID, Driving License, Ration Card)
- Submit change requests for document updates
- Upload supporting documents (PDFs, images)
- Track request status with unique reference IDs
- View request history

### For Government Employees:
- View all pending change requests
- Review uploaded documents/proofs
- Approve or reject requests with comments
- View request details and user information
- Generate reports

### Change Request Workflow:
1. **Citizen submits request** → Gets unique Reference ID (e.g., CR2024001)
2. **System validates** → Checks change limits and requirements
3. **Document upload** → Citizen uploads required proofs
4. **Government review** → Officer reviews and decides
5. **Status update** → Citizen gets notification of approval/rejection

## Troubleshooting

### If MySQL won't start:
1. Check if port 3306 is free: `netstat -an | find "3306"`
2. Check MySQL error log in: `C:\ProgramData\MySQL\MySQL Server 8.0\Data\`
3. Try restarting as Administrator

### If connection fails:
1. Verify MySQL is running
2. Check username/password (default: root with no password)
3. Ensure firewall allows MySQL (port 3306)

### If database creation fails:
1. Make sure you have CREATE privileges
2. Try running script line by line
3. Check for syntax errors in MySQL Workbench
