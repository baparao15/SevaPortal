# SevaPortal MySQL Database Schema

## Database Design Principles
- **Normalization**: Following 3NF (Third Normal Form) to eliminate redundancy
- **Referential Integrity**: Proper foreign key constraints
- **Data Consistency**: Standardized data types and formats
- **Scalability**: Indexed columns for performance
- **Security**: Proper user roles and permissions

## Core Tables

### 1. USERS Table (Master User Registry)
```sql
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    aadhaar_number VARCHAR(12) NOT NULL UNIQUE,
    name VARCHAR(255) NOT NULL,
    father_name VARCHAR(255),
    date_of_birth DATE NOT NULL,
    gender ENUM('Male', 'Female', 'Other') NOT NULL,
    phone VARCHAR(15) NOT NULL,
    email VARCHAR(255) NOT NULL,
    user_type ENUM('citizen', 'government') NOT NULL DEFAULT 'citizen',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    INDEX idx_aadhaar (aadhaar_number),
    INDEX idx_email (email),
    INDEX idx_user_type (user_type)
);
```

### 2. ADDRESSES Table (Normalized Address Storage)
```sql
CREATE TABLE addresses (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    address_type ENUM('permanent', 'current', 'office') NOT NULL DEFAULT 'permanent',
    house_number VARCHAR(50),
    street VARCHAR(255),
    locality VARCHAR(255),
    city VARCHAR(100) NOT NULL,
    district VARCHAR(100),
    state VARCHAR(100) NOT NULL,
    pincode VARCHAR(6) NOT NULL,
    country VARCHAR(50) DEFAULT 'India',
    is_primary BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_address (user_id, address_type),
    INDEX idx_pincode (pincode)
);
```

### 3. GOVERNMENT_EMPLOYEES Table (Government Staff Details)
```sql
CREATE TABLE government_employees (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    employee_id VARCHAR(20) NOT NULL UNIQUE,
    department_id INT NOT NULL,
    designation VARCHAR(100) NOT NULL,
    office_location VARCHAR(255),
    reporting_manager_id INT,
    joining_date DATE NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (department_id) REFERENCES departments(id),
    FOREIGN KEY (reporting_manager_id) REFERENCES government_employees(id),
    INDEX idx_employee_id (employee_id),
    INDEX idx_department (department_id)
);
```

