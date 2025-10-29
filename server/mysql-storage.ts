import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import { eq, and, sql } from "drizzle-orm";
import {
  users,
  addresses,
  departments,
  governmentEmployees,
  documentTypes,
  documents,
  documentFields,
  changeRequests,
  supportingDocuments,
  fieldChangeHistory,
  otpLogs,
  type User,
  type InsertUser,
  type GovernmentEmployee,
  type InsertGovernmentEmployee,
  type Department,
  type InsertDepartment,
  type DocumentType,
  type InsertDocumentType,
  type Document,
  type InsertDocument,
  type Address,
  type InsertAddress,
  type ChangeRequest,
  type InsertChangeRequest,
  type OtpLog,
  type InsertOtpLog,
} from "../shared/mysql-schema";

// Database connection
const connection = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: parseInt(process.env.DB_PORT || "3306"),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "21161",
  database: process.env.DB_NAME || "sevaportal",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

export const db = drizzle(connection);

export interface IStorage {
  // User management
  getUser(id: number): Promise<User | undefined>;
  getUserByAadhaar(aadhaarNumber: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Government employee management
  getGovernmentEmployee(id: number): Promise<GovernmentEmployee | undefined>;
  getGovernmentEmployeeByUserId(userId: number): Promise<GovernmentEmployee | undefined>;
  createGovernmentEmployee(employee: InsertGovernmentEmployee): Promise<GovernmentEmployee>;
  
  // Department management
  getDepartment(id: number): Promise<Department | undefined>;
  createDepartment(department: InsertDepartment): Promise<Department>;
  
  // Document type management
  getDocumentType(id: number): Promise<DocumentType | undefined>;
  getDocumentTypeByCode(code: string): Promise<DocumentType | undefined>;
  createDocumentType(docType: InsertDocumentType): Promise<DocumentType>;
  
  // Document management
  getDocument(id: number): Promise<Document | undefined>;
  getDocumentsByUserId(userId: number): Promise<Document[]>;
  createDocument(document: InsertDocument): Promise<Document>;
  
  // Address management
  getAddressesByUserId(userId: number): Promise<Address[]>;
  createAddress(address: InsertAddress): Promise<Address>;
  
  // Change request management
  getChangeRequest(id: number): Promise<ChangeRequest | undefined>;
  getChangeRequestsByUserId(userId: number): Promise<ChangeRequest[]>;
  createChangeRequest(request: InsertChangeRequest): Promise<ChangeRequest>;
  
  // OTP management
  createOtpLog(otpLog: InsertOtpLog): Promise<OtpLog>;
  getActiveOtp(aadhaarNumber: string): Promise<OtpLog | undefined>;
  updateOtpStatus(id: number, status: string, verifiedAt?: Date): Promise<void>;
  
  // Enhanced document and change request methods
  getDocumentFieldValue(documentId: number, fieldName: string): Promise<string | undefined>;
  updateDocumentField(documentId: number, fieldName: string, newValue: string): Promise<void>;
  createSupportingDocument(supportingDoc: any): Promise<any>;
  getSupportingDocumentsByRequestId(requestId: number): Promise<any[]>;
  getAllChangeRequests(): Promise<ChangeRequest[]>;
  getChangeRequestsByStatus(status: string): Promise<ChangeRequest[]>;
  updateChangeRequest(id: number, updates: any): Promise<void>;
  createFieldChangeHistory(history: any): Promise<any>;
  getChangeRequestHistoryByUserId(userId: number, limit?: number): Promise<any[]>;
  getAllChangeRequestHistory(): Promise<any[]>;
  getDashboardStats(): Promise<any>;
}

export class MySQLStorage implements IStorage {
  private initialized = false;

  constructor() {
    this.initializeData();
  }

