import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Upload, AlertCircle, CheckCircle, X } from "lucide-react";
import { parseExcelFile, ParseResult } from "@/lib/excelParser";
import { addMultipleEmployeesToFirebase } from "@/lib/firebaseEmployees";
import { toast } from "sonner";

interface EmployeeUploadModalProps {
  onClose: () => void;
  onSuccess: (count: number) => void;
}

export default function EmployeeUploadModal({
  onClose,
  onSuccess,
}: EmployeeUploadModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [parseResult, setParseResult] = useState<ParseResult | null>(null);
  const [uploadResult, setUploadResult] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsLoading(true);
    try {
      const result = await parseExcelFile(file);
      setParseResult(result);

      if (result.errors.length > 0 && result.success.length === 0) {
        toast.error("No valid employees found in the file");
      }
    } catch (error: any) {
      toast.error(error.message || "Failed to parse Excel file");
      setParseResult(null);
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpload = async () => {
    if (!parseResult || parseResult.success.length === 0) {
      toast.error("No valid employees to upload");
      return;
    }

    setIsLoading(true);
    try {
      const result = await addMultipleEmployeesToFirebase(parseResult.success);
      setUploadResult(result);

      if (result.success.length > 0) {
        toast.success(
          `Successfully added ${result.success.length} employee(s)`
        );
        onSuccess(result.success.length);
      }

      if (result.errors.length > 0) {
        toast.error(
          `Failed to add ${result.errors.length} employee(s). See details below.`
        );
      }
    } catch (error: any) {
      toast.error(error.message || "Failed to upload employees");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownloadTemplate = () => {
    const template = [
      [
        "Matricule",
        "Full Name",
        "Email",
        "Phone",
        "Department",
        "Contract Type",
        "Monthly Salary",
        "Start Date",
      ],
      [
        "EMP001",
        "John Doe",
        "john@company.com",
        "+1 234 567 8900",
        "Engineering",
        "CDI",
        "3500",
        "2024-01-15",
      ],
      [
        "EMP002",
        "Jane Smith",
        "jane@company.com",
        "+1 234 567 8901",
        "HR",
        "CDI",
        "2800",
        "2024-02-01",
      ],
    ];

    const csv = template.map((row) => row.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "employee_template.csv";
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900">
            Upload Employees
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition text-gray-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {!parseResult && !uploadResult ? (
            <>
              <div className="space-y-4">
                <p className="text-sm text-gray-600">
                  Upload an Excel file (.xlsx, .xls) or CSV file with employee data.
                </p>

                <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
                  <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-900 font-medium mb-2">
                    Drag and drop your file here
                  </p>
                  <p className="text-sm text-gray-600 mb-4">
                    or click the button below
                  </p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                  <Button
                    variant="outline"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isLoading}
                  >
                    {isLoading ? "Processing..." : "Select File"}
                  </Button>
                </div>

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <p className="text-sm text-blue-900 mb-2">
                    <strong>File Format Requirements:</strong>
                  </p>
                  <ul className="text-sm text-blue-800 space-y-1">
                    <li>
                      • Required columns: Matricule, Full Name, Email, Department,
                      Contract Type, Monthly Salary, Start Date
                    </li>
                    <li>
                      • Optional columns: Phone
                    </li>
                    <li>
                      • Date format: YYYY-MM-DD
                    </li>
                    <li>
                      • Contract types: CDI, CDD, Stage, Freelance
                    </li>
                  </ul>
                </div>

                <Button
                  variant="outline"
                  onClick={handleDownloadTemplate}
                  className="w-full"
                >
                  Download Template
                </Button>
              </div>
            </>
          ) : null}

          {parseResult && !uploadResult ? (
            <div className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="bg-success/10 border border-success rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-1">
                    <CheckCircle className="w-5 h-5 text-success" />
                    <p className="font-medium text-success">Valid Employees</p>
                  </div>
                  <p className="text-2xl font-bold text-success">
                    {parseResult.success.length}
                  </p>
                </div>

                {parseResult.errors.length > 0 && (
                  <div className="bg-destructive/10 border border-destructive rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-1">
                      <AlertCircle className="w-5 h-5 text-destructive" />
                      <p className="font-medium text-destructive">Errors</p>
                    </div>
                    <p className="text-2xl font-bold text-destructive">
                      {parseResult.errors.length}
                    </p>
                  </div>
                )}
              </div>

              {parseResult.errors.length > 0 && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <p className="font-medium text-red-900 mb-3">
                    Validation Errors:
                  </p>
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {parseResult.errors.map((err, idx) => (
                      <div
                        key={idx}
                        className="text-sm text-red-800 bg-white p-2 rounded"
                      >
                        <p className="font-medium">Row {err.row}:</p>
                        <p>{err.error}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {parseResult.success.length > 0 && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <p className="font-medium text-blue-900 mb-3">
                    Preview of valid employees:
                  </p>
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {parseResult.success.slice(0, 5).map((emp, idx) => (
                      <div key={idx} className="text-sm text-blue-800 bg-white p-2 rounded">
                        <p>
                          <strong>{emp.fullName}</strong> ({emp.matricule}) - {emp.email}
                        </p>
                      </div>
                    ))}
                    {parseResult.success.length > 5 && (
                      <p className="text-sm text-blue-700 italic">
                        +{parseResult.success.length - 5} more employees...
                      </p>
                    )}
                  </div>
                </div>
              )}

              <div className="flex gap-4 justify-end pt-4 border-t border-gray-200">
                <Button
                  variant="outline"
                  onClick={() => {
                    setParseResult(null);
                    setUploadResult(null);
                    if (fileInputRef.current) {
                      fileInputRef.current.value = "";
                    }
                  }}
                >
                  Upload Different File
                </Button>
                <Button
                  onClick={handleUpload}
                  disabled={isLoading || parseResult.success.length === 0}
                >
                  {isLoading ? "Uploading..." : `Upload ${parseResult.success.length} Employee(s)`}
                </Button>
              </div>
            </div>
          ) : null}

          {uploadResult ? (
            <div className="space-y-4">
              {uploadResult.success.length > 0 && (
                <div className="bg-success/10 border border-success rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <CheckCircle className="w-5 h-5 text-success" />
                    <p className="font-medium text-success">
                      Successfully Added
                    </p>
                  </div>
                  <p className="text-2xl font-bold text-success mb-3">
                    {uploadResult.success.length} employee(s)
                  </p>
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {uploadResult.success.map((emp: any, idx: number) => (
                      <div
                        key={idx}
                        className="text-sm text-success bg-white p-2 rounded"
                      >
                        <p>
                          <strong>{emp.fullName}</strong> ({emp.matricule})
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {uploadResult.errors.length > 0 && (
                <div className="bg-destructive/10 border border-destructive rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <AlertCircle className="w-5 h-5 text-destructive" />
                    <p className="font-medium text-destructive">
                      Failed to Add
                    </p>
                  </div>
                  <p className="text-2xl font-bold text-destructive mb-3">
                    {uploadResult.errors.length} employee(s)
                  </p>
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {uploadResult.errors.map((err: any, idx: number) => (
                      <div
                        key={idx}
                        className="text-sm text-destructive bg-white p-2 rounded"
                      >
                        <p>
                          <strong>{err.employee.fullName}</strong>: {err.error}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex gap-4 justify-end pt-4 border-t border-gray-200">
                <Button onClick={onClose}>Close</Button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
