import { mysqlTable, varchar, int, text, date, timestamp, boolean, mysqlEnum, uniqueIndex, index } from "drizzle-orm/mysql-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Users table - Master user registry
export const users = mysqlTable("users", {
  id: int("id").primaryKey().autoincrement(),
  aadhaarNumber: varchar("aadhaar_number", { length: 12 }).notNull().unique(),
  name: varchar("name", { length: 255 }).notNull(),
  fatherName: varchar("father_name", { length: 255 }),
  dateOfBirth: date("date_of_birth").notNull(),
  gender: mysqlEnum("gender", ["Male", "Female", "Other"]).notNull(),
  phone: varchar("phone", { length: 15 }).notNull(),
  email: varchar("email", { length: 255 }).notNull(),
  userType: mysqlEnum("user_type", ["citizen", "government"]).notNull().default("citizen"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow(),
}, (table) => ({
  aadhaarIdx: index("idx_aadhaar").on(table.aadhaarNumber),
  emailIdx: index("idx_email").on(table.email),
  userTypeIdx: index("idx_user_type").on(table.userType),
}));

// Addresses table - Normalized address storage
export const addresses = mysqlTable("addresses", {
  id: int("id").primaryKey().autoincrement(),
  userId: int("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  addressType: mysqlEnum("address_type", ["permanent", "current", "office"]).notNull().default("permanent"),
  houseNumber: varchar("house_number", { length: 50 }),
  street: varchar("street", { length: 255 }),
  locality: varchar("locality", { length: 255 }),
  city: varchar("city", { length: 100 }).notNull(),
  district: varchar("district", { length: 100 }),
  state: varchar("state", { length: 100 }).notNull(),
  pincode: varchar("pincode", { length: 6 }).notNull(),
  country: varchar("country", { length: 50 }).default("India"),
  isPrimary: boolean("is_primary").default(false),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  userAddressIdx: index("idx_user_address").on(table.userId, table.addressType),
  pincodeIdx: index("idx_pincode").on(table.pincode),
}));

// Departments table - Government departments
export const departments = mysqlTable("departments", {
  id: int("id").primaryKey().autoincrement(),
  name: varchar("name", { length: 255 }).notNull().unique(),
  code: varchar("code", { length: 10 }).notNull().unique(),
  description: text("description"),
  headOfficeLocation: varchar("head_office_location", { length: 255 }),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Government employees table
export const governmentEmployees = mysqlTable("government_employees", {
  id: int("id").primaryKey().autoincrement(),
  userId: int("user_id").notNull().unique().references(() => users.id, { onDelete: "cascade" }),
  employeeId: varchar("employee_id", { length: 20 }).notNull().unique(),
  departmentId: int("department_id").notNull().references(() => departments.id),
  designation: varchar("designation", { length: 100 }).notNull(),
  officeLocation: varchar("office_location", { length: 255 }),
  reportingManagerId: int("reporting_manager_id"),
  joiningDate: date("joining_date").notNull(),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  employeeIdIdx: index("idx_employee_id").on(table.employeeId),
  departmentIdx: index("idx_department").on(table.departmentId),
}));

// Document types table
export const documentTypes = mysqlTable("document_types", {
  id: int("id").primaryKey().autoincrement(),
  name: varchar("name", { length: 100 }).notNull().unique(),
  code: varchar("code", { length: 20 }).notNull().unique(),
  description: text("description"),
  issuingAuthority: varchar("issuing_authority", { length: 255 }),
  validityYears: int("validity_years"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Documents table - All user documents
export const documents = mysqlTable("documents", {
  id: int("id").primaryKey().autoincrement(),
  userId: int("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  documentTypeId: int("document_type_id").notNull().references(() => documentTypes.id),
  documentNumber: varchar("document_number", { length: 50 }).notNull(),
  issueDate: date("issue_date"),
  expiryDate: date("expiry_date"),
  issuingAuthority: varchar("issuing_authority", { length: 255 }),
  status: mysqlEnum("status", ["active", "expired", "cancelled", "suspended"]).default("active"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow(),
}, (table) => ({
  userDocumentUnique: uniqueIndex("unique_user_document").on(table.userId, table.documentTypeId),
  documentNumberIdx: index("idx_document_number").on(table.documentNumber),
  userDocumentsIdx: index("idx_user_documents").on(table.userId),
}));

// Document fields table - Dynamic document fields
export const documentFields = mysqlTable("document_fields", {
  id: int("id").primaryKey().autoincrement(),
  documentId: int("document_id").notNull().references(() => documents.id, { onDelete: "cascade" }),
  fieldName: varchar("field_name", { length: 100 }).notNull(),
  fieldValue: text("field_value"),
  fieldType: mysqlEnum("field_type", ["text", "number", "date", "boolean", "json"]).default("text"),
  isSensitive: boolean("is_sensitive").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow(),
}, (table) => ({
  documentFieldUnique: uniqueIndex("unique_document_field").on(table.documentId, table.fieldName),
  fieldNameIdx: index("idx_field_name").on(table.fieldName),
}));

// Change requests table
export const changeRequests = mysqlTable("change_requests", {
  id: int("id").primaryKey().autoincrement(),
  referenceNumber: varchar("reference_number", { length: 20 }).notNull().unique(),
  userId: int("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  documentId: int("document_id").notNull().references(() => documents.id, { onDelete: "cascade" }),
  fieldName: varchar("field_name", { length: 100 }).notNull(),
  currentValue: text("current_value"),
  requestedValue: text("requested_value").notNull(),
  changeType: mysqlEnum("change_type", ["minor", "major"]).notNull(),
  reason: text("reason"),
  status: mysqlEnum("status", ["pending", "under_review", "approved", "rejected", "cancelled"]).default("pending"),
  priority: mysqlEnum("priority", ["low", "medium", "high", "urgent"]).default("medium"),
  submittedAt: timestamp("submitted_at").defaultNow(),
  reviewedAt: timestamp("reviewed_at"),
  reviewedBy: int("reviewed_by").references(() => governmentEmployees.id),
  reviewerComments: text("reviewer_comments"),
}, (table) => ({
  referenceIdx: index("idx_reference").on(table.referenceNumber),
  statusIdx: index("idx_status").on(table.status),
  userRequestsIdx: index("idx_user_requests").on(table.userId),
}));

// Supporting documents table
export const supportingDocuments = mysqlTable("supporting_documents", {
  id: int("id").primaryKey().autoincrement(),
  changeRequestId: int("change_request_id").notNull().references(() => changeRequests.id, { onDelete: "cascade" }),
  fileName: varchar("file_name", { length: 255 }).notNull(),
  filePath: varchar("file_path", { length: 500 }).notNull(),
  fileType: varchar("file_type", { length: 50 }),
  fileSize: int("file_size"),
  uploadedAt: timestamp("uploaded_at").defaultNow(),
}, (table) => ({
  changeRequestIdx: index("idx_change_request").on(table.changeRequestId),
}));

// Field change history table - Audit trail
export const fieldChangeHistory = mysqlTable("field_change_history", {
  id: int("id").primaryKey().autoincrement(),
  userId: int("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  documentId: int("document_id").notNull().references(() => documents.id, { onDelete: "cascade" }),
  fieldName: varchar("field_name", { length: 100 }).notNull(),
  oldValue: text("old_value"),
  newValue: text("new_value"),
  changeType: mysqlEnum("change_type", ["minor", "major"]).notNull(),
  changedBy: int("changed_by").notNull().references(() => governmentEmployees.id),
  changeReason: text("change_reason"),
  changedAt: timestamp("changed_at").defaultNow(),
}, (table) => ({
  userHistoryIdx: index("idx_user_history").on(table.userId),
  documentHistoryIdx: index("idx_document_history").on(table.documentId),
  fieldHistoryIdx: index("idx_field_history").on(table.fieldName),
}));

// Field change limits table
export const fieldChangeLimits = mysqlTable("field_change_limits", {
  id: int("id").primaryKey().autoincrement(),
  documentTypeId: int("document_type_id").notNull().references(() => documentTypes.id),
  fieldName: varchar("field_name", { length: 100 }).notNull(),
  maxMinorChanges: int("max_minor_changes").default(3),
  maxMajorChanges: int("max_major_changes").default(1),
  resetPeriodMonths: int("reset_period_months").default(12),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  fieldLimitUnique: uniqueIndex("unique_field_limit").on(table.documentTypeId, table.fieldName),
}));

// OTP logs table
export const otpLogs = mysqlTable("otp_logs", {
  id: int("id").primaryKey().autoincrement(),
  aadhaarNumber: varchar("aadhaar_number", { length: 12 }).notNull(),
  otpCode: varchar("otp_code", { length: 6 }).notNull(),
  phoneNumber: varchar("phone_number", { length: 15 }).notNull(),
  email: varchar("email", { length: 255 }).notNull(),
  purpose: mysqlEnum("purpose", ["login", "document_change", "profile_update"]).default("login"),
  status: mysqlEnum("status", ["sent", "verified", "expired", "failed"]).default("sent"),
  attempts: int("attempts").default(0),
  maxAttempts: int("max_attempts").default(3),
  expiresAt: timestamp("expires_at").notNull(),
  verifiedAt: timestamp("verified_at"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  aadhaarOtpIdx: index("idx_aadhaar_otp").on(table.aadhaarNumber),
  otpStatusIdx: index("idx_otp_status").on(table.status),
  expiresIdx: index("idx_expires").on(table.expiresAt),
}));

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAddressSchema = createInsertSchema(addresses).omit({
  id: true,
  createdAt: true,
});

export const insertDepartmentSchema = createInsertSchema(departments).omit({
  id: true,
  createdAt: true,
});

export const insertGovernmentEmployeeSchema = createInsertSchema(governmentEmployees).omit({
  id: true,
  createdAt: true,
});

export const insertDocumentTypeSchema = createInsertSchema(documentTypes).omit({
  id: true,
  createdAt: true,
});

export const insertDocumentSchema = createInsertSchema(documents).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertDocumentFieldSchema = createInsertSchema(documentFields).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertChangeRequestSchema = createInsertSchema(changeRequests).omit({
  id: true,
  submittedAt: true,
  reviewedAt: true,
});

export const insertOtpLogSchema = createInsertSchema(otpLogs).omit({
  id: true,
  createdAt: true,
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type Address = typeof addresses.$inferSelect;
export type InsertAddress = z.infer<typeof insertAddressSchema>;

export type Department = typeof departments.$inferSelect;
export type InsertDepartment = z.infer<typeof insertDepartmentSchema>;

export type GovernmentEmployee = typeof governmentEmployees.$inferSelect;
export type InsertGovernmentEmployee = z.infer<typeof insertGovernmentEmployeeSchema>;

export type DocumentType = typeof documentTypes.$inferSelect;
export type InsertDocumentType = z.infer<typeof insertDocumentTypeSchema>;

export type Document = typeof documents.$inferSelect;
export type InsertDocument = z.infer<typeof insertDocumentSchema>;

export type DocumentField = typeof documentFields.$inferSelect;
export type InsertDocumentField = z.infer<typeof insertDocumentFieldSchema>;

export type ChangeRequest = typeof changeRequests.$inferSelect;
export type InsertChangeRequest = z.infer<typeof insertChangeRequestSchema>;

export type OtpLog = typeof otpLogs.$inferSelect;
export type InsertOtpLog = z.infer<typeof insertOtpLogSchema>;

// Auth schemas
export const aadhaarLoginSchema = z.object({
  aadhaarNumber: z.string().length(12, "Aadhaar number must be exactly 12 digits"),
});

export const verifyOtpSchema = z.object({
  aadhaarNumber: z.string().length(12, "Aadhaar number must be exactly 12 digits"),
  otp: z.string().length(6, "OTP must be exactly 6 digits"),
});

export type AadhaarLogin = z.infer<typeof aadhaarLoginSchema>;
export type VerifyOtp = z.infer<typeof verifyOtpSchema>;
