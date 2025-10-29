import { useState } from "react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { 
  FileText, 
  Edit, 
  Eye, 
  CreditCard, 
  Vote, 
  Car, 
  ShoppingCart,
  CheckCircle,
  Clock,
  AlertCircle,
  Bell,
  LogOut
} from "lucide-react";
import Header from "@/components/Header";
import DocumentCard from "@/components/document-card";
import EditDocumentModal from "@/components/edit-document-modal";
import ViewDocumentModal from "@/components/view-document-modal";

export default function UserDashboard() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [viewModal, setViewModal] = useState({ open: false, document: null, type: "" });
  const [editModal, setEditModal] = useState({ open: false, document: null, type: "" });

  const { data: authData, isLoading: authLoading } = useQuery({
    queryKey: ["/api/auth/me"],
    retry: false,
  });

  const { data: documentsData, isLoading: documentsLoading } = useQuery({
    queryKey: ["/api/documents/my-documents"],
    enabled: !!authData?.user,
  });

  const { data: changeRequestsData } = useQuery({
    queryKey: ["/api/change-requests/my-requests"],
    enabled: !!authData?.user,
  });

  const logoutMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/auth/logout"),
    onSuccess: () => {
      queryClient.clear();
      toast({
        title: "Logged out successfully",
        description: "You have been securely logged out.",
      });
      // Force redirect to login page
      setTimeout(() => {
        window.location.href = "/";
      }, 1000);
    },
    onError: () => {
      // Even if logout fails, clear client state and redirect
      queryClient.clear();
      window.location.href = "/";
    },
  });

  const getDocumentIcon = (type: string) => {
    switch (type) {
      case 'aadhaar': return CreditCard;
      case 'pan': return FileText;
      case 'voterId': return Vote;
      case 'drivingLicense': return Car;
      case 'rationCard': return ShoppingCart;
      default: return FileText;
    }
  };

  const getDocumentDisplayName = (type: string) => {
    switch (type) {
      case 'aadhaar': return 'Aadhaar Card';
      case 'pan': return 'PAN Card';
      case 'voterId': return 'Voter ID';
      case 'drivingLicense': return 'Driving License';
      case 'rationCard': return 'Ration Card';
      default: return type;
    }
  };

  const getDocumentStatus = (type: string) => {
    return "verified";
  };

  const handleViewDocument = (type: string, document: any) => {
    setViewModal({ open: true, document, type });
  };

  const handleEditDocument = (type: string, document: any) => {
    setEditModal({ open: true, document, type });
  };

  const handlePrintDocument = (type: string, document: any) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const getDocumentTitle = (type: string) => {
      const titles: { [key: string]: string } = {
        aadhaar: "Aadhaar Card",
        pan: "PAN Card",
        voterId: "Voter ID Card",
        drivingLicense: "Driving License",
        rationCard: "Ration Card",
      };
      return titles[type] || "Document";
    };

    const getDocumentNumber = (type: string, document: any) => {
      switch (type) {
        case "aadhaar":
          return document.aadhaarNumber;
        case "pan":
          return document.panNumber;
        case "voterId":
          return document.voterIdNumber;
        case "drivingLicense":
          return document.licenseNumber;
        case "rationCard":
          return document.rationCardNumber;
        default:
          return "N/A";
      }
    };

    const printContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>${getDocumentTitle(type)} - ${document.name}</title>
          <style>
            body {
              font-family: 'Times New Roman', serif;
              margin: 0;
              padding: 40px;
              background: white;
              color: #000;
            }
            .header {
              text-align: center;
              border-bottom: 3px solid #000;
              padding-bottom: 20px;
              margin-bottom: 30px;
            }
            .govt-logo {
              font-size: 24px;
              font-weight: bold;
              color: #000080;
              margin-bottom: 10px;
            }
            .document-title {
              font-size: 28px;
              font-weight: bold;
              margin: 20px 0;
              text-transform: uppercase;
            }
            .document-number {
              font-size: 20px;
              font-weight: bold;
              background: #f0f0f0;
              padding: 10px;
              border: 2px solid #000;
              margin: 20px 0;
              text-align: center;
            }
            .section {
              margin: 30px 0;
              border: 1px solid #ccc;
              padding: 20px;
            }
            .section-title {
              font-size: 18px;
              font-weight: bold;
              background: #e0e0e0;
              padding: 10px;
              margin: -20px -20px 15px -20px;
              border-bottom: 1px solid #ccc;
            }
            .field {
              display: flex;
              margin: 10px 0;
              padding: 8px 0;
              border-bottom: 1px dotted #ccc;
            }
            .field-label {
              font-weight: bold;
              width: 200px;
              flex-shrink: 0;
            }
            .field-value {
              flex: 1;
            }
            .footer {
              margin-top: 50px;
              text-align: center;
              font-size: 12px;
              color: #666;
              border-top: 1px solid #ccc;
              padding-top: 20px;
            }
            .official-seal {
              position: absolute;
              top: 100px;
              right: 50px;
              width: 100px;
              height: 100px;
              border: 2px solid #000080;
              border-radius: 50%;
              display: flex;
              align-items: center;
              justify-content: center;
              font-size: 12px;
              font-weight: bold;
              text-align: center;
              color: #000080;
            }
            @media print {
              body { margin: 0; padding: 20px; }
              .no-print { display: none; }
            }
          </style>
        </head>
        <body>
          <div class="official-seal">
            GOVERNMENT<br>OF<br>INDIA
          </div>
          
          <div class="header">
            <div class="govt-logo">🇮🇳 GOVERNMENT OF INDIA</div>
            <div class="document-title">${getDocumentTitle(type)}</div>
            <div>Ministry of Electronics & Information Technology</div>
          </div>

          <div class="document-number">
            Document Number: ${getDocumentNumber(type, document)}
          </div>

          <div class="section">
            <div class="section-title">Personal Information</div>
            <div class="field">
              <div class="field-label">Full Name:</div>
              <div class="field-value">${document.name || 'N/A'}</div>
            </div>
            <div class="field">
              <div class="field-label">Date of Birth:</div>
              <div class="field-value">${document.dateOfBirth || 'N/A'}</div>
            </div>
            ${document.gender ? `
            <div class="field">
              <div class="field-label">Gender:</div>
              <div class="field-value">${document.gender}</div>
            </div>` : ''}
            ${document.fatherName ? `
            <div class="field">
              <div class="field-label">Father's Name:</div>
              <div class="field-value">${document.fatherName}</div>
            </div>` : ''}
          </div>

          ${document.address ? `
          <div class="section">
            <div class="section-title">Address Information</div>
            <div class="field">
              <div class="field-label">Address:</div>
              <div class="field-value">${document.address}</div>
            </div>
          </div>` : ''}

          <div class="section">
            <div class="section-title">Document Information</div>
            <div class="field">
              <div class="field-label">Document Type:</div>
              <div class="field-value">${getDocumentTitle(type)}</div>
            </div>
            <div class="field">
              <div class="field-label">Document Number:</div>
              <div class="field-value">${getDocumentNumber(type, document)}</div>
            </div>
            ${document.issueDate ? `
            <div class="field">
              <div class="field-label">Issue Date:</div>
              <div class="field-value">${document.issueDate}</div>
            </div>` : ''}
          </div>

          <div class="footer">
            <p><strong>This is a digitally generated document from the Government of India Digital Document Services Portal</strong></p>
            <p>Generated on: ${new Date().toLocaleString()}</p>
            <p>For verification, visit: https://digitaldocs.gov.in/verify</p>
          </div>
        </body>
      </html>
    `;

    printWindow.document.write(printContent);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
    printWindow.close();
  };

  if (authLoading || documentsLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-orange-50 to-blue-50">
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading your documents...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-blue-50">
      <Header user={authData?.user} userType="user" />
      
      <div className="container mx-auto p-6 space-y-6">
        <div className="bg-gradient-to-r from-orange-50 to-orange-100 rounded-lg p-6 border border-orange-200">
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                Welcome, {authData?.user?.name}!
              </h1>
              <p className="text-gray-600">
                Manage your government documents and track change requests in one secure place.
              </p>
              {authData?.user?.aadhaarNumber && (
                <div className="mt-4 inline-flex items-center px-3 py-1 rounded-full bg-orange-600 text-white text-sm font-medium">
                  Aadhaar: ****-****-{authData.user.aadhaarNumber.slice(-4)}
                </div>
              )}
            </div>
            <Button 
              variant="outline" 
              onClick={() => logoutMutation.mutate()}
              disabled={logoutMutation.isPending}
              className="flex items-center gap-2 text-red-600 border-red-300 hover:bg-red-50"
            >
              <LogOut className="w-4 h-4" />
              {logoutMutation.isPending ? "Logging out..." : "Logout"}
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Documents</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {documentsData?.documents ? Object.keys(documentsData.documents).length : 0}
                  </p>
                </div>
                <FileText className="w-8 h-8 text-orange-600" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Active Documents</p>
                  <p className="text-2xl font-bold text-green-600">
                    {documentsData?.documents ? Object.values(documentsData.documents).filter((doc: any) => doc).length : 0}
                  </p>
                </div>
                <CheckCircle className="w-8 h-8 text-green-600" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Pending Requests</p>
                  <p className="text-2xl font-bold text-yellow-600">
                    {changeRequestsData ? changeRequestsData.filter((req: any) => req.status === 'pending').length : 0}
                  </p>
                </div>
                <Clock className="w-8 h-8 text-yellow-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Your Documents</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {documentsData?.documents && Object.entries(documentsData.documents).map(([type, document]: [string, any]) => {
              if (!document) return null;
              
              return (
                <DocumentCard
                  key={type}
                  document={document}
                  documentType={type}
                  title={getDocumentDisplayName(type)}
                  status={getDocumentStatus(type)}
                  onView={() => handleViewDocument(type, document)}
                  onEdit={() => handleEditDocument(type, document)}
                />
              );
            })}
          </div>
        </div>

        {changeRequestsData && Array.isArray(changeRequestsData) && changeRequestsData.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Bell className="w-5 h-5 mr-2" />
                Recent Change Requests
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {changeRequestsData.slice(0, 3).map((request: any) => (
                  <div key={request.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div>
                      <p className="font-medium text-gray-900">
                        {getDocumentDisplayName(request.documentType)} - {request.fieldToUpdate}
                      </p>
                      <p className="text-sm text-gray-600">
                        {new Date(request.submittedAt).toLocaleDateString()}
                        {request.referenceId && (
                          <span className="ml-2 text-orange-600">ID: {request.referenceId}</span>
                        )}
                      </p>
                    </div>
                    <Badge 
                      className={
                        request.status === 'approved' ? 'bg-green-100 text-green-800' :
                        request.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-red-100 text-red-800'
                      }
                    >
                      {request.status}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Logout Section */}
        <Card className="border-red-200">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-medium text-gray-900">Session Management</h3>
                <p className="text-sm text-gray-600">Securely logout from your government portal session</p>
              </div>
              <Button 
                variant="destructive" 
                onClick={() => logoutMutation.mutate()}
                disabled={logoutMutation.isPending}
                className="flex items-center"
              >
                <LogOut className="w-4 h-4 mr-2" />
                {logoutMutation.isPending ? "Logging out..." : "Logout"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
      
      <ViewDocumentModal
        open={viewModal.open}
        onClose={() => setViewModal({ open: false, document: null, type: "" })}
        document={viewModal.document}
        documentType={viewModal.type}
      />

      <EditDocumentModal
        open={editModal.open}
        onClose={() => setEditModal({ open: false, document: null, type: "" })}
        document={editModal.document}
        documentType={editModal.type}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ["/api/user/documents"] });
          queryClient.invalidateQueries({ queryKey: ["/api/user/change-requests"] });
          setEditModal({ open: false, document: null, type: "" });
        }}
      />
    </div>
  );
}