### 4. DEPARTMENTS Table (Government Departments)
```sql
CREATE TABLE departments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL UNIQUE,
    code VARCHAR(10) NOT NULL UNIQUE,
    description TEXT,
    head_office_location VARCHAR(255),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### 5. DOCUMENT_TYPES Table (Master Document Types)
```sql
CREATE TABLE document_types (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    code VARCHAR(20) NOT NULL UNIQUE,
    description TEXT,
    issuing_authority VARCHAR(255),
    validity_years INT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### 6. DOCUMENTS Table (All User Documents)
```sql
CREATE TABLE documents (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    document_type_id INT NOT NULL,
    document_number VARCHAR(50) NOT NULL,
    issue_date DATE,
    expiry_date DATE,
    issuing_authority VARCHAR(255),
    status ENUM('active', 'expired', 'cancelled', 'suspended') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (document_type_id) REFERENCES document_types(id),
    UNIQUE KEY unique_user_document (user_id, document_type_id),
    INDEX idx_document_number (document_number),
    INDEX idx_user_documents (user_id)
);
```

### 7. DOCUMENT_FIELDS Table (Dynamic Document Fields)
```sql
CREATE TABLE document_fields (
    id INT AUTO_INCREMENT PRIMARY KEY,
    document_id INT NOT NULL,
    field_name VARCHAR(100) NOT NULL,
    field_value TEXT,
    field_type ENUM('text', 'number', 'date', 'boolean', 'json') DEFAULT 'text',
    is_sensitive BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE,
    UNIQUE KEY unique_document_field (document_id, field_name),
    INDEX idx_field_name (field_name)
);
```

### 8. CHANGE_REQUESTS Table (Document Modification Requests)
```sql
CREATE TABLE change_requests (
    id INT AUTO_INCREMENT PRIMARY KEY,
    reference_number VARCHAR(20) NOT NULL UNIQUE,
    user_id INT NOT NULL,
    document_id INT NOT NULL,
    field_name VARCHAR(100) NOT NULL,
    current_value TEXT,
    requested_value TEXT NOT NULL,
    change_type ENUM('minor', 'major') NOT NULL,
    reason TEXT,
    status ENUM('pending', 'under_review', 'approved', 'rejected', 'cancelled') DEFAULT 'pending',
    priority ENUM('low', 'medium', 'high', 'urgent') DEFAULT 'medium',
    submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    reviewed_at TIMESTAMP NULL,
    reviewed_by INT NULL,
    reviewer_comments TEXT,
    
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE,
    FOREIGN KEY (reviewed_by) REFERENCES government_employees(id),
    INDEX idx_reference (reference_number),
    INDEX idx_status (status),
    INDEX idx_user_requests (user_id)
);
```

### 9. SUPPORTING_DOCUMENTS Table (File Attachments)
```sql
CREATE TABLE supporting_documents (
    id INT AUTO_INCREMENT PRIMARY KEY,
    change_request_id INT NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    file_type VARCHAR(50),
    file_size INT,
    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (change_request_id) REFERENCES change_requests(id) ON DELETE CASCADE,
    INDEX idx_change_request (change_request_id)
);
```

### 10. FIELD_CHANGE_HISTORY Table (Audit Trail)
```sql
CREATE TABLE field_change_history (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    document_id INT NOT NULL,
    field_name VARCHAR(100) NOT NULL,
    old_value TEXT,
    new_value TEXT,
    change_type ENUM('minor', 'major') NOT NULL,
    changed_by INT NOT NULL,
    change_reason TEXT,
    changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE,
    FOREIGN KEY (changed_by) REFERENCES government_employees(id),
    INDEX idx_user_history (user_id),
    INDEX idx_document_history (document_id),
    INDEX idx_field_history (field_name)
);
```

### 11. FIELD_CHANGE_LIMITS Table (Change Restrictions)
```sql
CREATE TABLE field_change_limits (
    id INT AUTO_INCREMENT PRIMARY KEY,
    document_type_id INT NOT NULL,
    field_name VARCHAR(100) NOT NULL,
    max_minor_changes INT DEFAULT 3,
    max_major_changes INT DEFAULT 1,
    reset_period_months INT DEFAULT 12,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (document_type_id) REFERENCES document_types(id),
    UNIQUE KEY unique_field_limit (document_type_id, field_name)
);
```

### 12. OTP_LOGS Table (OTP Tracking)
```sql
CREATE TABLE otp_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    aadhaar_number VARCHAR(12) NOT NULL,
    otp_code VARCHAR(6) NOT NULL,
    phone_number VARCHAR(15) NOT NULL,
    email VARCHAR(255) NOT NULL,
    purpose ENUM('login', 'document_change', 'profile_update') DEFAULT 'login',
    status ENUM('sent', 'verified', 'expired', 'failed') DEFAULT 'sent',
    attempts INT DEFAULT 0,
    max_attempts INT DEFAULT 3,
    expires_at TIMESTAMP NOT NULL,
    verified_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    INDEX idx_aadhaar_otp (aadhaar_number),
    INDEX idx_otp_status (status),
    INDEX idx_expires (expires_at)
);
```

## Sample Data

### Departments
```sql
INSERT INTO departments (name, code, description, head_office_location) VALUES
('Ministry of Electronics and Information Technology', 'MEITY', 'Digital India initiatives and IT governance', 'New Delhi'),
('Department of Posts', 'DOP', 'Postal services and financial inclusion', 'New Delhi'),
('Unique Identification Authority of India', 'UIDAI', 'Aadhaar services and identity management', 'New Delhi'),
('Income Tax Department', 'ITD', 'Tax collection and compliance', 'New Delhi');
```

### Document Types
```sql
INSERT INTO document_types (name, code, description, issuing_authority, validity_years) VALUES
('Aadhaar Card', 'AADHAAR', 'Unique Identity Document', 'UIDAI', NULL),
('PAN Card', 'PAN', 'Permanent Account Number', 'Income Tax Department', NULL),
('Voter ID Card', 'VOTERID', 'Electoral Identity Card', 'Election Commission of India', NULL),
('Driving License', 'DL', 'Motor Vehicle Driving License', 'Regional Transport Office', 20),
('Ration Card', 'RATION', 'Public Distribution System Card', 'Food & Civil Supplies Department', 5);
```

### Sample Users (10 Citizens)
```sql
INSERT INTO users (aadhaar_number, name, father_name, date_of_birth, gender, phone, email, user_type) VALUES
('123456789012', 'Rajesh Kumar Singh', 'Ram Kumar Singh', '1985-08-15', 'Male', '798980722', 'uselessac17@gmail.com', 'citizen'),
('234567890123', 'Priya Sharma Gupta', 'Suresh Sharma', '1990-03-22', 'Female', '798980722', 'uselessac17@gmail.com', 'citizen'),
('345678901234', 'Amit Singh Rajput', 'Rajendra Singh', '1987-12-08', 'Male', '798980722', 'uselessac17@gmail.com', 'citizen'),
('456789012345', 'Sunita Devi Kumari', 'Ramesh Kumar', '1983-07-14', 'Female', '798980722', 'uselessac17@gmail.com', 'citizen'),
('567890123456', 'Vikram Patel Shah', 'Mahesh Patel', '1992-11-19', 'Male', '798980722', 'uselessac17@gmail.com', 'citizen'),
('678901234567', 'Anita Verma Joshi', 'Prakash Verma', '1988-05-30', 'Female', '798980722', 'uselessac17@gmail.com', 'citizen'),
('789012345678', 'Rohit Agarwal Bansal', 'Sunil Agarwal', '1991-09-12', 'Male', '798980722', 'uselessac17@gmail.com', 'citizen'),
('890123456789', 'Kavita Mishra Tiwari', 'Ashok Mishra', '1986-01-25', 'Female', '798980722', 'uselessac17@gmail.com', 'citizen'),
('901234567890', 'Deepak Yadav Kumar', 'Ravi Yadav', '1989-04-18', 'Male', '798980722', 'uselessac17@gmail.com', 'citizen'),
('012345678901', 'Meera Jain Agarwal', 'Vinod Jain', '1993-10-07', 'Female', '798980722', 'uselessac17@gmail.com', 'citizen');
```

### Sample Government Employees (4 Officers)
```sql
INSERT INTO users (aadhaar_number, name, father_name, date_of_birth, gender, phone, email, user_type) VALUES
('111222333444', 'Dr. Rajesh Kumar Sharma', 'Late Shri Ram Sharma', '1975-06-15', 'Male', '798980722', 'uselessac17@gmail.com', 'government'),
('222333444555', 'Smt. Priya Singh Chauhan', 'Shri Vikram Singh', '1980-03-20', 'Female', '798980722', 'uselessac17@gmail.com', 'government'),
('333444555666', 'Shri Amit Kumar Gupta', 'Shri Suresh Gupta', '1978-11-10', 'Male', '798980722', 'uselessac17@gmail.com', 'government'),
('444555666777', 'Dr. Sunita Verma Joshi', 'Late Shri Prakash Verma', '1982-08-25', 'Female', '798980722', 'uselessac17@gmail.com', 'government');

INSERT INTO government_employees (user_id, employee_id, department_id, designation, office_location, joining_date) VALUES
(11, 'MEITY001', 1, 'Joint Secretary', 'Electronics Niketan, New Delhi', '2010-07-01'),
(12, 'DOP002', 2, 'Deputy Director General', 'Dak Bhawan, New Delhi', '2012-04-15'),
(13, 'UIDAI003', 3, 'Assistant Director General', 'UIDAI Headquarters, New Delhi', '2015-01-20'),
(14, 'ITD004', 4, 'Commissioner of Income Tax', 'Aaykar Bhawan, New Delhi', '2008-09-10');
```

## Database Indexes and Performance Optimization

### Primary Indexes
- All tables have AUTO_INCREMENT primary keys
- Unique constraints on critical fields (aadhaar_number, document_number, etc.)

### Secondary Indexes
- User lookup by Aadhaar number
- Document searches by user and type
- Change request tracking by status and user
- OTP verification by Aadhaar and expiry

### Performance Considerations
- Partitioning large tables by date ranges
- Regular cleanup of expired OTP records
- Archival strategy for old change requests
- Connection pooling for high concurrency

## Security Features

### Data Protection
- Sensitive fields marked in document_fields table
- Audit trail for all changes
- Role-based access control
- Encrypted storage for sensitive data

### Access Control
- Government employees have elevated privileges
- Citizens can only access their own data
- Admin roles for system management
- API rate limiting and authentication

## Backup and Recovery
- Daily automated backups
- Point-in-time recovery capability
- Disaster recovery procedures
- Data retention policies

This schema provides a robust, scalable, and secure foundation for the SevaPortal document management system.
