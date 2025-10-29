import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Download, FileText, Calendar, User, MapPin, Phone, Mail, Printer } from "lucide-react";

interface ViewDocumentModalProps {
  open: boolean;
  onClose: () => void;
  document: any;
  documentType: string;
}

export default function ViewDocumentModal({
  open,
  onClose,
  document,
  documentType,
}: ViewDocumentModalProps) {
  if (!document) return null;

  const getDocumentTitle = () => {
    const titles: { [key: string]: string } = {
      aadhaar: "Aadhaar Card",
      pan: "PAN Card",
      voterId: "Voter ID Card",
      drivingLicense: "Driving License",
      rationCard: "Ration Card",
    };
    return titles[documentType] || "Document";
  };

  const getDocumentNumber = () => {
    switch (documentType) {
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

  const handleDownload = () => {
    // Simulate PDF download
    const element = document.createElement("a");
    const file = new Blob([`${getDocumentTitle()} - ${document.name}\nDocument Number: ${getDocumentNumber()}`], {
      type: "text/plain",
    });
    element.href = URL.createObjectURL(file);
    element.download = `${documentType}_${document.name.replace(/\s+/g, "_")}.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const handlePrint = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const printContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>${getDocumentTitle()} - ${document.name}</title>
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
            <div class="document-title">${getDocumentTitle()}</div>
            <div>Ministry of Electronics & Information Technology</div>
          </div>

          <div class="document-number">
            Document Number: ${getDocumentNumber()}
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

          ${document.email || document.phone ? `
          <div class="section">
            <div class="section-title">Contact Information</div>
            ${document.email ? `
            <div class="field">
              <div class="field-label">Email:</div>
              <div class="field-value">${document.email}</div>
            </div>` : ''}
            ${document.phone ? `
            <div class="field">
              <div class="field-label">Phone:</div>
              <div class="field-value">${document.phone}</div>
            </div>` : ''}
          </div>` : ''}

          <div class="section">
            <div class="section-title">Document Information</div>
            <div class="field">
              <div class="field-label">Document Type:</div>
              <div class="field-value">${getDocumentTitle()}</div>
            </div>
            <div class="field">
              <div class="field-label">Document Number:</div>
              <div class="field-value">${getDocumentNumber()}</div>
            </div>
            ${document.issueDate ? `
            <div class="field">
              <div class="field-label">Issue Date:</div>
              <div class="field-value">${document.issueDate}</div>
            </div>` : ''}
            ${document.expiryDate ? `
            <div class="field">
              <div class="field-label">Expiry Date:</div>
              <div class="field-value">${document.expiryDate}</div>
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

  const formatDate = (dateString: string) => {
    if (!dateString) return "N/A";
    try {
      return new Date(dateString).toLocaleDateString();
    } catch {
      return dateString;
    }
  };

  const renderDocumentSpecificFields = () => {
    switch (documentType) {
      case "aadhaar":
        return (
          <>
            <div className="info-row">
              <span className="info-label">Gender:</span>
              <span className="info-value">{document.gender || "N/A"}</span>
            </div>
            <div className="info-row">
              <span className="info-label">Father's Name:</span>
              <span className="info-value">{document.fatherName || "N/A"}</span>
            </div>
            <div className="info-row">
              <span className="info-label">Email:</span>
              <span className="info-value">{document.email || "N/A"}</span>
            </div>
            <div className="info-row">
              <span className="info-label">Phone:</span>
              <span className="info-value">{document.phone || "N/A"}</span>
            </div>
          </>
        );
      
      case "pan":
        return (
          <div className="info-row">
            <span className="info-label">Father's Name:</span>
            <span className="info-value">{document.fatherName || "N/A"}</span>
          </div>
        );
      
      case "voterId":
        return (
          <>
            <div className="info-row">
              <span className="info-label">Gender:</span>
              <span className="info-value">{document.gender || "N/A"}</span>
            </div>
            <div className="info-row">
              <span className="info-label">Father's Name:</span>
              <span className="info-value">{document.fatherName || "N/A"}</span>
            </div>
            <div className="info-row">
              <span className="info-label">Constituency:</span>
              <span className="info-value">{document.constituency || "N/A"}</span>
            </div>
          </>
        );
      
      case "drivingLicense":
        return (
          <>
            <div className="info-row">
              <span className="info-label">Father's Name:</span>
              <span className="info-value">{document.fatherName || "N/A"}</span>
            </div>
            <div className="info-row">
              <span className="info-label">Vehicle Class:</span>
              <span className="info-value">{document.vehicleClass || "N/A"}</span>
            </div>
            <div className="info-row">
              <span className="info-label">Expiry Date:</span>
              <span className="info-value">{document.expiryDate || "N/A"}</span>
            </div>
          </>
        );
      
      case "rationCard":
        return (
          <>
            <div className="info-row">
              <span className="info-label">Family Members:</span>
              <span className="info-value">{document.familyMembers || "N/A"}</span>
            </div>
            <div className="info-row">
              <span className="info-label">Category:</span>
              <span className="info-value">
                <Badge variant="secondary">{document.category || "N/A"}</Badge>
              </span>
            </div>
          </>
        );
      
      default:
        return null;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <FileText className="w-6 h-6 text-primary" />
            {getDocumentTitle()} Details
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Header Card */}
          <Card>
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">{getDocumentTitle()}</CardTitle>
                <Badge className="status-verified">VERIFIED</Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-center p-6 bg-gradient-to-br from-primary/5 to-primary/10 rounded-lg">
                <div className="text-2xl font-bold text-primary mb-2">
                  {getDocumentNumber()}
                </div>
                <div className="text-lg font-semibold">{document.name}</div>
              </div>
            </CardContent>
          </Card>

          {/* Personal Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="w-5 h-5" />
                Personal Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="info-row">
                <span className="info-label">Full Name:</span>
                <span className="info-value">{document.name}</span>
              </div>
              
              <div className="info-row">
                <span className="info-label">Date of Birth:</span>
                <span className="info-value">{document.dateOfBirth || "N/A"}</span>
              </div>

              {renderDocumentSpecificFields()}
            </CardContent>
          </Card>

          {/* Address Information */}
          {document.address && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="w-5 h-5" />
                  Address Information
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="info-row">
                  <span className="info-label">Address:</span>
                  <span className="info-value">{document.address}</span>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Document Metadata */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="w-5 h-5" />
                Document Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="info-row">
                <span className="info-label">Document Number:</span>
                <span className="info-value font-mono">{getDocumentNumber()}</span>
              </div>
              
              {document.issueDate && (
                <div className="info-row">
                  <span className="info-label">Issue Date:</span>
                  <span className="info-value">{document.issueDate}</span>
                </div>
              )}
              
              <div className="info-row">
                <span className="info-label">Last Updated:</span>
                <span className="info-value">{formatDate(document.lastUpdated)}</span>
              </div>
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="flex gap-4 pt-4">
            <Button onClick={handlePrint} className="flex-1 government-button">
              <Printer className="w-4 h-4 mr-2" />
              Print Document
            </Button>
            <Button onClick={handleDownload} variant="outline" className="flex-1">
              <Download className="w-4 h-4 mr-2" />
              Download PDF
            </Button>
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
