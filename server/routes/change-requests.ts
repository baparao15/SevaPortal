import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { storage } from '../mysql-storage';

const router = express.Router();

// Configure multer for file uploads
const uploadStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(process.cwd(), 'uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: uploadStorage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|pdf/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only PDF, JPG, JPEG, and PNG files are allowed'));
    }
  }
});

// Generate unique reference number
function generateReferenceNumber(): string {
  const year = new Date().getFullYear();
  const randomNum = Math.floor(Math.random() * 999999).toString().padStart(6, '0');
  return `CR${year}${randomNum}`;
}

// Submit change request
router.post('/submit', upload.array('supportingDocuments', 5), async (req, res) => {
  try {
    const userId = (req as any).session?.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const { documentId, fieldName, requestedValue, reason } = req.body;
    
    console.log('Request body:', req.body);
    console.log('Files:', req.files);
    
    if (!documentId || !fieldName || !requestedValue || !reason) {
      return res.status(400).json({ 
        error: 'All fields are required',
        received: { documentId, fieldName, requestedValue, reason }
      });
    }

    // Get current document value
    const document = await storage.getDocument(parseInt(documentId));
    if (!document || document.userId !== userId) {
      return res.status(404).json({ error: 'Document not found' });
    }

    // Get current field value
    const currentFieldValue = await storage.getDocumentFieldValue(parseInt(documentId), fieldName);

    // Generate reference number
    const referenceNumber = generateReferenceNumber();

    // Determine change type (simplified logic)
    const majorChangeFields = ['name', 'date_of_birth', 'father_name'];
    const changeType = majorChangeFields.includes(fieldName) ? 'major' : 'minor';

    // Create change request
    const changeRequest = await storage.createChangeRequest({
      referenceNumber,
      userId,
      documentId: parseInt(documentId),
      fieldName,
      currentValue: currentFieldValue || '',
      requestedValue,
      changeType,
      reason,
      status: 'pending',
      priority: 'medium',
    });

    // Handle file uploads
    const files = req.files as Express.Multer.File[];
    if (files && files.length > 0) {
      for (const file of files) {
        await storage.createSupportingDocument({
          changeRequestId: changeRequest.id,
          fileName: file.originalname,
          filePath: file.filename,
          fileType: file.mimetype,
          fileSize: file.size,
        });
      }
    }

    res.json({
      message: 'Change request submitted successfully',
      referenceNumber,
      requestId: changeRequest.id,
    });

  } catch (error) {
    console.error('Submit change request error:', error);
    res.status(500).json({ error: 'Failed to submit change request' });
  }
});

// Get user's change requests
router.get('/my-requests', async (req, res) => {
  try {
    const userId = (req as any).session?.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const requests = await storage.getChangeRequestsByUserId(userId);
    res.json(requests);
  } catch (error) {
    console.error('Get change requests error:', error);
    res.status(500).json({ error: 'Failed to fetch change requests' });
  }
});

// Get all change requests (for government employees)
router.get('/all', async (req, res) => {
  try {
    const userId = (req as any).session?.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    // Check if user is government employee
    const user = await storage.getUser(userId);
    if (!user || user.userType !== 'government') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const requests = await storage.getAllChangeRequests();
    
    // Add supporting documents to each request
    const requestsWithDocs = await Promise.all(
      requests.map(async (request) => {
        const supportingDocs = await storage.getSupportingDocumentsByRequestId(request.id);
        return {
          ...request,
          supportingDocuments: supportingDocs || []
        };
      })
    );
    
    res.json(requestsWithDocs);
  } catch (error) {
    console.error('Get all change requests error:', error);
    res.status(500).json({ error: 'Failed to fetch change requests' });
  }
});

// Get change requests by status
router.get('/by-status/:status', async (req, res) => {
  try {
    const userId = (req as any).session?.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    // Check if user is government employee
    const user = await storage.getUser(userId);
    if (!user || user.userType !== 'government') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const { status } = req.params;
    const requests = await storage.getChangeRequestsByStatus(status);
    
    // Add supporting documents to each request
    const requestsWithDocs = await Promise.all(
      requests.map(async (request) => {
        const supportingDocs = await storage.getSupportingDocumentsByRequestId(request.id);
        return {
          ...request,
          supportingDocuments: supportingDocs || []
        };
      })
    );
    
    res.json(requestsWithDocs);
  } catch (error) {
    console.error('Get change requests by status error:', error);
    res.status(500).json({ error: 'Failed to fetch change requests' });
  }
});

