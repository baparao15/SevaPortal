-- SevaPortal MySQL Database Setup Script
-- Run this script to create the database and all required tables

-- Create database
CREATE DATABASE IF NOT EXISTS sevaportal;
USE sevaportal;

-- Drop existing tables if they exist (in reverse dependency order)
DROP TABLE IF EXISTS field_change_history;
DROP TABLE IF EXISTS supporting_documents;
DROP TABLE IF EXISTS change_requests;
DROP TABLE IF EXISTS document_fields;
DROP TABLE IF EXISTS documents;
DROP TABLE IF EXISTS field_change_limits;
DROP TABLE IF EXISTS document_types;
DROP TABLE IF EXISTS government_employees;
DROP TABLE IF EXISTS addresses;
DROP TABLE IF EXISTS otp_logs;
DROP TABLE IF EXISTS departments;
DROP TABLE IF EXISTS users;

-- Create users table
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

-- Create departments table
CREATE TABLE departments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL UNIQUE,
    code VARCHAR(10) NOT NULL UNIQUE,
    description TEXT,
    head_office_location VARCHAR(255),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create addresses table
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

-- Create government_employees table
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
    INDEX idx_employee_id (employee_id),
    INDEX idx_department (department_id)
);

-- Create document_types table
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

-- Create documents table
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

-- Create document_fields table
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

-- Create change_requests table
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

-- Create supporting_documents table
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

-- Create field_change_history table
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

-- Create field_change_limits table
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

-- Create otp_logs table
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

-- Insert sample data

-- Insert departments
INSERT INTO departments (name, code, description, head_office_location) VALUES
('Ministry of Electronics and Information Technology', 'MEITY', 'Digital India initiatives and IT governance', 'New Delhi'),
('Department of Posts', 'DOP', 'Postal services and financial inclusion', 'New Delhi'),
('Unique Identification Authority of India', 'UIDAI', 'Aadhaar services and identity management', 'New Delhi'),
('Income Tax Department', 'ITD', 'Tax collection and compliance', 'New Delhi');

-- Insert document types
INSERT INTO document_types (name, code, description, issuing_authority, validity_years) VALUES
('Aadhaar Card', 'AADHAAR', 'Unique Identity Document', 'UIDAI', NULL),
('PAN Card', 'PAN', 'Permanent Account Number', 'Income Tax Department', NULL),
('Voter ID Card', 'VOTERID', 'Electoral Identity Card', 'Election Commission of India', NULL),
('Driving License', 'DL', 'Motor Vehicle Driving License', 'Regional Transport Office', 20),
('Ration Card', 'RATION', 'Public Distribution System Card', 'Food & Civil Supplies Department', 5);

-- Insert sample users (10 citizens)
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

-- Insert government employees (4 officers)
INSERT INTO users (aadhaar_number, name, father_name, date_of_birth, gender, phone, email, user_type) VALUES
('111222333444', 'Dr. Rajesh Kumar Sharma', 'Late Shri Ram Sharma', '1975-06-15', 'Male', '798980722', 'uselessac17@gmail.com', 'government'),
('222333444555', 'Smt. Priya Singh Chauhan', 'Shri Vikram Singh', '1980-03-20', 'Female', '798980722', 'uselessac17@gmail.com', 'government'),
('333444555666', 'Shri Amit Kumar Gupta', 'Shri Suresh Gupta', '1978-11-10', 'Male', '798980722', 'uselessac17@gmail.com', 'government'),
('444555666777', 'Dr. Sunita Verma Joshi', 'Late Shri Prakash Verma', '1982-08-25', 'Female', '798980722', 'uselessac17@gmail.com', 'government');

-- Insert government employee details
INSERT INTO government_employees (user_id, employee_id, department_id, designation, office_location, joining_date) VALUES
(11, 'MEITY001', 1, 'Joint Secretary', 'Electronics Niketan, New Delhi', '2010-07-01'),
(12, 'DOP002', 2, 'Deputy Director General', 'Dak Bhawan, New Delhi', '2012-04-15'),
(13, 'UIDAI003', 3, 'Assistant Director General', 'UIDAI Headquarters, New Delhi', '2015-01-20'),
(14, 'ITD004', 4, 'Commissioner of Income Tax', 'Aaykar Bhawan, New Delhi', '2008-09-10');

-- Insert sample addresses for first few users
INSERT INTO addresses (user_id, address_type, house_number, street, locality, city, district, state, pincode, is_primary) VALUES
(1, 'permanent', '123', 'MG Road', 'Central Delhi', 'Delhi', 'New Delhi', 'Delhi', '110001', TRUE),
(2, 'permanent', '456', 'Sector 15', 'DLF Phase 1', 'Gurgaon', 'Gurgaon', 'Haryana', '122001', TRUE),
(3, 'permanent', '789', 'Park Street', 'Central Kolkata', 'Kolkata', 'Kolkata', 'West Bengal', '700016', TRUE),
(4, 'permanent', '321', 'Civil Lines', 'Civil Lines', 'Jaipur', 'Jaipur', 'Rajasthan', '302006', TRUE),
(5, 'permanent', '654', 'Banjara Hills', 'Banjara Hills', 'Hyderabad', 'Hyderabad', 'Telangana', '500034', TRUE);

-- Insert sample documents for first user (Rajesh Kumar Singh)
INSERT INTO documents (user_id, document_type_id, document_number, issue_date, issuing_authority) VALUES
(1, 1, '123456789012', '2020-01-10', 'UIDAI'),
(1, 2, 'ABCDE1234F', '2018-03-15', 'Income Tax Department'),
(1, 3, 'ABC1234567', '2019-05-20', 'Election Commission of India'),
(1, 4, 'DL1420110012345', '2020-12-20', 'Delhi RTO'),
(1, 5, 'RC123456789', '2021-04-10', 'Delhi Food & Civil Supplies');

-- Insert document fields for Aadhaar (document_id = 1)
INSERT INTO document_fields (document_id, field_name, field_value, field_type) VALUES
(1, 'name', 'Rajesh Kumar Singh', 'text'),
(1, 'father_name', 'Ram Kumar Singh', 'text'),
(1, 'date_of_birth', '1985-08-15', 'date'),
(1, 'gender', 'Male', 'text'),
(1, 'address', '123, MG Road, Central Delhi, Delhi - 110001', 'text'),
(1, 'phone', '798980722', 'text'),
(1, 'email', 'uselessac17@gmail.com', 'text');

-- Insert field change limits
INSERT INTO field_change_limits (document_type_id, field_name, max_minor_changes, max_major_changes, reset_period_months) VALUES
(1, 'address', 3, 1, 12),
(1, 'phone', 5, 2, 12),
(1, 'email', 5, 2, 12),
(2, 'address', 2, 1, 12),
(3, 'address', 2, 1, 12),
(4, 'address', 3, 1, 12),
(5, 'address', 2, 1, 12);

-- Display success message
SELECT 'SevaPortal MySQL database setup completed successfully!' as Status;
SELECT COUNT(*) as 'Total Users' FROM users;
SELECT COUNT(*) as 'Total Departments' FROM departments;
SELECT COUNT(*) as 'Total Document Types' FROM document_types;
SELECT COUNT(*) as 'Total Government Employees' FROM government_employees;