  private async initializeData() {
    if (this.initialized) return;
    
    try {
      // Create departments first
      const existingDept = await this.getDepartmentByCode("MEITY");
      if (!existingDept) {
        await this.createDepartment({
          name: "Ministry of Electronics and Information Technology",
          code: "MEITY",
          description: "Digital India initiatives and IT governance",
          headOfficeLocation: "New Delhi",
        });

        await this.createDepartment({
          name: "Department of Posts",
          code: "DOP", 
          description: "Postal services and financial inclusion",
          headOfficeLocation: "New Delhi",
        });

        await this.createDepartment({
          name: "Unique Identification Authority of India",
          code: "UIDAI",
          description: "Aadhaar services and identity management", 
          headOfficeLocation: "New Delhi",
        });

        await this.createDepartment({
          name: "Income Tax Department",
          code: "ITD",
          description: "Tax collection and compliance",
          headOfficeLocation: "New Delhi",
        });
      }

      // Create document types
      const existingDocType = await this.getDocumentTypeByCode("AADHAAR");
      if (!existingDocType) {
        await this.createDocumentType({
          name: "Aadhaar Card",
          code: "AADHAAR",
          description: "Unique Identity Document",
          issuingAuthority: "UIDAI",
        });

        await this.createDocumentType({
          name: "PAN Card", 
          code: "PAN",
          description: "Permanent Account Number",
          issuingAuthority: "Income Tax Department",
        });

        await this.createDocumentType({
          name: "Voter ID Card",
          code: "VOTERID", 
          description: "Electoral Identity Card",
          issuingAuthority: "Election Commission of India",
        });

        await this.createDocumentType({
          name: "Driving License",
          code: "DL",
          description: "Motor Vehicle Driving License",
          issuingAuthority: "Regional Transport Office",
          validityYears: 20,
        });

        await this.createDocumentType({
          name: "Ration Card",
          code: "RATION",
          description: "Public Distribution System Card", 
          issuingAuthority: "Food & Civil Supplies Department",
          validityYears: 5,
        });
      }

      // Create sample users (10 citizens)
      const existingUser = await this.getUserByAadhaar("123456789012");
      if (!existingUser) {
        const citizenUsers = [
          { aadhaar: "123456789012", name: "Rajesh Kumar Singh", father: "Ram Kumar Singh", dob: "1985-08-15", gender: "Male" as const },
          { aadhaar: "234567890123", name: "Priya Sharma Gupta", father: "Suresh Sharma", dob: "1990-03-22", gender: "Female" as const },
          { aadhaar: "345678901234", name: "Amit Singh Rajput", father: "Rajendra Singh", dob: "1987-12-08", gender: "Male" as const },
          { aadhaar: "456789012345", name: "Sunita Devi Kumari", father: "Ramesh Kumar", dob: "1983-07-14", gender: "Female" as const },
          { aadhaar: "567890123456", name: "Vikram Patel Shah", father: "Mahesh Patel", dob: "1992-11-19", gender: "Male" as const },
          { aadhaar: "678901234567", name: "Anita Verma Joshi", father: "Prakash Verma", dob: "1988-05-30", gender: "Female" as const },
          { aadhaar: "789012345678", name: "Rohit Agarwal Bansal", father: "Sunil Agarwal", dob: "1991-09-12", gender: "Male" as const },
          { aadhaar: "890123456789", name: "Kavita Mishra Tiwari", father: "Ashok Mishra", dob: "1986-01-25", gender: "Female" as const },
          { aadhaar: "901234567890", name: "Deepak Yadav Kumar", father: "Ravi Yadav", dob: "1989-04-18", gender: "Male" as const },
          { aadhaar: "012345678901", name: "Meera Jain Agarwal", father: "Vinod Jain", dob: "1993-10-07", gender: "Female" as const },
        ];

        for (const userData of citizenUsers) {
          await this.createUser({
            aadhaarNumber: userData.aadhaar,
            name: userData.name,
            fatherName: userData.father,
            dateOfBirth: new Date(userData.dob),
            gender: userData.gender,
            phone: "9876543210",
            email: "rajesh.kumar@example.com",
            userType: "citizen",
          });
        }

        // Create government employees (4 officers)
        const govUsers = [
          { aadhaar: "111222333444", name: "Dr. Rajesh Kumar Sharma", father: "Late Shri Ram Sharma", dob: "1975-06-15", gender: "Male" as const, empId: "MEITY001", dept: 1, designation: "Joint Secretary", phone: "9111222333", email: "rajesh.sharma@gov.in" },
          { aadhaar: "222333444555", name: "Smt. Priya Singh Chauhan", father: "Shri Vikram Singh", dob: "1980-03-20", gender: "Female" as const, empId: "DOP002", dept: 2, designation: "Deputy Director General", phone: "9222333444", email: "priya.chauhan@gov.in" },
          { aadhaar: "333444555666", name: "Shri Amit Kumar Gupta", father: "Shri Suresh Gupta", dob: "1978-11-10", gender: "Male" as const, empId: "UIDAI003", dept: 3, designation: "Assistant Director General", phone: "9333444555", email: "amit.gupta@gov.in" },
          { aadhaar: "444555666777", name: "Dr. Sunita Verma Joshi", father: "Late Shri Prakash Verma", dob: "1982-08-25", gender: "Female" as const, empId: "ITD004", dept: 4, designation: "Commissioner of Income Tax", phone: "9444555666", email: "sunita.joshi@gov.in" },
        ];

        for (const govData of govUsers) {
          const user = await this.createUser({
            aadhaarNumber: govData.aadhaar,
            name: govData.name,
            fatherName: govData.father,
            dateOfBirth: new Date(govData.dob),
            gender: govData.gender,
            phone: govData.phone,
            email: govData.email,
            userType: "government",
          });

          await this.createGovernmentEmployee({
            userId: user.id,
            employeeId: govData.empId,
            departmentId: govData.dept,
            designation: govData.designation,
            officeLocation: "New Delhi",
            joiningDate: new Date("2015-01-01"),
          });
        }
      }

      this.initialized = true;
    } catch (error) {
      console.error("Error initializing MySQL data:", error);
    }
  }

