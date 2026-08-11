CREATE DATABASE IF NOT EXISTS hrms_db;
USE hrms_db;
CREATE TABLE IF NOT EXISTS users(
 id INT AUTO_INCREMENT PRIMARY KEY,name VARCHAR(150) NOT NULL,
 email VARCHAR(150) UNIQUE NOT NULL,password_hash VARCHAR(255) NOT NULL,
 role ENUM('admin','hr','employee') NOT NULL,employee_id INT NULL,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS employees(
 id INT AUTO_INCREMENT PRIMARY KEY,employee_code VARCHAR(40) UNIQUE NOT NULL,
 full_name VARCHAR(150) NOT NULL,email VARCHAR(150) UNIQUE NOT NULL,phone VARCHAR(30),
 dob DATE,gender VARCHAR(30),address TEXT,designation VARCHAR(100),department VARCHAR(100),
 joining_date DATE,bank_name VARCHAR(120),account_number VARCHAR(100),ifsc VARCHAR(30),
 pf_number VARCHAR(100),
 status ENUM('documents_pending','verification_pending','approval_pending','approved','rejected') DEFAULT 'documents_pending',
 rejection_reason TEXT,created_by INT NULL,created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(created_by) REFERENCES users(id) ON DELETE SET NULL);
ALTER TABLE users ADD CONSTRAINT fk_user_employee FOREIGN KEY(employee_id) REFERENCES employees(id) ON DELETE SET NULL;
CREATE TABLE IF NOT EXISTS documents(
 id INT AUTO_INCREMENT PRIMARY KEY,employee_id INT NOT NULL,document_type VARCHAR(100) NOT NULL,
 original_name VARCHAR(255) NOT NULL,stored_name VARCHAR(255) NOT NULL,
 status ENUM('pending','verified','rejected') DEFAULT 'pending',rejection_reason TEXT,
 uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,verified_by INT NULL,verified_at TIMESTAMP NULL,
 FOREIGN KEY(employee_id) REFERENCES employees(id) ON DELETE CASCADE,
 FOREIGN KEY(verified_by) REFERENCES users(id) ON DELETE SET NULL);
CREATE TABLE IF NOT EXISTS approvals(
 id INT AUTO_INCREMENT PRIMARY KEY,employee_id INT NOT NULL,
 action ENUM('approved','rejected') NOT NULL,remarks TEXT,acted_by INT NOT NULL,
 acted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(employee_id) REFERENCES employees(id) ON DELETE CASCADE,
 FOREIGN KEY(acted_by) REFERENCES users(id) ON DELETE CASCADE);