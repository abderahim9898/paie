import { useState, useEffect } from "react";
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { Download, Calendar, Users, Clock } from "lucide-react";
import { getEmployeesFromFirebase } from "@/lib/firebaseEmployees";
import { getAttendanceRecordsFromFirebase } from "@/lib/firebaseAttendance";
import { getPayrollRecordsFromFirebase } from "@/lib/firebasePayroll";
import { Employee, AttendanceRecord, PayrollRecord } from "@shared/api";
import { toast } from "sonner";

interface ReportData {
  employees: Employee[];
  attendance: AttendanceRecord[];
  payroll: PayrollRecord[];
}

export default function ReportsPage() {
  const [reportData, setReportData] = useState<ReportData>({
    employees: [],
    attendance: [],
    payroll: [],
  });
  const [isLoading, setIsLoading] = useState(true);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [reportType, setReportType] = useState<"attendance" | "payroll" | "employee">(
    "attendance"
  );

  useEffect(() => {
    loadReportData();
  }, []);

  const loadReportData = async () => {
    try {
      setIsLoading(true);
      const [employees, attendance, payroll] = await Promise.all([
        getEmployeesFromFirebase(),
        getAttendanceRecordsFromFirebase(),
        getPayrollRecordsFromFirebase(),
      ]);

      setReportData({ employees, attendance, payroll });
    } catch (error: any) {
      console.log("Error loading report data:", error.message);
      toast.error("Failed to load report data");
    } finally {
      setIsLoading(false);
    }
  };

  const getFilteredAttendanceData = () => {
    let filtered = reportData.attendance;
    if (startDate) {
      filtered = filtered.filter((a) => a.date >= startDate);
    }
    if (endDate) {
      filtered = filtered.filter((a) => a.date <= endDate);
    }
    return filtered;
  };

  const getFilteredPayrollData = () => {
    let filtered = reportData.payroll;
    if (startDate) {
      filtered = filtered.filter((p) => p.periodStart >= startDate);
    }
    if (endDate) {
      filtered = filtered.filter((p) => p.periodEnd <= endDate);
    }
    return filtered;
  };

  const getAttendanceChartData = () => {
    const filtered = getFilteredAttendanceData();
    const byEmployee: { [key: string]: number } = {};
    const byStatus: { [key: string]: number } = { present: 0, late: 0, absent: 0 };

    filtered.forEach((record) => {
      byEmployee[record.employeeId] = (byEmployee[record.employeeId] || 0) + 1;
      byStatus[record.status] = (byStatus[record.status] || 0) + 1;
    });

    return {
      byEmployee: Object.entries(byEmployee).map(([name, value]) => ({
        name: `Employee ${name}`,
        records: value,
      })),
      byStatus: Object.entries(byStatus).map(([name, value]) => ({
        name: name.charAt(0).toUpperCase() + name.slice(1),
        value,
      })),
    };
  };

  const getPayrollChartData = () => {
    const filtered = getFilteredPayrollData();
    const byStatus: { [key: string]: number } = { draft: 0, approved: 0, paid: 0 };
    const byMonth: { [key: string]: number } = {};

    filtered.forEach((record) => {
      byStatus[record.status] = (byStatus[record.status] || 0) + 1;
      const month = record.periodStart.substring(0, 7);
      byMonth[month] = (byMonth[month] || 0) + record.baseSalary;
    });

    return {
      byStatus: Object.entries(byStatus).map(([name, value]) => ({
        name: name.charAt(0).toUpperCase() + name.slice(1),
        value,
      })),
      byMonth: Object.entries(byMonth)
        .sort()
        .map(([month, total]) => ({
          month,
          total: Math.round(total),
        })),
    };
  };

  const getEmployeeChartData = () => {
    const byDepartment: { [key: string]: number } = {};
    const byStatus: { [key: string]: number } = { active: 0, inactive: 0, "on-leave": 0 };

    reportData.employees.forEach((emp) => {
      byDepartment[emp.department] = (byDepartment[emp.department] || 0) + 1;
      byStatus[emp.status] = (byStatus[emp.status] || 0) + 1;
    });

    return {
      byDepartment: Object.entries(byDepartment).map(([name, value]) => ({
        name,
        employees: value,
      })),
      byStatus: Object.entries(byStatus).map(([name, value]) => ({
        name: name.charAt(0).toUpperCase() + name.slice(1),
        value,
      })),
    };
  };

  const exportToCSV = () => {
    let csv = "";
    let data: any[] = [];

    if (reportType === "attendance") {
      const filtered = getFilteredAttendanceData();
      csv = "Employee ID,Date,Entry Time,Exit Time,Total Hours,Overtime,Status\n";
      data = filtered;
      filtered.forEach((record) => {
        csv += `${record.employeeId},${record.date},${record.entryTime},${record.exitTime},${record.totalHours},${record.overtime},${record.status}\n`;
      });
    } else if (reportType === "payroll") {
      const filtered = getFilteredPayrollData();
      csv =
        "Employee ID,Period Start,Period End,Base Salary,Bonuses,Deductions,Net Salary,Status\n";
      filtered.forEach((record) => {
        csv += `${record.employeeId},${record.periodStart},${record.periodEnd},${record.baseSalary},${record.bonuses},${record.deductions},${record.netSalary},${record.status}\n`;
      });
    } else {
      csv = "Name,Email,Department,Contract Type,Monthly Salary,Status\n";
      reportData.employees.forEach((emp) => {
        csv += `${emp.fullName},${emp.email},${emp.department},${emp.contractType},${emp.monthlySalary},${emp.status}\n`;
      });
    }

    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${reportType}_report_${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
    toast.success("Report exported successfully");
  };

  const COLORS = ["#0066CC", "#00B4D8", "#90E0EF", "#CAF0F8"];

  const attendanceData = getAttendanceChartData();
  const payrollData = getPayrollChartData();
  const employeeData = getEmployeeChartData();

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Reports & Analytics</h1>
            <p className="text-gray-600 mt-1">View insights and generate reports</p>
          </div>
          <Button onClick={exportToCSV} className="w-full sm:w-auto">
            <Download className="w-4 h-4 mr-2" />
            Export Report
          </Button>
        </div>

        {/* Report Type Selector */}
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <label className="text-sm font-medium text-gray-900">Report Type:</label>
            <div className="flex gap-2 flex-wrap">
              {(["attendance", "payroll", "employee"] as const).map((type) => (
                <button
                  key={type}
                  onClick={() => setReportType(type)}
                  className={`px-4 py-2 rounded-lg font-medium transition ${
                    reportType === type
                      ? "bg-primary text-white"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Date Range Filter */}
        {reportType !== "employee" && (
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <label className="text-sm font-medium text-gray-900">
                Date Range:
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="Start Date"
              />
              <span className="text-gray-400">to</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="End Date"
              />
              {(startDate || endDate) && (
                <button
                  onClick={() => {
                    setStartDate("");
                    setEndDate("");
                  }}
                  className="text-sm text-primary hover:underline font-medium"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        )}

        {/* Summary Cards */}
        {reportType === "attendance" && (
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 mb-2">Total Records</p>
                  <p className="text-3xl font-bold text-gray-900">
                    {getFilteredAttendanceData().length}
                  </p>
                </div>
                <Clock className="w-12 h-12 text-primary/20" />
              </div>
            </div>
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 mb-2">Avg Hours/Day</p>
                  <p className="text-3xl font-bold text-gray-900">
                    {(
                      getFilteredAttendanceData().reduce((sum, r) => sum + r.totalHours, 0) /
                        (getFilteredAttendanceData().length || 1)
                    ).toFixed(1)}
                    h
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
                    {getFilteredAttendanceData().reduce((sum, r) => sum + r.overtime, 0).toFixed(1)}
                    h
                  </p>
                </div>
                <Calendar className="w-12 h-12 text-warning/20" />
              </div>
            </div>
          </div>
        )}

        {reportType === "payroll" && (
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <p className="text-sm text-gray-600 mb-2">Total Payroll</p>
              <p className="text-3xl font-bold text-gray-900">
                ${getFilteredPayrollData().reduce((sum, r) => sum + r.baseSalary, 0).toLocaleString()}
              </p>
            </div>
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <p className="text-sm text-gray-600 mb-2">Total Deductions</p>
              <p className="text-3xl font-bold text-destructive">
                ${getFilteredPayrollData().reduce((sum, r) => sum + r.deductions, 0).toLocaleString()}
              </p>
            </div>
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <p className="text-sm text-gray-600 mb-2">Net Salary</p>
              <p className="text-3xl font-bold text-success">
                ${getFilteredPayrollData().reduce((sum, r) => sum + r.netSalary, 0).toLocaleString()}
              </p>
            </div>
          </div>
        )}

        {reportType === "employee" && (
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <p className="text-sm text-gray-600 mb-2">Total Employees</p>
              <p className="text-3xl font-bold text-gray-900">
                {reportData.employees.length}
              </p>
            </div>
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <p className="text-sm text-gray-600 mb-2">Active Employees</p>
              <p className="text-3xl font-bold text-success">
                {reportData.employees.filter((e) => e.status === "active").length}
              </p>
            </div>
          </div>
        )}

        {/* Charts */}
        <div className="grid lg:grid-cols-2 gap-6">
          {reportType === "attendance" && (
            <>
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <h3 className="font-semibold text-gray-900 mb-4">Attendance by Employee</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={attendanceData.byEmployee}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="records" fill="#0066CC" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <h3 className="font-semibold text-gray-900 mb-4">Attendance Status</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={attendanceData.byStatus}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) =>
                        `${name} ${(percent * 100).toFixed(0)}%`
                      }
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {attendanceData.byStatus.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </>
          )}

          {reportType === "payroll" && (
            <>
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <h3 className="font-semibold text-gray-900 mb-4">Payroll by Month</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={payrollData.byMonth}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip formatter={(value) => `$${value.toLocaleString()}`} />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="total"
                      stroke="#0066CC"
                      name="Total Salary"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <h3 className="font-semibold text-gray-900 mb-4">Payroll Status</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={payrollData.byStatus}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) =>
                        `${name} ${(percent * 100).toFixed(0)}%`
                      }
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {payrollData.byStatus.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </>
          )}

          {reportType === "employee" && (
            <>
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <h3 className="font-semibold text-gray-900 mb-4">
                  Employees by Department
                </h3>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={employeeData.byDepartment}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="employees" fill="#0066CC" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <h3 className="font-semibold text-gray-900 mb-4">Employees by Status</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={employeeData.byStatus}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) =>
                        `${name} ${(percent * 100).toFixed(0)}%`
                      }
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {employeeData.byStatus.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </>
          )}
        </div>
      </div>
    </Layout>
  );
}