// Review change request (approve/reject)
router.post('/review', async (req, res) => {
  try {
    const userId = (req as any).session?.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    // Check if user is government employee
    const user = await storage.getUser(userId);
    if (!user || user.userType !== 'government') {
      return res.status(403).json({ error: 'Access denied' });
    }

    console.log('Review request - User ID:', userId);
    console.log('Review request body:', req.body);

    let govEmployee = await storage.getGovernmentEmployeeByUserId(userId);
    console.log('Government employee found:', govEmployee);
    
    if (!govEmployee) {
      // Create a basic government employee record if it doesn't exist
      govEmployee = await storage.createGovernmentEmployee({
        userId: userId,
        employeeId: `GOV${userId}`,
        departmentId: 1, // Default department
        designation: 'Officer',
        joiningDate: new Date(),
      });
      console.log('Created new government employee:', govEmployee);
    }

    const { requestId, action, comments } = req.body;
    
    console.log('Processing action:', action, 'for request:', requestId);
    
    if (!requestId || !action || !['approve', 'reject'].includes(action)) {
      return res.status(400).json({ error: 'Invalid request data' });
    }

    const status = action === 'approve' ? 'approved' : 'rejected';
    
    // Update change request
    await storage.updateChangeRequest(parseInt(requestId), {
      status,
      reviewedBy: govEmployee?.id || 1,
      reviewedAt: new Date(),
      reviewerComments: comments || '',
    });

    // If approved, update the actual document field
    if (action === 'approve') {
      const changeRequest = await storage.getChangeRequest(parseInt(requestId));
      console.log('Updating document field for approved request:', {
        requestId,
        documentId: changeRequest?.documentId,
        fieldName: changeRequest?.fieldName,
        requestedValue: changeRequest?.requestedValue
      });
      
      if (changeRequest) {
        await storage.updateDocumentField(
          changeRequest.documentId,
          changeRequest.fieldName,
          changeRequest.requestedValue
        );
        
        console.log('Document field updated successfully');
        
        // Verify the update
        const updatedValue = await storage.getDocumentFieldValue(
          changeRequest.documentId,
          changeRequest.fieldName
        );
        console.log('Verified updated value:', updatedValue);

        // Log the change in history
        await storage.createFieldChangeHistory({
          userId: changeRequest.userId,
          documentId: changeRequest.documentId,
          fieldName: changeRequest.fieldName,
          oldValue: changeRequest.currentValue,
          newValue: changeRequest.requestedValue,
          changeType: changeRequest.changeType,
          changedBy: govEmployee?.id || 1,
          changeReason: changeRequest.reason,
        });
      }
    }

    res.json({
      message: `Request ${action}d successfully`,
      status,
    });

  } catch (error: any) {
    console.error('Review change request error:', error);
    console.error('Error details:', error?.message);
    console.error('Stack trace:', error?.stack);
    res.status(500).json({ 
      error: 'Failed to review change request',
      details: error?.message || 'Unknown error'
    });
  }
});

// Bulk change request for multiple documents
router.post('/bulk-submit', upload.array('supportingDocuments', 10), async (req, res) => {
  try {
    const userId = (req as any).session?.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const { fieldName, requestedValue, reason, documentIds } = req.body;
    
    if (!fieldName || !requestedValue || !reason || !documentIds) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    const documentIdList = Array.isArray(documentIds) ? documentIds : JSON.parse(documentIds);
    const createdRequests = [];

    // Determine change type
    const majorChangeFields = ['name', 'date_of_birth', 'father_name'];
    const changeType = majorChangeFields.includes(fieldName) ? 'major' : 'minor';

    // Create change requests for each document
    for (const documentId of documentIdList) {
      // Get current document value
      const document = await storage.getDocument(parseInt(documentId));
      if (!document || document.userId !== userId) {
        continue; // Skip invalid documents
      }

      // Get current field value
      const currentFieldValue = await storage.getDocumentFieldValue(parseInt(documentId), fieldName);

      // Generate reference number
      const referenceNumber = generateReferenceNumber();

      // Create change request
      const changeRequest = await storage.createChangeRequest({
        referenceNumber,
        userId,
        documentId: parseInt(documentId),
        fieldName,
        currentValue: currentFieldValue || '',
        requestedValue,
        changeType,
        reason,
        status: 'pending',
        priority: 'medium',
      });

      createdRequests.push({
        documentId: parseInt(documentId),
        referenceNumber,
        requestId: changeRequest.id,
      });
    }

    // Handle file uploads for all requests
    const files = req.files as Express.Multer.File[];
    if (files && files.length > 0) {
      for (const request of createdRequests) {
        for (const file of files) {
          await storage.createSupportingDocument({
            changeRequestId: request.requestId,
            fileName: file.originalname,
            filePath: file.filename,
            fileType: file.mimetype,
            fileSize: file.size,
          });
        }
      }
    }

    res.json({
      message: 'Bulk change requests submitted successfully',
      requests: createdRequests,
      totalRequests: createdRequests.length,
    });

  } catch (error) {
    console.error('Bulk submit change request error:', error);
    res.status(500).json({ error: 'Failed to submit bulk change requests' });
  }
});

// Get user's change request history (last 5 for citizens)
router.get('/my-history', async (req, res) => {
  try {
    const userId = (req as any).session?.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const history = await storage.getChangeRequestHistoryByUserId(userId, 5);
    res.json(history);
  } catch (error: any) {
    console.error('Get user history error:', error);
    res.status(500).json({ error: 'Failed to fetch history' });
  }
});

// Get all change request history (for government employees)
router.get('/all-history', async (req, res) => {
  try {
    const userId = (req as any).session?.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    // Check if user is government employee
    const user = await storage.getUser(userId);
    if (!user || user.userType !== 'government') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const history = await storage.getAllChangeRequestHistory();
    res.json(history);
  } catch (error: any) {
    console.error('Get all history error:', error);
    res.status(500).json({ error: 'Failed to fetch history' });
  }
});

// Debug endpoint to check document field values
router.get('/debug/document-fields/:documentId', async (req, res) => {
  try {
    const { documentId } = req.params;
    
    // Get specific field value (we'll check phone field as example)
    const phoneValue = await storage.getDocumentFieldValue(parseInt(documentId), 'phone');
    const addressValue = await storage.getDocumentFieldValue(parseInt(documentId), 'address');
    const emailValue = await storage.getDocumentFieldValue(parseInt(documentId), 'email');
    
    res.json({
      documentId: parseInt(documentId),
      fields: {
        phone: phoneValue,
        address: addressValue,
        email: emailValue
      }
    });
  } catch (error: any) {
    console.error('Debug document fields error:', error);
    res.status(500).json({ error: 'Failed to fetch document fields' });
  }
});

export default router;
