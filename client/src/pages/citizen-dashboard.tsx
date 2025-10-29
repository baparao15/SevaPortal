import { useState, useMemo, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { 
  FileText, 
  CreditCard, 
  Vote, 
  Car, 
  Utensils, 
  Edit, 
  Upload, 
  Eye,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  LogOut,
  User,
  Printer
} from "lucide-react";

interface Document {
  id: number;
  documentType: string;
  documentNumber: string;
  issueDate: string;
  status: string;
  documentTypeId?: number;
  expiryDate?: string;
  issuingAuthority?: string;
  createdAt?: string;
  updatedAt?: string;
}

interface ChangeRequest {
  id: number;
  referenceNumber: string;
  documentType: string;
  fieldName: string;
  currentValue: string;
  requestedValue: string;
  status: string;
  submittedAt: string;
  reviewerComments?: string;
}

const documentIcons = {
  'AADHAAR': FileText,
  'PAN': CreditCard,
  'VOTERID': Vote,
  'DL': Car,
  'RATION': Utensils,
};

const statusColors = {
  'pending': 'bg-yellow-100 text-yellow-800',
  'under_review': 'bg-blue-100 text-blue-800',
  'approved': 'bg-green-100 text-green-800',
  'rejected': 'bg-red-100 text-red-800',
  'cancelled': 'bg-gray-100 text-gray-800',
};

const statusIcons = {
  'pending': Clock,
  'under_review': AlertCircle,
  'approved': CheckCircle,
  'rejected': XCircle,
  'cancelled': XCircle,
};

export default function CitizenDashboard() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);
  const [changeRequestForm, setChangeRequestForm] = useState({
    fieldName: '',
    requestedValue: '',
    reason: '',
  });
  const [uploadFiles, setUploadFiles] = useState<FileList | null>(null);
  const [bulkChangeMode, setBulkChangeMode] = useState(false);
  const [selectedDocuments, setSelectedDocuments] = useState<number[]>([]);

  // Fetch user data
  const { data: authData } = useQuery({
    queryKey: ["/api/auth/me"],
    retry: false,
  });

  // Logout mutation
  const logoutMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/auth/logout"),
    onSuccess: () => {
      queryClient.clear();
      toast({
        title: "Logged out successfully",
        description: "You have been securely logged out.",
      });
      setTimeout(() => {
        window.location.href = "/login";
      }, 1000);
    },
    onError: () => {
      queryClient.clear();
      window.location.href = "/login";
    },
  });

  // Fetch user documents
  const { data: documents = [] } = useQuery({
    queryKey: ['/api/documents/my-documents'],
    queryFn: () => apiRequest('GET', '/api/documents/my-documents').then(res => res.json()),
  });


  // Fetch change requests
  const { data: changeRequests = [] } = useQuery({
    queryKey: ['/api/change-requests/my-requests'],
    queryFn: () => apiRequest('GET', '/api/change-requests/my-requests').then(res => res.json()),
  });

  // Fetch user's change request history (last 5)
  const { data: requestHistory = [] } = useQuery({
    queryKey: ['/api/change-requests/my-history'],
    queryFn: () => apiRequest('GET', '/api/change-requests/my-history').then(res => res.json()),
  });

  // Submit change request mutation
  const submitChangeRequestMutation = useMutation({
    mutationFn: async (data: any) => {
      const formData = new FormData();
      formData.append('documentId', data.documentId);
      formData.append('fieldName', data.fieldName);
      formData.append('requestedValue', data.requestedValue);
      formData.append('reason', data.reason);
      
      if (uploadFiles) {
        Array.from(uploadFiles).forEach((file, index) => {
          formData.append(`supportingDocuments`, file);
        });
      }

      const response = await apiRequest('POST', '/api/change-requests/submit', formData);
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Request Submitted Successfully",
        description: `Your request has been submitted with reference number: ${data.referenceNumber}`,
      });
      setSelectedDocument(null);
      setChangeRequestForm({ fieldName: '', requestedValue: '', reason: '' });
      setUploadFiles(null);
      queryClient.invalidateQueries({ queryKey: ['/api/change-requests/my-requests'] });
      queryClient.invalidateQueries({ queryKey: ['/api/change-requests/my-history'] });
    },
    onError: async (error: any) => {
      console.error('Change request error:', error);
      let errorMessage = "Failed to submit request";
      
      try {
        if (error.response) {
          const errorData = await error.response.json();
          errorMessage = errorData.error || errorMessage;
          console.log('Backend error details:', errorData);
        }
      } catch (e) {
        console.log('Could not parse error response');
      }
      
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    },
  });

  // Bulk change request mutation
  const submitBulkChangeRequestMutation = useMutation({
    mutationFn: async (data: any) => {
      const formData = new FormData();
      formData.append('fieldName', data.fieldName);
      formData.append('requestedValue', data.requestedValue);
      formData.append('reason', data.reason);
      formData.append('documentIds', JSON.stringify(data.documentIds));
      
      if (uploadFiles) {
        Array.from(uploadFiles).forEach((file, index) => {
          formData.append(`supportingDocuments`, file);
        });
      }

      const response = await apiRequest('POST', '/api/change-requests/bulk-submit', formData);
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Bulk Requests Submitted Successfully",
        description: `${data.totalRequests} change requests have been submitted successfully.`,
      });
      setSelectedDocument(null);
      setChangeRequestForm({ fieldName: '', requestedValue: '', reason: '' });
      setUploadFiles(null);
      setBulkChangeMode(false);
      setSelectedDocuments([]);
      queryClient.invalidateQueries({ queryKey: ['/api/change-requests/my-requests'] });
      queryClient.invalidateQueries({ queryKey: ['/api/change-requests/my-history'] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to submit bulk change requests",
        variant: "destructive",
      });
    },
  });

  const handleSubmitChangeRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDocument) return;

    // Debug logging
    console.log('Submitting change request:', {
      documentId: selectedDocument.id,
      ...changeRequestForm,
    });
    console.log('Upload files:', uploadFiles);

    // Validate required fields
    if (!changeRequestForm.fieldName || !changeRequestForm.requestedValue || !changeRequestForm.reason) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    // Validate file upload for certain field types
    const requiredDocs = getRequiredDocuments(changeRequestForm.fieldName);
    if (requiredDocs.length > 0 && (!uploadFiles || uploadFiles.length === 0)) {
      toast({
        title: "Files Required",
        description: `Please upload the required supporting documents: ${requiredDocs.join(', ')}`,
        variant: "destructive",
      });
      return;
    }

    submitChangeRequestMutation.mutate({
      documentId: selectedDocument.id,
      ...changeRequestForm,
    });
  };

  const handleSubmitBulkChangeRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedDocuments.length === 0) return;

    // Add proof document information to the reason
    const proofInfo = userAccessLevel.approvedDocument 
      ? `\n\nProof Document: ${userAccessLevel.approvedDocument.referenceNumber} - ${getDocumentDisplayName(userAccessLevel.approvedDocument.documentType)} (${userAccessLevel.approvedDocument.fieldName}: ${userAccessLevel.approvedDocument.requestedValue})`
      : '';

    submitBulkChangeRequestMutation.mutate({
      documentIds: selectedDocuments,
      ...changeRequestForm,
      reason: changeRequestForm.reason + proofInfo,
    });
  };

  const toggleDocumentSelection = (documentId: number) => {
    setSelectedDocuments(prev => 
      prev.includes(documentId) 
        ? prev.filter(id => id !== documentId)
        : [...prev, documentId]
    );
  };

  const getRequiredDocuments = (fieldName: string) => {
    const requirements = {
      'address': ['Address Proof (Utility Bill/Rent Agreement)', 'Identity Proof'],
      'phone': ['Mobile Bill/Connection Proof', 'Identity Proof'],
      'email': ['Email Verification Screenshot', 'Identity Proof'],
      'name': ['Gazette Notification', 'Affidavit', 'Identity Proof'],
      'date_of_birth': ['Birth Certificate', 'School Certificate', 'Affidavit'],
    };
    return requirements[fieldName as keyof typeof requirements] || ['Identity Proof', 'Supporting Document'];
  };

  const getDocumentDisplayName = (documentType: any) => {
    const displayNames = {
      'AADHAAR': 'Aadhaar Card',
      'PAN': 'PAN Card', 
      'VOTER': 'Voter ID Card',
      'DRIVING': 'Driving License',
      'PASSPORT': 'Passport',
      'RATION': 'Ration Card'
    };
    
    if (!documentType) {
      return 'Document';
    }
    
    // Convert to uppercase for case-insensitive matching
    const upperType = documentType.toString().toUpperCase();
    return displayNames[upperType as keyof typeof displayNames] || documentType;
  };

  const getFieldDisplayName = (fieldName: string) => {
    const fieldNames = {
      'address': 'Address',
      'phone': 'Phone Number',
      'email': 'Email Address',
      'name': 'Name',
      'date_of_birth': 'Date of Birth',
      'father_name': "Father's Name",
      'gender': 'Gender'
    };
    return fieldNames[fieldName as keyof typeof fieldNames] || fieldName;
  };

  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [viewDocument, setViewDocument] = useState<Document | null>(null);
  
  // Determine user change status and access level based on actual change requests
  const userAccessLevel = useMemo(() => {
    if (changeRequests.length === 0 && requestHistory.length === 0) {
      return { status: 'none', canUseBulkMode: false, approvedDocument: null };
    }
    
    // Check for pending requests
    const hasPending = changeRequests.some((req: any) => req.status === 'pending');
    if (hasPending) {
      return { status: 'pending', canUseBulkMode: false, approvedDocument: null };
    }
    
    // Check for approved requests in history or current requests
    const allRequests = [...changeRequests, ...requestHistory];
    const approvedRequest = allRequests.find((req: any) => req.status === 'approved');
    
    if (approvedRequest) {
      return { 
        status: 'approved', 
        canUseBulkMode: true, 
        approvedDocument: approvedRequest 
      };
    }
    
    return { status: 'none', canUseBulkMode: false, approvedDocument: null };
  }, [changeRequests, requestHistory]);

  // Legacy compatibility
  const userChangeStatus = userAccessLevel.status;

  // Auto-select approved field when entering bulk mode
  useEffect(() => {
    if (selectedDocument?.id === 0 && userAccessLevel.approvedDocument && !changeRequestForm.fieldName) {
      setChangeRequestForm(prev => ({
        ...prev,
        fieldName: userAccessLevel.approvedDocument.fieldName
      }));
    }
  }, [selectedDocument, userAccessLevel.approvedDocument, changeRequestForm.fieldName]);

  const handleViewDetails = (doc: Document) => {
    setViewDocument(doc);
    setViewModalOpen(true);
  };

  const handlePrintDocument = (doc: Document) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const userName = (authData as any)?.user?.name || 'N/A';
    const userGender = (authData as any)?.user?.gender || 'Male';
    const userDob = (authData as any)?.user?.dateOfBirth || '1990-01-01';
    
    const printContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>${getDocumentDisplayName(doc.documentType)} - ${userName}</title>
          <style>
            * {
              margin: 0;
              padding: 0;
              box-sizing: border-box;
            }
            
            body {
              font-family: 'Arial', sans-serif;
              background: #f5f5f5;
              padding: 20px;
              display: flex;
              justify-content: center;
              align-items: center;
              min-height: 100vh;
            }
            
            .aadhaar-card {
              width: 540px;
              height: 340px;
              background: linear-gradient(135deg, #ff6b35, #f7931e, #ffd23f);
              border-radius: 15px;
              position: relative;
              box-shadow: 0 10px 30px rgba(0,0,0,0.3);
              overflow: hidden;
            }
            
            .card-header {
              background: rgba(255,255,255,0.95);
              padding: 8px 15px;
              display: flex;
              align-items: center;
              justify-content: space-between;
              border-bottom: 2px solid #ff6b35;
            }
            
            .govt-emblem {
              display: flex;
              align-items: center;
              gap: 8px;
            }
            
            .emblem-icon {
              width: 30px;
              height: 30px;
              background: #ff6b35;
              border-radius: 50%;
              display: flex;
              align-items: center;
              justify-content: center;
              color: white;
              font-weight: bold;
              font-size: 16px;
            }
            
            .govt-text {
              font-size: 12px;
              font-weight: bold;
              color: #333;
            }
            
            .aadhaar-logo {
              font-size: 18px;
              font-weight: bold;
              color: #ff6b35;
              letter-spacing: 1px;
            }
            
            .card-body {
              padding: 15px;
              height: calc(100% - 60px);
              display: flex;
              gap: 15px;
              background: rgba(255,255,255,0.98);
            }
            
            .photo-section {
              width: 80px;
              display: flex;
              flex-direction: column;
              align-items: center;
            }
            
            .photo-placeholder {
              width: 70px;
              height: 85px;
              background: linear-gradient(135deg, #667eea, #764ba2);
              border-radius: 8px;
              display: flex;
              align-items: center;
              justify-content: center;
              color: white;
              font-size: 24px;
              margin-bottom: 8px;
              box-shadow: 0 3px 10px rgba(0,0,0,0.2);
            }
            
            .details-section {
              flex: 1;
              display: flex;
              flex-direction: column;
              justify-content: space-between;
            }
            
            .user-info {
              margin-bottom: 10px;
            }
            
            .user-name {
              font-size: 18px;
              font-weight: bold;
              color: #333;
              margin-bottom: 3px;
              text-transform: uppercase;
            }
            
            .user-details {
              font-size: 11px;
              color: #666;
              margin-bottom: 2px;
            }
            
            .aadhaar-number {
              font-size: 20px;
              font-weight: bold;
              color: #333;
              letter-spacing: 2px;
              margin: 15px 0;
              text-align: center;
              background: rgba(255,107,53,0.1);
              padding: 8px;
              border-radius: 8px;
              border: 2px solid #ff6b35;
            }
            
            .document-type {
              text-align: center;
              font-size: 14px;
              font-weight: bold;
              color: #ff6b35;
              text-transform: uppercase;
              letter-spacing: 1px;
              margin-top: 10px;
            }
            
            .security-features {
              position: absolute;
              top: 0;
              right: 0;
              width: 100px;
              height: 100px;
              background: radial-gradient(circle, rgba(255,107,53,0.1), transparent);
              border-radius: 0 15px 0 100px;
            }
            
            .hologram {
              position: absolute;
              bottom: 10px;
              right: 15px;
              width: 40px;
              height: 40px;
              background: linear-gradient(45deg, #ff6b35, #ffd23f, #ff6b35);
              border-radius: 50%;
              opacity: 0.7;
              animation: shimmer 2s infinite;
            }
            
            @keyframes shimmer {
              0%, 100% { opacity: 0.7; }
              50% { opacity: 1; }
            }
            
            .watermark {
              position: absolute;
              top: 50%;
              left: 50%;
              transform: translate(-50%, -50%) rotate(-45deg);
              font-size: 60px;
              color: rgba(255,107,53,0.05);
              font-weight: bold;
              pointer-events: none;
              z-index: 1;
            }
            
            @media print {
              body {
                background: white;
                padding: 0;
                margin: 0;
              }
              .aadhaar-card {
                box-shadow: none;
                margin: 20px auto;
              }
            }
          </style>
        </head>
        <body>
          <div class="aadhaar-card">
            <div class="watermark">AADHAAR</div>
            <div class="security-features"></div>
            
            <div class="card-header">
              <div class="govt-emblem">
                <div class="emblem-icon">🇮🇳</div>
                <div class="govt-text">GOVERNMENT OF INDIA</div>
              </div>
              <div class="aadhaar-logo">आधार</div>
            </div>
            
            <div class="card-body">
              <div class="photo-section">
                <div class="photo-placeholder">
                  👤
                </div>
              </div>
              
              <div class="details-section">
                <div class="user-info">
                  <div class="user-name">${userName}</div>
                  <div class="user-details">${userGender}</div>
                  <div class="user-details">DOB: ${new Date(userDob).toLocaleDateString('en-GB')}</div>
                </div>
                
                <div class="aadhaar-number">
                  ${doc.documentNumber.replace(/(\d{4})(?=\d)/g, '$1 ')}
                </div>
                
                <div class="document-type">
                  MY ${getDocumentDisplayName(doc.documentType).toUpperCase()}
                </div>
              </div>
            </div>
            
            <div class="hologram"></div>
          </div>
        </body>
      </html>
    `;

    printWindow.document.write(printContent);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-orange-50">
      {/* Modern Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-gradient-to-r from-blue-600 to-orange-500 rounded-xl flex items-center justify-center">
                <span className="text-white font-bold text-xl">🇮🇳</span>
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-orange-500 bg-clip-text text-transparent">
                  SevaPortal
                </h1>
                <p className="text-sm text-gray-600">Government Document Services</p>
              </div>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="font-medium text-gray-900">{(authData as any)?.user?.name || 'Citizen'}</p>
                <p className="text-sm text-gray-600">ID: {(authData as any)?.user?.aadhaarNumber || 'N/A'}</p>
              </div>
              <Button 
                variant="outline" 
                onClick={() => logoutMutation.mutate()}
                disabled={logoutMutation.isPending}
                className="flex items-center gap-2"
              >
                <LogOut className="w-4 h-4" />
                {logoutMutation.isPending ? "Logging out..." : "Logout"}
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto p-6">
        {/* Welcome Section */}
        <div className="mb-8">
          <div className="bg-gradient-to-r from-blue-600 to-orange-500 rounded-2xl p-8 text-white">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-3xl font-bold mb-2">
                  Welcome back, {(authData as any)?.user?.name?.split(' ')[0] || 'Citizen'}! 👋
                </h2>
                <p className="text-blue-100 text-lg">
                  Manage your government documents and track change requests seamlessly
                </p>
              </div>
              <div className="hidden md:block">
                <div className="w-24 h-24 bg-white/20 rounded-full flex items-center justify-center">
                  <User className="w-12 h-12 text-white" />
                </div>
              </div>
            </div>
            
            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
              <div className="bg-white/20 rounded-xl p-4">
                <div className="flex items-center gap-3">
                  <FileText className="w-8 h-8" />
                  <div>
                    <p className="text-2xl font-bold">{documents.length}</p>
                    <p className="text-blue-100">Active Documents</p>
                  </div>
                </div>
              </div>
              <div className="bg-white/20 rounded-xl p-4">
                <div className="flex items-center gap-3">
                  <Clock className="w-8 h-8" />
                  <div>
                    <p className="text-2xl font-bold">{changeRequests.length}</p>
                    <p className="text-blue-100">Change Requests</p>
                  </div>
                </div>
              </div>
              <div className="bg-white/20 rounded-xl p-4">
                <div className="flex items-center gap-3">
                  <CheckCircle className="w-8 h-8" />
                  <div>
                    <p className="text-2xl font-bold">Active</p>
                    <p className="text-blue-100">Account Status</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Documents Section */}
          <div className="lg:col-span-2">
            <Card className="shadow-lg border-0 bg-white/80 backdrop-blur-sm">
              <CardHeader className="bg-gradient-to-r from-blue-50 to-orange-50 border-b">
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-orange-500 rounded-lg flex items-center justify-center">
                      <FileText className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-gray-900">My Documents</h3>
                      <p className="text-sm text-gray-600">Manage and update your government documents</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {userAccessLevel.canUseBulkMode && (
                      <Button
                        variant={bulkChangeMode ? "default" : "outline"}
                        size="sm"
                        onClick={() => {
                          setBulkChangeMode(!bulkChangeMode);
                          setSelectedDocuments([]);
                          setSelectedDocument(null);
                        }}
                      >
                        {bulkChangeMode ? "Exit Bulk Mode" : "Bulk Change Mode"}
                      </Button>
                    )}
                    {!userAccessLevel.canUseBulkMode && (
                      <div className="text-sm text-gray-500 bg-gray-100 px-3 py-1 rounded">
                        🔒 Bulk mode locked - Get your first request approved to unlock
                      </div>
                    )}
                    {bulkChangeMode && selectedDocuments.length > 0 && (
                      <Button
                        size="sm"
                        onClick={() => setSelectedDocument({ id: 0 } as Document)}
                      >
                        Change Selected ({selectedDocuments.length})
                      </Button>
                    )}
                  </div>
                </CardTitle>
                {bulkChangeMode && userAccessLevel.approvedDocument && (
                  <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center flex-shrink-0">
                        <CheckCircle className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-green-800 mb-2">
                          🎉 Bulk Change Mode Unlocked!
                        </p>
                        <p className="text-sm text-green-700 mb-2">
                          You can now update multiple documents at once using your approved request as proof.
                        </p>
                        <div className="bg-white p-3 rounded border border-green-300">
                          <p className="text-xs font-medium text-green-800 mb-1">✅ Your Approved Proof Document:</p>
                          <p className="text-xs text-green-700">
                            <strong>{getDocumentDisplayName(userAccessLevel.approvedDocument.documentType)}</strong> - 
                            {userAccessLevel.approvedDocument.fieldName}: {userAccessLevel.approvedDocument.requestedValue}
                          </p>
                          <p className="text-xs text-green-600 mt-1">
                            Reference: {userAccessLevel.approvedDocument.referenceNumber}
                          </p>
                        </div>
                        <p className="text-xs text-green-600 mt-2">
                          💡 <strong>Tip:</strong> Select documents below and use this approved change as supporting evidence for your bulk request.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {documents.map((doc: Document) => {
                    const IconComponent = documentIcons[doc.documentType as keyof typeof documentIcons] || FileText;
                    const displayName = getDocumentDisplayName(doc.documentType);
                    return (
                      <div key={doc.id} className={`relative bg-white rounded-xl border-2 p-6 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 ${
                        bulkChangeMode && selectedDocuments.includes(doc.id) 
                          ? 'border-blue-500 bg-gradient-to-br from-blue-50 to-blue-100 shadow-lg' 
                          : 'border-gray-200 hover:border-blue-300'
                      }`}>
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            {bulkChangeMode && (
                              <input
                                type="checkbox"
                                checked={selectedDocuments.includes(doc.id)}
                                onChange={() => toggleDocumentSelection(doc.id)}
                                className="w-4 h-4 text-blue-600"
                              />
                            )}
                            <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-orange-500 rounded-lg flex items-center justify-center">
                              <IconComponent className="w-4 h-4 text-white" />
                            </div>
                            <h3 className="font-semibold text-lg text-gray-900">{displayName}</h3>
                          </div>
                          <Badge variant={doc.status === 'active' ? 'default' : 'secondary'} className="bg-green-100 text-green-800 border-green-200">
                            ✓ Active
                          </Badge>
                        </div>
                        
                        <div className="space-y-2 mb-4">
                          <div className="flex justify-between items-center">
                            <span className="text-sm font-medium text-gray-600">Document Number:</span>
                            <span className="text-sm font-mono bg-gray-100 px-2 py-1 rounded">{doc.documentNumber}</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-sm font-medium text-gray-600">Issue Date:</span>
                            <span className="text-sm text-gray-900">{doc.issueDate ? new Date(doc.issueDate).toLocaleDateString() : 'N/A'}</span>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button 
                            size="sm" 
                            className="flex-1 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white border-0"
                            onClick={() => setSelectedDocument(doc)}
                          >
                            <Edit className="w-4 h-4 mr-1" />
                            Request Change
                          </Button>
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => handleViewDetails(doc)}
                            className="border-gray-300 hover:border-blue-400 hover:bg-blue-50"
                          >
                            <Eye className="w-4 h-4 mr-1" />
                            View
                          </Button>
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => handlePrintDocument(doc)}
                            title="Print Document"
                            className="border-gray-300 hover:border-orange-400 hover:bg-orange-50"
                          >
                            <Printer className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Change Request Form */}
            {selectedDocument && (
              <Card className="mt-6 shadow-lg border-0 bg-white/90 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle>
                    {selectedDocument.id === 0 ? 
                      `Bulk Change Request - ${selectedDocuments.length} Documents` : 
                      `Submit Change Request - ${getDocumentDisplayName(selectedDocument.documentType)}`
                    }
                  </CardTitle>
                  {selectedDocument.id === 0 ? (
                    <div className="space-y-3">
                      <div className="text-sm text-gray-600">
                        <p>Selected Documents: {selectedDocuments.length}</p>
                        <div className="flex flex-wrap gap-2 mt-2">
                          {documents.filter((doc: Document) => selectedDocuments.includes(doc.id)).map((doc: Document) => (
                            <Badge key={doc.id} variant="outline">
                              {getDocumentDisplayName(doc.documentType)}
                            </Badge>
                          ))}
                        </div>
                      </div>
                      {userAccessLevel.approvedDocument && (
                        <div className="bg-green-50 p-3 rounded-lg border border-green-200">
                          <p className="text-sm font-medium text-green-800 mb-2">📋 Supporting Proof Document:</p>
                          <div className="bg-white p-2 rounded border border-green-300">
                            <p className="text-xs text-green-700">
                              <strong>Approved Change:</strong> {getDocumentDisplayName(userAccessLevel.approvedDocument.documentType)} - 
                              {getFieldDisplayName(userAccessLevel.approvedDocument.fieldName)}: {userAccessLevel.approvedDocument.requestedValue}
                            </p>
                            <p className="text-xs text-green-600">
                              Reference: {userAccessLevel.approvedDocument.referenceNumber}
                            </p>
                          </div>
                          <div className="bg-blue-50 p-2 rounded border border-blue-200 mt-2">
                            <p className="text-xs text-blue-700">
                              🔒 <strong>Bulk Mode Restriction:</strong> You can only update the same field ({getFieldDisplayName(userAccessLevel.approvedDocument.fieldName)}) 
                              across multiple documents using this approved change as proof.
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-sm text-gray-600">
                      Document Number: {selectedDocument.documentNumber}
                    </p>
                  )}
                </CardHeader>
                <CardContent>
                  {/* Progressive Field Update System */}
                  <div className="mb-4 p-4 bg-blue-50 rounded-lg">
                    <h4 className="font-semibold text-blue-800 mb-2">Field Update Access System</h4>
                    {userChangeStatus === 'none' && (
                      <div className="text-sm text-blue-700">
                        <p>🔒 <strong>Initial Access:</strong> You can request to change one field at a time.</p>
                        <p>📋 After your first request is approved, you'll gain access to update all fields.</p>
                      </div>
                    )}
                    {userChangeStatus === 'pending' && (
                      <div className="text-sm text-yellow-700 bg-yellow-50 p-2 rounded">
                        <p>⏳ <strong>Pending Approval:</strong> Your change request is under review.</p>
                        <p>You cannot submit new requests until this one is processed.</p>
                      </div>
                    )}
                    {userChangeStatus === 'approved' && (
                      <div className="text-sm text-green-700 bg-green-50 p-3 rounded border border-green-200">
                        <div className="flex items-start gap-2">
                          <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                          <div>
                            <p className="font-semibold mb-1">🎉 Full Access Granted!</p>
                            <p className="mb-2">Your previous request was approved. You now have:</p>
                            <ul className="text-xs space-y-1 ml-4">
                              <li>• Individual field change access</li>
                              <li>• <strong>Bulk change mode unlocked</strong> - Update multiple documents at once</li>
                              <li>• Use your approved document as proof for future changes</li>
                            </ul>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <form onSubmit={selectedDocument.id === 0 ? handleSubmitBulkChangeRequest : handleSubmitChangeRequest} className="space-y-4">
                    <div>
                      <Label htmlFor="fieldName">
                        Field to Change 
                        {userChangeStatus === 'none' && (
                          <span className="text-sm text-gray-500">(Limited to one field initially)</span>
                        )}
                        {selectedDocument?.id === 0 && userAccessLevel.approvedDocument && (
                          <span className="text-sm text-green-600">(Bulk mode: Only {userAccessLevel.approvedDocument.fieldName} allowed)</span>
                        )}
                      </Label>
                      <select
                        id="fieldName"
                        className="w-full p-2 border rounded-md"
                        value={changeRequestForm.fieldName}
                        onChange={(e) => setChangeRequestForm({
                          ...changeRequestForm,
                          fieldName: e.target.value
                        })}
                        required
                        disabled={userChangeStatus === 'pending' || (selectedDocument?.id === 0 && userAccessLevel.approvedDocument)}
                      >
                        <option value="">Select field to change</option>
                        {selectedDocument?.id === 0 && userAccessLevel.approvedDocument ? (
                          // Bulk mode: Only allow the approved field
                          <option value={userAccessLevel.approvedDocument.fieldName}>
                            {getFieldDisplayName(userAccessLevel.approvedDocument.fieldName)} (Approved Field)
                          </option>
                        ) : userChangeStatus === 'none' ? (
                          // Limited options for first-time users
                          <>
                            <option value="address">Address (Recommended for first request)</option>
                            <option value="phone">Phone Number</option>
                            <option value="email">Email Address</option>
                          </>
                        ) : (
                          // Full options for approved users (individual changes)
                          <>
                            <option value="address">Address</option>
                            <option value="phone">Phone Number</option>
                            <option value="email">Email Address</option>
                            <option value="name">Name</option>
                            <option value="date_of_birth">Date of Birth</option>
                            <option value="father_name">Father's Name</option>
                            <option value="gender">Gender</option>
                          </>
                        )}
                      </select>
                      {userChangeStatus === 'none' && (
                        <p className="text-xs text-gray-600 mt-1">
                          💡 Tip: Address changes are typically processed faster and help establish your credibility.
                        </p>
                      )}
                    </div>

                    <div>
                      <Label htmlFor="requestedValue">New Value</Label>
                      <Input
                        id="requestedValue"
                        value={changeRequestForm.requestedValue}
                        onChange={(e) => setChangeRequestForm({
                          ...changeRequestForm,
                          requestedValue: e.target.value
                        })}
                        placeholder="Enter the new value"
                        required
                      />
                    </div>

                    <div>
                      <Label htmlFor="reason">Reason for Change</Label>
                      <Textarea
                        id="reason"
                        value={changeRequestForm.reason}
                        onChange={(e) => setChangeRequestForm({
                          ...changeRequestForm,
                          reason: e.target.value
                        })}
                        placeholder="Explain why you need this change"
                        required
                      />
                    </div>

                    {changeRequestForm.fieldName && (
                      <div>
                        <Label className="text-base font-semibold">Required Supporting Documents *</Label>
                        <div className="bg-blue-50 p-4 rounded-md mb-3 border border-blue-200">
                          <p className="text-sm font-medium text-blue-800 mb-2">📋 Please upload ALL of the following documents:</p>
                          <ul className="text-sm text-blue-700 space-y-1">
                            {getRequiredDocuments(changeRequestForm.fieldName).map((doc, index) => (
                              <li key={index}>• {doc}</li>
                            ))}
                          </ul>
                          <p className="text-xs text-blue-600 mt-2 font-medium">
                            💡 Tip: Hold Ctrl (Windows) or Cmd (Mac) to select multiple files at once
                          </p>
                        </div>
                        <Input
                          type="file"
                          multiple
                          accept=".pdf,.jpg,.jpeg,.png"
                          onChange={(e) => setUploadFiles(e.target.files)}
                          className="mb-2"
                        />
                        {uploadFiles && uploadFiles.length > 0 && (
                          <div className="mb-2 p-2 bg-green-50 rounded border">
                            <p className="text-sm font-medium text-green-800">Selected Files:</p>
                            <ul className="text-sm text-green-700">
                              {Array.from(uploadFiles).map((file, index) => (
                                <li key={index}>• {file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        <p className="text-xs text-gray-500">
                          You can select multiple files. Accepted formats: PDF, JPG, PNG. Max size: 5MB per file.
                        </p>
                      </div>
                    )}

                    <div className="flex gap-2">
                      <Button 
                        type="submit" 
                        disabled={submitChangeRequestMutation.isPending || userChangeStatus === 'pending'}
                      >
                        <Upload className="w-4 h-4 mr-2" />
                        {(submitChangeRequestMutation.isPending || submitBulkChangeRequestMutation.isPending) ? 'Submitting...' : 
                          selectedDocument.id === 0 ? `Submit Bulk Request (${selectedDocuments.length} docs)` : 'Submit Request'}
                      </Button>
                      <Button 
                        type="button" 
                        variant="outline"
                        onClick={() => setSelectedDocument(null)}
                      >
                        Cancel
                      </Button>
                    </div>

                  </form>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Change Requests and History */}
          <div className="space-y-6">
            {/* Current Active Requests */}
            <Card className="shadow-lg border-0 bg-white/90 backdrop-blur-sm">
              <CardHeader className="bg-gradient-to-r from-blue-50 to-orange-50 border-b">
                <CardTitle className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-orange-500 rounded-lg flex items-center justify-center">
                    <Clock className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">Active Requests</h3>
                    <p className="text-sm text-gray-600">Your current pending and under review requests</p>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {changeRequests.map((request: ChangeRequest) => {
                    const StatusIcon = statusIcons[request.status as keyof typeof statusIcons];
                    return (
                      <div key={request.id} className="border-2 border-gray-200 rounded-xl p-4 hover:shadow-md transition-shadow">
                        <div className="flex items-center justify-between mb-3">
                          <span className="font-bold text-lg text-blue-600">{request.referenceNumber}</span>
                          <Badge className={`${statusColors[request.status as keyof typeof statusColors]} px-3 py-1`}>
                            <StatusIcon className="w-4 h-4 mr-2" />
                            {request.status.replace('_', ' ').toUpperCase()}
                          </Badge>
                        </div>
                        <div className="grid grid-cols-2 gap-4 mb-3">
                          <div>
                            <p className="text-sm font-medium text-gray-700">Document Type</p>
                            <p className="text-sm text-gray-900">{getDocumentDisplayName(request.documentType)}</p>
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-700">Field to Change</p>
                            <p className="text-sm text-gray-900">{request.fieldName}</p>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4 mb-3">
                          <div>
                            <p className="text-sm font-medium text-gray-700">Current Value</p>
                            <p className="text-sm text-gray-600">{request.currentValue || 'N/A'}</p>
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-700">Requested Value</p>
                            <p className="text-sm text-green-600 font-medium">{request.requestedValue}</p>
                          </div>
                        </div>
                        <p className="text-xs text-gray-500 mb-3">
                          📅 Submitted: {new Date(request.submittedAt).toLocaleDateString()} at {new Date(request.submittedAt).toLocaleTimeString()}
                        </p>
                        {request.reviewerComments && (
                          <div className={`p-3 rounded-lg text-sm ${
                            request.status === 'rejected' 
                              ? 'bg-red-50 border border-red-200' 
                              : 'bg-blue-50 border border-blue-200'
                          }`}>
                            <p className="font-semibold mb-1">
                              {request.status === 'rejected' ? '❌ Rejection Reason:' : '💬 Review Comments:'}
                            </p>
                            <p className={request.status === 'rejected' ? 'text-red-700' : 'text-blue-700'}>
                              {request.reviewerComments}
                            </p>
                            {request.status === 'rejected' && (
                              <div className="mt-2 p-2 bg-yellow-50 border border-yellow-200 rounded">
                                <p className="text-yellow-800 text-xs">
                                  💡 <strong>What to do next:</strong> You can submit a new request with the corrected information or additional documents based on the feedback above.
                                </p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                  {changeRequests.length === 0 && (
                    <div className="text-center py-8">
                      <Clock className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                      <p className="text-gray-500 text-lg">No active requests</p>
                      <p className="text-gray-400 text-sm">Submit a change request to get started</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Request History */}
            <Card className="shadow-lg border-0 bg-white/90 backdrop-blur-sm">
              <CardHeader className="bg-gradient-to-r from-green-50 to-blue-50 border-b">
                <CardTitle className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-blue-500 rounded-lg flex items-center justify-center">
                    <FileText className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">Request History</h3>
                    <p className="text-sm text-gray-600">Your last 5 completed requests (approved/rejected)</p>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {requestHistory.map((request: any) => {
                    const StatusIcon = statusIcons[request.status as keyof typeof statusIcons];
                    return (
                      <div key={request.id} className="border rounded-lg p-3 bg-gray-50">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-medium text-sm">{request.referenceNumber}</span>
                          <Badge className={`${statusColors[request.status as keyof typeof statusColors]} text-xs`}>
                            <StatusIcon className="w-3 h-3 mr-1" />
                            {request.status.replace('_', ' ').toUpperCase()}
                          </Badge>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <p><strong>Document:</strong> {getDocumentDisplayName(request.documentType)}</p>
                          <p><strong>Field:</strong> {request.fieldName}</p>
                          <p><strong>From:</strong> {request.currentValue || 'N/A'}</p>
                          <p><strong>To:</strong> {request.requestedValue}</p>
                        </div>
                        <p className="text-xs text-gray-500 mt-2">
                          📅 {new Date(request.submittedAt).toLocaleDateString()}
                          {request.reviewedAt && ` → Reviewed: ${new Date(request.reviewedAt).toLocaleDateString()}`}
                        </p>
                        {request.reviewerComments && (
                          <div className={`mt-2 p-2 rounded text-xs ${
                            request.status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'
                          }`}>
                            <strong>{request.status === 'rejected' ? 'Rejection Reason:' : 'Approval Note:'}</strong> {request.reviewerComments}
                          </div>
                        )}
                      </div>
                    );
                  })}
                  {requestHistory.length === 0 && (
                    <div className="text-center py-6">
                      <FileText className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                      <p className="text-gray-500">No history available</p>
                      <p className="text-gray-400 text-xs">Your completed requests will appear here</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* View Document Modal */}
      {viewModalOpen && viewDocument && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">{getDocumentDisplayName(viewDocument.documentType)} Details</h2>
              <Button variant="ghost" onClick={() => setViewModalOpen(false)}>
                <XCircle className="w-5 h-5" />
              </Button>
            </div>
            
            <div className="space-y-4">
              <div className="bg-blue-50 p-4 rounded-lg">
                <h3 className="font-semibold text-lg">{getDocumentDisplayName(viewDocument.documentType)}</h3>
                <p className="text-2xl font-bold text-blue-600 mt-2">{viewDocument.documentNumber}</p>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-600">Document Type</label>
                  <p className="text-sm">{getDocumentDisplayName(viewDocument.documentType)}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Status</label>
                  <p className="text-sm">
                    <Badge variant="default">Active</Badge>
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Document Number</label>
                  <p className="text-sm font-mono">{viewDocument.documentNumber}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Issue Date</label>
                  <p className="text-sm">{viewDocument.issueDate}</p>
                </div>
              </div>
              
              <div className="flex gap-4 pt-4">
                <Button 
                  onClick={() => handlePrintDocument(viewDocument)} 
                  className="flex-1"
                >
                  <Printer className="w-4 h-4 mr-2" />
                  Print Document
                </Button>
                <Button variant="outline" onClick={() => setViewModalOpen(false)}>
                  Close
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
