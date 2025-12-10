import { useState, useEffect } from "react";
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Upload, Download, Calendar, Clock, Users, Trash2 } from "lucide-react";
import { AttendanceRecord } from "@shared/api";
import { generateAttendanceTemplate, parseAttendanceExcel } from "@/lib/excelGenerator";
import {
  getAttendanceRecordsFromFirebase,
  addMultipleAttendanceRecordsToFirebase,
  deleteAttendanceRecordFromFirebase,
} from "@/lib/firebaseAttendance";
import { toast } from "sonner";

export default function AttendancePage() {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [selectedDate, setSelectedDate] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadAttendanceRecords();
  }, []);

  const loadAttendanceRecords = async () => {
    try {
      setIsLoading(true);
      const firebaseRecords = await getAttendanceRecordsFromFirebase();
      setRecords(firebaseRecords);
    } catch (error: any) {
      console.log("Using empty data (Firebase may not be configured)");
      setRecords([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadError("");
      const newRecords: Omit<AttendanceRecord, "id" | "createdAt" | "updatedAt">[] = [];

      if (file.name.endsWith(".csv")) {
        const reader = new FileReader();
        reader.onload = async (event) => {
          try {
            const csv = event.target?.result as string;
            const lines = csv.split("\n");

            for (let i = 1; i < lines.length; i++) {
              if (!lines[i].trim()) continue;

              const values = lines[i].split(",");
              const entryTime = values[2].trim();
              const exitTime = values[3].trim();
              const breaks = parseInt(values[4] || "0");

              const [entryH, entryM] = entryTime.split(":").map(Number);
              const [exitH, exitM] = exitTime.split(":").map(Number);
              const totalMinutes = (exitH * 60 + exitM) - (entryH * 60 + entryM) - breaks;
              const totalHours = Math.round((totalMinutes / 60) * 10) / 10;

              const record: Omit<AttendanceRecord, "id" | "createdAt" | "updatedAt"> = {
                employeeId: values[0].trim(),
                date: values[1].trim(),
                entryTime,
                exitTime,
                breaks,
                totalHours,
                overtime: totalHours > 8 ? totalHours - 8 : 0,
                status: "present",
              };

              newRecords.push(record);
            }

            await saveToFirebase(newRecords);
          } catch (error) {
            setUploadError("Error parsing CSV file. Please check the format.");
            toast.error("Error parsing CSV file");
          }
        };
        reader.readAsText(file);
      } else if (file.name.endsWith(".xlsx") || file.name.endsWith(".xls")) {
        const data = await parseAttendanceExcel(file);

        for (let i = 0; i < data.length; i++) {
          const row = data[i];
          const entryTime = String(row["Entry Time"] || row[2] || "").trim();
          const exitTime = String(row["Exit Time"] || row[3] || "").trim();
          const breaks = parseInt(String(row["Breaks (minutes)"] || row[4] || "0"));

          const [entryH, entryM] = entryTime.split(":").map(Number);
          const [exitH, exitM] = exitTime.split(":").map(Number);
          const totalMinutes = (exitH * 60 + exitM) - (entryH * 60 + entryM) - breaks;
          const totalHours = Math.round((totalMinutes / 60) * 10) / 10;

          const record: Omit<AttendanceRecord, "id" | "createdAt" | "updatedAt"> = {
            employeeId: String(row["Employee ID"] || row[0] || "").trim(),
            date: String(row["Date"] || row[1] || "").trim(),
            entryTime,
            exitTime,
            breaks,
            totalHours,
            overtime: totalHours > 8 ? totalHours - 8 : 0,
            status: "present",
          };

          newRecords.push(record);
        }

        await saveToFirebase(newRecords);
      } else {
        setUploadError("Please upload a CSV or Excel file (.csv, .xlsx, .xls)");
        toast.error("Invalid file format");
      }
    } catch (error: any) {
      setUploadError(error.message || "Error uploading file. Please try again.");
      toast.error(error.message || "Error uploading file");
    }
  };

  const saveToFirebase = async (
    recordsToSave: Omit<AttendanceRecord, "id" | "createdAt" | "updatedAt">[]
  ) => {
    try {
      const result = await addMultipleAttendanceRecordsToFirebase(recordsToSave);

      if (result.success.length > 0) {
        setRecords([...records, ...result.success]);
        toast.success(`Successfully imported ${result.success.length} record(s)`);
      }

      if (result.errors.length > 0) {
        toast.error(`Failed to import ${result.errors.length} record(s)`);
      }
    } catch (error: any) {
      setUploadError(error.message || "Error saving records to Firebase");
      toast.error(error.message || "Error saving records");
    }
  };

  const handleDeleteRecord = async (id: string) => {
    if (
      !confirm(
        "Are you sure you want to delete this attendance record?"
      )
    ) {
      return;
    }

    try {
      await deleteAttendanceRecordFromFirebase(id);
      setRecords(records.filter((r) => r.id !== id));
      toast.success("Attendance record deleted");
    } catch (error: any) {
      toast.error(error.message || "Failed to delete record");
    }
  };

  const filteredRecords = selectedDate
    ? records.filter((record) => record.date === selectedDate)
    : records;

  const downloadTemplate = async () => {
    try {
      await generateAttendanceTemplate();
      toast.success("Template downloaded successfully");
    } catch (error: any) {
      toast.error(error.message || "Failed to download template");
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Attendance</h1>
            <p className="text-gray-600 mt-1">Track and manage employee attendance</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <Button
              variant="outline"
              onClick={downloadTemplate}
              className="w-full sm:w-auto"
            >
              <Download className="w-4 h-4 mr-2" />
              Download Template
            </Button>
            <label>
              <input
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={handleFileUpload}
                className="hidden"
              />
              <Button className="w-full sm:w-auto cursor-pointer" asChild>
                <span>
                  <Upload className="w-4 h-4 mr-2" />
                  Upload File
                </span>
              </Button>
            </label>
          </div>
        </div>

        {/* Error Message */}
        {uploadError && (
          <div className="bg-destructive/10 border border-destructive text-destructive px-4 py-3 rounded-lg">
            {uploadError}
          </div>
        )}

        {/* Date Filter */}
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <label className="text-sm font-medium text-gray-900">
              Filter by Date (optional):
            </label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
            />
            {selectedDate && (
              <button
                onClick={() => setSelectedDate("")}
                className="text-sm text-primary hover:underline font-medium"
              >
                Clear Filter
              </button>
            )}
            <span className="text-sm text-gray-600">
              {filteredRecords.length} record(s)
              {selectedDate ? ` on ${selectedDate}` : " total"}
            </span>
          </div>
        </div>

        {/* Stats */}
        <div className="grid sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-2">Total Records</p>
                <p className="text-3xl font-bold text-gray-900">{records.length}</p>
              </div>
              <Clock className="w-12 h-12 text-primary/20" />
            </div>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-2">Avg Hours/Day</p>
                <p className="text-3xl font-bold text-gray-900">
                  {(records.reduce((sum, r) => sum + r.totalHours, 0) / (records.length || 1)).toFixed(1)}h
                </p>
              </div>
              <Users className="w-12 h-12 text-info/20" />
            </div>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-2">Total Overtime</p>
                <p className="text-3xl font-bold text-gray-900">
                  {records.reduce((sum, r) => sum + r.overtime, 0).toFixed(1)}h
                </p>
              </div>
              <Calendar className="w-12 h-12 text-warning/20" />
            </div>
          </div>
        </div>

        {/* Attendance Table */}
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                    Employee ID
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                    Entry Time
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                    Exit Time
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                    Breaks
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                    Total Hours
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                    Overtime
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                    Status
                  </th>
                  <th className="px-6 py-4 text-right text-sm font-semibold text-gray-900">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredRecords.map((record) => (
                  <tr
                    key={record.id}
                    className="border-b border-gray-200 hover:bg-gray-50 transition"
                  >
                    <td className="px-6 py-4 font-medium text-gray-900">
                      {record.employeeId}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {record.entryTime}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {record.exitTime}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {record.breaks} min
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900 font-medium">
                      {record.totalHours}h
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900 font-medium">
                      {record.overtime > 0 ? `${record.overtime}h` : "-"}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${
                          record.status === "present"
                            ? "bg-success/10 text-success"
                            : record.status === "late"
                            ? "bg-warning/10 text-warning"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {record.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => handleDeleteRecord(record.id)}
                        className="p-2 hover:bg-gray-100 rounded-lg transition text-gray-600 hover:text-destructive"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredRecords.length === 0 && (
            <div className="px-6 py-12 text-center">
              <p className="text-gray-600">No attendance records for {selectedDate}</p>
            </div>
          )}
        </div>

        {/* File Format Guide */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
          <h3 className="font-semibold text-blue-900 mb-3">File Format Guide</h3>
          <p className="text-sm text-blue-800 mb-4">
            Your file should have the following columns:
          </p>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <p className="font-medium text-blue-900 text-sm mb-2">CSV Format</p>
              <code className="block bg-white p-4 rounded border border-blue-200 text-xs font-mono text-gray-900 overflow-x-auto">
                {`Employee ID,Date,Entry Time,Exit Time,Breaks (minutes)
EMP001,2024-01-15,08:30,17:00,60
EMP002,2024-01-15,09:00,17:30,60`}
              </code>
            </div>
            <div>
              <p className="font-medium text-blue-900 text-sm mb-2">Excel Format (.xlsx)</p>
              <code className="block bg-white p-4 rounded border border-blue-200 text-xs font-mono text-gray-900">
                {`Column Headers:
A: Employee ID
B: Date
C: Entry Time
D: Exit Time
E: Breaks (minutes)

Example:
EMP001 | 2024-01-15 | 08:30 | 17:00 | 60`}
              </code>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
