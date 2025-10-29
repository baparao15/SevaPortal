import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { 
  FileText, 
  Users, 
  Clock, 
  CheckCircle, 
  XCircle, 
  AlertCircle,
  Download,
  Eye,
  User,
  Calendar,
  MessageSquare
} from "lucide-react";

interface ChangeRequest {
  id: number;
  referenceNumber: string;
  userName: string;
  userAadhaar: string;
  documentType: string;
  fieldName: string;
  currentValue: string;
  requestedValue: string;
  reason: string;
  status: string;
  priority: string;
  submittedAt: string;
  supportingDocuments?: Array<{
    id: number;
    fileName: string;
    filePath: string;
    fileType: string;
    fileSize: number;
  }>;
}

const statusColors = {
  'pending': 'bg-yellow-100 text-yellow-800',
  'under_review': 'bg-blue-100 text-blue-800',
  'approved': 'bg-green-100 text-green-800',
  'rejected': 'bg-red-100 text-red-800',
};

const priorityColors = {
  'low': 'bg-gray-100 text-gray-800',
  'medium': 'bg-blue-100 text-blue-800',
  'high': 'bg-orange-100 text-orange-800',
  'urgent': 'bg-red-100 text-red-800',
};

export default function GovernmentDashboard() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedRequest, setSelectedRequest] = useState<ChangeRequest | null>(null);
  const [reviewComments, setReviewComments] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');

  // Fetch pending change requests
  const { data: changeRequests = [] } = useQuery({
    queryKey: ['/api/change-requests/pending', filterStatus],
    queryFn: () => {
      const url = filterStatus === 'all' 
        ? '/api/change-requests/all' 
        : `/api/change-requests/by-status/${filterStatus}`;
      return apiRequest('GET', url).then(res => res.json());
    },
  });

  // Fetch change requests
  const { data: allRequests = [] } = useQuery({
    queryKey: ['/api/change-requests/all'],
    queryFn: () => apiRequest('GET', '/api/change-requests/all').then(res => res.json()),
  });

  // Fetch all change request history
  const { data: allHistory = [] } = useQuery({
    queryKey: ['/api/change-requests/all-history'],
    queryFn: () => apiRequest('GET', '/api/change-requests/all-history').then(res => res.json()),
  });

  // Fetch dashboard statistics
  const { data: stats } = useQuery({
    queryKey: ['/api/admin/dashboard-stats'],
    queryFn: () => apiRequest('GET', '/api/admin/dashboard-stats').then(res => res.json()),
  });

  // Review request mutation
  const reviewRequestMutation = useMutation({
    mutationFn: async (data: { requestId: number; action: 'approve' | 'reject'; comments: string }) => {
      const response = await apiRequest('POST', '/api/change-requests/review', {
        requestId: data.requestId,
        action: data.action,
        comments: data.comments,
      });
      return response.json();
    },
    onSuccess: (data, variables) => {
      toast({
        title: `Request ${variables.action === 'approve' ? 'Approved' : 'Rejected'}`,
        description: `Request has been ${variables.action}d successfully.`,
      });
      setSelectedRequest(null);
      setReviewComments('');
      queryClient.invalidateQueries({ queryKey: ['/api/change-requests/pending'] });
      queryClient.invalidateQueries({ queryKey: ['/api/change-requests/all'] });
      queryClient.invalidateQueries({ queryKey: ['/api/change-requests/all-history'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/dashboard-stats'] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to process request",
        variant: "destructive",
      });
    },
  });

  const handleReviewRequest = (action: 'approve' | 'reject') => {
    if (!selectedRequest) return;
    
    reviewRequestMutation.mutate({
      requestId: selectedRequest.id,
      action,
      comments: reviewComments,
    });
  };

  const downloadDocument = async (filePath: string, fileName: string) => {
    try {
      const response = await apiRequest('GET', `/api/documents/download/${encodeURIComponent(filePath)}`);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      toast({
        title: "Success",
        description: `Downloaded ${fileName}`,
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to download document",
        variant: "destructive",
      });
    }
  };

  const viewDocument = async (filePath: string, fileName: string) => {
    try {
      const response = await apiRequest('GET', `/api/documents/download/${encodeURIComponent(filePath)}`);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      
      // Open in new tab for viewing
      const newWindow = window.open(url, '_blank');
      if (!newWindow) {
        toast({
          title: "Error",
          description: "Please allow popups to view documents",
          variant: "destructive",
        });
      }
      
      // Clean up after a delay
      setTimeout(() => {
        window.URL.revokeObjectURL(url);
      }, 1000);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to view document",
        variant: "destructive",
      });
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Government Dashboard</h1>
          <p className="text-gray-600">Review and manage citizen document change requests</p>
        </div>

        {/* Statistics Cards */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Pending Requests</p>
                    <p className="text-2xl font-bold text-yellow-600">{stats.pendingRequests}</p>
                  </div>
                  <Clock className="w-8 h-8 text-yellow-600" />
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Under Review</p>
                    <p className="text-2xl font-bold text-blue-600">{stats.underReviewRequests}</p>
                  </div>
                  <AlertCircle className="w-8 h-8 text-blue-600" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Approved Today</p>
                    <p className="text-2xl font-bold text-green-600">{stats.approvedToday}</p>
                  </div>
                  <CheckCircle className="w-8 h-8 text-green-600" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Total Users</p>
                    <p className="text-2xl font-bold text-gray-600">{stats.totalUsers}</p>
                  </div>
                  <Users className="w-8 h-8 text-gray-600" />
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Requests List */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="w-5 h-5" />
                    Change Requests
                  </CardTitle>
                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="px-3 py-1 border rounded-md text-sm"
                  >
                    <option value="all">All Requests</option>
                    <option value="pending">Pending</option>
                    <option value="under_review">Under Review</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {changeRequests.map((request: ChangeRequest) => (
                    <div 
                      key={request.id} 
                      className={`border rounded-lg p-4 cursor-pointer transition-all ${
                        selectedRequest?.id === request.id ? 'border-blue-500 bg-blue-50' : 'hover:shadow-md'
                      }`}
                      onClick={() => setSelectedRequest(request)}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium text-blue-600">{request.referenceNumber}</span>
                        <div className="flex gap-2">
                          <Badge className={priorityColors[request.priority as keyof typeof priorityColors]}>
                            {request.priority}
                          </Badge>
                          <Badge className={statusColors[request.status as keyof typeof statusColors]}>
                            {request.status.replace('_', ' ')}
                          </Badge>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <p className="text-gray-600">Citizen: <span className="font-medium">{request.userName}</span></p>
                          <p className="text-gray-600">Document: <span className="font-medium">{request.documentType}</span></p>
                        </div>
                        <div>
                          <p className="text-gray-600">Field: <span className="font-medium">{request.fieldName}</span></p>
                          <p className="text-gray-600">Submitted: <span className="font-medium">
                            {new Date(request.submittedAt).toLocaleDateString()}
                          </span></p>
                        </div>
                      </div>

                      <div className="mt-2 text-sm">
                        <p className="text-gray-600">
                          <span className="font-medium">Current:</span> {request.currentValue}
                        </p>
                        <p className="text-gray-600">
                          <span className="font-medium">Requested:</span> {request.requestedValue}
                        </p>
                      </div>

                      {request.supportingDocuments && request.supportingDocuments.length > 0 && (
                        <div className="mt-2">
                          <p className="text-xs text-gray-500">
                            {request.supportingDocuments.length} supporting document(s) attached
                          </p>
                        </div>
                      )}
                    </div>
                  ))}
                  
                  {changeRequests.length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                      No requests found for the selected filter.
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Request Details */}
          <div>
            {selectedRequest ? (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Request Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <h4 className="font-medium text-gray-900 mb-2">Citizen Information</h4>
                    <div className="bg-gray-50 p-3 rounded-md space-y-1 text-sm">
                      <p><User className="w-4 h-4 inline mr-2" />{selectedRequest.userName}</p>
                      <p><FileText className="w-4 h-4 inline mr-2" />Aadhaar: {selectedRequest.userAadhaar}</p>
                      <p><Calendar className="w-4 h-4 inline mr-2" />
                        Submitted: {new Date(selectedRequest.submittedAt).toLocaleString()}
                      </p>
                    </div>
                  </div>

                  <div>
                    <h4 className="font-medium text-gray-900 mb-2">Change Details</h4>
                    <div className="space-y-2 text-sm">
                      <p><strong>Document:</strong> {selectedRequest.documentType}</p>
                      <p><strong>Field:</strong> {selectedRequest.fieldName}</p>
                      <p><strong>Current Value:</strong> {selectedRequest.currentValue}</p>
                      <p><strong>Requested Value:</strong> {selectedRequest.requestedValue}</p>
                      <p><strong>Reason:</strong> {selectedRequest.reason}</p>
                    </div>
                  </div>

                  {selectedRequest.supportingDocuments && selectedRequest.supportingDocuments.length > 0 && (
                    <div>
                      <h4 className="font-medium text-gray-900 mb-2">Supporting Documents</h4>
                      <div className="space-y-2">
                        {selectedRequest.supportingDocuments.map((doc) => (
                          <div key={doc.id} className="flex items-center justify-between p-2 border rounded">
                            <div className="flex-1">
                              <p className="text-sm font-medium">{doc.fileName}</p>
                              <p className="text-xs text-gray-500">
                                {doc.fileType} • {formatFileSize(doc.fileSize)}
                              </p>
                            </div>
                            <div className="flex gap-1">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => downloadDocument(doc.filePath, doc.fileName)}
                              >
                                <Download className="w-3 h-3" />
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => viewDocument(doc.filePath, doc.fileName)}
                                title="View Document"
                              >
                                <Eye className="w-3 h-3" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {selectedRequest.status === 'pending' && (
                    <div>
                      <h4 className="font-medium text-gray-900 mb-2">Review Comments</h4>
                      <Textarea
                        value={reviewComments}
                        onChange={(e) => setReviewComments(e.target.value)}
                        placeholder="Add your review comments..."
                        className="mb-3"
                      />
                      <div className="flex gap-2">
                        <Button
                          onClick={() => handleReviewRequest('approve')}
                          disabled={reviewRequestMutation.isPending}
                          className="bg-green-600 hover:bg-green-700"
                        >
                          <CheckCircle className="w-4 h-4 mr-2" />
                          Approve
                        </Button>
                        <Button
                          onClick={() => handleReviewRequest('reject')}
                          disabled={reviewRequestMutation.isPending}
                          variant="destructive"
                        >
                          <XCircle className="w-4 h-4 mr-2" />
                          Reject
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="p-6 text-center text-gray-500">
                  <MessageSquare className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                  <p>Select a request to view details</p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {/* Complete History Section */}
        <div className="mt-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5" />
                Complete Request History
              </CardTitle>
              <p className="text-sm text-gray-600">All change requests processed by the system</p>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {allHistory.map((request: any) => (
                  <div key={request.id} className="border rounded-lg p-3 bg-gray-50">
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <span className="font-medium text-sm">{request.referenceNumber}</span>
                        <span className="text-xs text-gray-500 ml-2">by {request.userName} ({request.userAadhaar})</span>
                      </div>
                      <Badge className={statusColors[request.status as keyof typeof statusColors]}>
                        {request.status.replace('_', ' ').toUpperCase()}
                      </Badge>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-xs mb-2">
                      <p><strong>Document:</strong> {request.documentType}</p>
                      <p><strong>Field:</strong> {request.fieldName}</p>
                      <p><strong>Change:</strong> {request.currentValue || 'N/A'} → {request.requestedValue}</p>
                    </div>
                    <p className="text-xs text-gray-500">
                      📅 {new Date(request.submittedAt).toLocaleDateString()}
                      {request.reviewedAt && ` → Reviewed: ${new Date(request.reviewedAt).toLocaleDateString()}`}
                    </p>
                    {request.reviewerComments && (
                      <div className={`mt-2 p-2 rounded text-xs ${
                        request.status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'
                      }`}>
                        <strong>Comments:</strong> {request.reviewerComments}
                      </div>
                    )}
                  </div>
                ))}
                {allHistory.length === 0 && (
                  <p className="text-gray-500 text-center py-4">No history available</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