  // User methods
  async getUser(id: number): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return result[0];
  }

  async getUserByAadhaar(aadhaarNumber: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.aadhaarNumber, aadhaarNumber)).limit(1);
    return result[0];
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const result = await db.insert(users).values(insertUser);
    const userId = result[0].insertId;
    return (await this.getUser(userId))!;
  }

  // Government employee methods
  async getGovernmentEmployee(id: number): Promise<GovernmentEmployee | undefined> {
    const result = await db.select().from(governmentEmployees).where(eq(governmentEmployees.id, id)).limit(1);
    return result[0];
  }

  async getGovernmentEmployeeByUserId(userId: number): Promise<GovernmentEmployee | undefined> {
    const result = await db.select().from(governmentEmployees).where(eq(governmentEmployees.userId, userId)).limit(1);
    return result[0];
  }

  async createGovernmentEmployee(employee: InsertGovernmentEmployee): Promise<GovernmentEmployee> {
    const result = await db.insert(governmentEmployees).values(employee);
    const employeeId = result[0].insertId;
    return (await this.getGovernmentEmployee(employeeId))!;
  }

  // Department methods
  async getDepartment(id: number): Promise<Department | undefined> {
    const result = await db.select().from(departments).where(eq(departments.id, id)).limit(1);
    return result[0];
  }

  async getDepartmentByCode(code: string): Promise<Department | undefined> {
    const result = await db.select().from(departments).where(eq(departments.code, code)).limit(1);
    return result[0];
  }

  async createDepartment(department: InsertDepartment): Promise<Department> {
    const result = await db.insert(departments).values(department);
    const deptId = result[0].insertId;
    return (await this.getDepartment(deptId))!;
  }

  // Document type methods
  async getDocumentType(id: number): Promise<DocumentType | undefined> {
    const result = await db.select().from(documentTypes).where(eq(documentTypes.id, id)).limit(1);
    return result[0];
  }

  async getDocumentTypeByCode(code: string): Promise<DocumentType | undefined> {
    const result = await db.select().from(documentTypes).where(eq(documentTypes.code, code)).limit(1);
    return result[0];
  }

  async createDocumentType(docType: InsertDocumentType): Promise<DocumentType> {
    const result = await db.insert(documentTypes).values(docType);
    const typeId = result[0].insertId;
    return (await this.getDocumentType(typeId))!;
  }

  // Document methods
  async getDocument(id: number): Promise<Document | undefined> {
    const result = await db.select().from(documents).where(eq(documents.id, id)).limit(1);
    return result[0];
  }

  async getDocumentsByUserId(userId: number): Promise<Document[]> {
    return await db.select({
      id: documents.id,
      userId: documents.userId,
      documentTypeId: documents.documentTypeId,
      documentNumber: documents.documentNumber,
      issueDate: documents.issueDate,
      expiryDate: documents.expiryDate,
      issuingAuthority: documents.issuingAuthority,
      status: documents.status,
      createdAt: documents.createdAt,
      updatedAt: documents.updatedAt,
      documentType: documentTypes.code,
    })
    .from(documents)
    .leftJoin(documentTypes, eq(documents.documentTypeId, documentTypes.id))
    .where(eq(documents.userId, userId));
  }

  async createDocument(document: InsertDocument): Promise<Document> {
    const result = await db.insert(documents).values(document);
    const docId = result[0].insertId;
    return (await this.getDocument(docId))!;
  }

  // Address methods
  async getAddressesByUserId(userId: number): Promise<Address[]> {
    return await db.select().from(addresses).where(eq(addresses.userId, userId));
  }

  async createAddress(address: InsertAddress): Promise<Address> {
    const result = await db.insert(addresses).values(address);
    const addressId = result[0].insertId;
    const newAddress = await db.select().from(addresses).where(eq(addresses.id, addressId)).limit(1);
    return newAddress[0];
  }

  // Change request methods
  async getChangeRequest(id: number): Promise<ChangeRequest | undefined> {
    const result = await db.select().from(changeRequests).where(eq(changeRequests.id, id)).limit(1);
    return result[0];
  }

  async getChangeRequestsByUserId(userId: number): Promise<ChangeRequest[]> {
    return await db.select().from(changeRequests).where(eq(changeRequests.userId, userId));
  }

  async createChangeRequest(request: InsertChangeRequest): Promise<ChangeRequest> {
    const result = await db.insert(changeRequests).values(request);
    const requestId = result[0].insertId;
    return (await this.getChangeRequest(requestId))!;
  }

  // OTP methods
  async createOtpLog(otpLog: InsertOtpLog): Promise<OtpLog> {
    const result = await db.insert(otpLogs).values(otpLog);
    const logId = result[0].insertId;
    const newLog = await db.select().from(otpLogs).where(eq(otpLogs.id, logId)).limit(1);
    return newLog[0];
  }

  async getActiveOtp(aadhaarNumber: string): Promise<OtpLog | undefined> {
    const result = await db.select()
      .from(otpLogs)
      .where(
        and(
          eq(otpLogs.aadhaarNumber, aadhaarNumber),
          eq(otpLogs.status, "sent")
        )
      )
      .orderBy(otpLogs.createdAt)
      .limit(1);
    return result[0];
  }

  async updateOtpStatus(id: number, status: string, verifiedAt?: Date): Promise<void> {
    const updateData: any = { status };
    if (verifiedAt) {
      updateData.verifiedAt = verifiedAt;
    }
    await db.update(otpLogs).set(updateData).where(eq(otpLogs.id, id));
  }

  // Enhanced document and change request methods
  async getDocumentFieldValue(documentId: number, fieldName: string): Promise<string | undefined> {
    const result = await db.select()
      .from(documentFields)
      .where(and(
        eq(documentFields.documentId, documentId),
        eq(documentFields.fieldName, fieldName)
      ))
      .limit(1);
    return result[0]?.fieldValue || undefined;
  }

  async updateDocumentField(documentId: number, fieldName: string, newValue: string): Promise<void> {
    const existing = await db.select()
      .from(documentFields)
      .where(and(
        eq(documentFields.documentId, documentId),
        eq(documentFields.fieldName, fieldName)
      ))
      .limit(1);

    if (existing.length > 0) {
      await db.update(documentFields)
        .set({ fieldValue: newValue })
        .where(and(
          eq(documentFields.documentId, documentId),
          eq(documentFields.fieldName, fieldName)
        ));
    } else {
      await db.insert(documentFields).values({
        documentId,
        fieldName,
        fieldValue: newValue,
        fieldType: 'text',
      });
    }
  }

  async createSupportingDocument(supportingDoc: any): Promise<any> {
    const result = await db.insert(supportingDocuments).values(supportingDoc);
    const docId = result[0].insertId;
    const newDoc = await db.select().from(supportingDocuments).where(eq(supportingDocuments.id, docId)).limit(1);
    return newDoc[0];
  }

  async getSupportingDocumentsByRequestId(requestId: number): Promise<any[]> {
    return await db.select().from(supportingDocuments).where(eq(supportingDocuments.changeRequestId, requestId));
  }

  async getAllChangeRequests(): Promise<ChangeRequest[]> {
    return await db.select({
      id: changeRequests.id,
      referenceNumber: changeRequests.referenceNumber,
      userId: changeRequests.userId,
      documentId: changeRequests.documentId,
      fieldName: changeRequests.fieldName,
      currentValue: changeRequests.currentValue,
      requestedValue: changeRequests.requestedValue,
      changeType: changeRequests.changeType,
      reason: changeRequests.reason,
      status: changeRequests.status,
      priority: changeRequests.priority,
      submittedAt: changeRequests.submittedAt,
      reviewedAt: changeRequests.reviewedAt,
      reviewedBy: changeRequests.reviewedBy,
      reviewerComments: changeRequests.reviewerComments,
      userName: users.name,
      userAadhaar: users.aadhaarNumber,
      documentType: documentTypes.code,
    })
    .from(changeRequests)
    .leftJoin(users, eq(changeRequests.userId, users.id))
    .leftJoin(documents, eq(changeRequests.documentId, documents.id))
    .leftJoin(documentTypes, eq(documents.documentTypeId, documentTypes.id))
    .orderBy(changeRequests.submittedAt);
  }

  async getChangeRequestsByStatus(status: string): Promise<ChangeRequest[]> {
    return await db.select({
      id: changeRequests.id,
      referenceNumber: changeRequests.referenceNumber,
      userId: changeRequests.userId,
      documentId: changeRequests.documentId,
      fieldName: changeRequests.fieldName,
      currentValue: changeRequests.currentValue,
      requestedValue: changeRequests.requestedValue,
      changeType: changeRequests.changeType,
      reason: changeRequests.reason,
      status: changeRequests.status,
      priority: changeRequests.priority,
      submittedAt: changeRequests.submittedAt,
      reviewedAt: changeRequests.reviewedAt,
      reviewedBy: changeRequests.reviewedBy,
      reviewerComments: changeRequests.reviewerComments,
      userName: users.name,
      userAadhaar: users.aadhaarNumber,
      documentType: documentTypes.code,
    })
    .from(changeRequests)
    .leftJoin(users, eq(changeRequests.userId, users.id))
    .leftJoin(documents, eq(changeRequests.documentId, documents.id))
    .leftJoin(documentTypes, eq(documents.documentTypeId, documentTypes.id))
    .where(eq(changeRequests.status, status as any))
    .orderBy(changeRequests.submittedAt);
  }

  async updateChangeRequest(id: number, updates: any): Promise<void> {
    await db.update(changeRequests).set(updates).where(eq(changeRequests.id, id));
  }

  async createFieldChangeHistory(history: any): Promise<any> {
    const result = await db.insert(fieldChangeHistory).values(history);
    const historyId = result[0].insertId;
    const newHistory = await db.select().from(fieldChangeHistory).where(eq(fieldChangeHistory.id, historyId)).limit(1);
    return newHistory[0];
  }

  async getChangeRequestHistoryByUserId(userId: number, limit?: number): Promise<any[]> {
    let query = db.select({
      id: changeRequests.id,
      referenceNumber: changeRequests.referenceNumber,
      documentType: documentTypes.code,
      fieldName: changeRequests.fieldName,
      currentValue: changeRequests.currentValue,
      requestedValue: changeRequests.requestedValue,
      reason: changeRequests.reason,
      status: changeRequests.status,
      submittedAt: changeRequests.submittedAt,
      reviewedAt: changeRequests.reviewedAt,
      reviewerComments: changeRequests.reviewerComments,
    })
    .from(changeRequests)
    .leftJoin(documents, eq(changeRequests.documentId, documents.id))
    .leftJoin(documentTypes, eq(documents.documentTypeId, documentTypes.id))
    .where(eq(changeRequests.userId, userId))
    .orderBy(changeRequests.submittedAt);

    if (limit) {
      query = query.limit(limit) as any;
    }

    return await query;
  }

  async getAllChangeRequestHistory(): Promise<any[]> {
    return await db.select({
      id: changeRequests.id,
      referenceNumber: changeRequests.referenceNumber,
      userId: changeRequests.userId,
      userName: users.name,
      userAadhaar: users.aadhaarNumber,
      documentType: documentTypes.code,
      fieldName: changeRequests.fieldName,
      currentValue: changeRequests.currentValue,
      requestedValue: changeRequests.requestedValue,
      reason: changeRequests.reason,
      status: changeRequests.status,
      submittedAt: changeRequests.submittedAt,
      reviewedAt: changeRequests.reviewedAt,
      reviewerComments: changeRequests.reviewerComments,
    })
    .from(changeRequests)
    .leftJoin(users, eq(changeRequests.userId, users.id))
    .leftJoin(documents, eq(changeRequests.documentId, documents.id))
    .leftJoin(documentTypes, eq(documents.documentTypeId, documentTypes.id))
    .orderBy(changeRequests.submittedAt);
  }

  async getDashboardStats(): Promise<any> {
    const today = new Date().toISOString().split('T')[0];
    
    const [pendingCount] = await db.select({ count: sql`COUNT(*)` })
      .from(changeRequests)
      .where(eq(changeRequests.status, 'pending'));

    const [underReviewCount] = await db.select({ count: sql`COUNT(*)` })
      .from(changeRequests)
      .where(eq(changeRequests.status, 'under_review'));

    const [approvedTodayCount] = await db.select({ count: sql`COUNT(*)` })
      .from(changeRequests)
      .where(and(
        eq(changeRequests.status, 'approved'),
        sql`DATE(${changeRequests.reviewedAt}) = ${today}`
      ));

    const [totalUsersCount] = await db.select({ count: sql`COUNT(*)` })
      .from(users)
      .where(eq(users.userType, 'citizen'));

    return {
      pendingRequests: pendingCount.count || 0,
      underReviewRequests: underReviewCount.count || 0,
      approvedToday: approvedTodayCount.count || 0,
      totalUsers: totalUsersCount.count || 0,
    };
  }
}

export const storage = new MySQLStorage();
