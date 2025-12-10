import { useState, useEffect } from "react";
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import {
  Plus,
  Download,
  FileText,
  CheckCircle,
  Clock,
  DollarSign,
} from "lucide-react";
import {
  getPayrollRecordsFromFirebase,
  createPayrollRecordToFirebase,
  updatePayrollRecordInFirebase,
  calculatePayrollSummary,
} from "@/lib/firebasePayroll";
import { getEmployeesFromFirebase } from "@/lib/firebaseEmployees";
import { PayrollRecord, Employee } from "@shared/api";
import { toast } from "sonner";

export default function PayrollPage() {
  const [payrollRecords, setPayrollRecords] = useState<PayrollRecord[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState(
    new Date().toISOString().substring(0, 7)
  );
  const [showModal, setShowModal] = useState(false);
  const [selectedPayroll, setSelectedPayroll] = useState<PayrollRecord | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [payroll, emps] = await Promise.all([
        getPayrollRecordsFromFirebase(),
        getEmployeesFromFirebase(),
      ]);

      setPayrollRecords(payroll);
      setEmployees(emps);
    } catch (error: any) {
      console.log("Error loading payroll data");
      toast.error("Failed to load payroll data");
    } finally {
      setIsLoading(false);
    }
  };

  const filteredRecords = payrollRecords.filter(
    (record) =>
      record.periodStart.substring(0, 7) === selectedMonth ||
      record.periodEnd.substring(0, 7) === selectedMonth
  );

  const summary = calculatePayrollSummary(filteredRecords);

  const handleAddPayroll = async (formData: any) => {
    try {
      if (selectedPayroll) {
        await updatePayrollRecordInFirebase(selectedPayroll.id, formData);
        setPayrollRecords(
          payrollRecords.map((p) =>
            p.id === selectedPayroll.id ? { ...p, ...formData } : p
          )
        );
        toast.success("Payroll record updated");
      } else {
        const newRecord = await createPayrollRecordToFirebase(formData);
        setPayrollRecords([...payrollRecords, newRecord]);
        toast.success("Payroll record created");
      }
      setShowModal(false);
      setSelectedPayroll(null);
    } catch (error: any) {
      toast.error(error.message || "Failed to save payroll");
    }
  };

  const handleStatusChange = async (id: string, status: PayrollRecord["status"]) => {
    try {
      await updatePayrollRecordInFirebase(id, { status });
      setPayrollRecords(
        payrollRecords.map((p) => (p.id === id ? { ...p, status } : p))
      );
      toast.success("Status updated");
    } catch (error: any) {
      toast.error("Failed to update status");
    }
  };

  const exportPayrollCSV = () => {
    const csv =
      "Employee ID,Period Start,Period End,Base Salary,Overtime Amount,Bonuses,Deductions,Net Salary,Status\n";
    let content = csv;

    filteredRecords.forEach((record) => {
      content += `${record.employeeId},${record.periodStart},${record.periodEnd},${record.baseSalary},${record.overtimeAmount},${record.bonuses},${record.deductions},${record.netSalary},${record.status}\n`;
    });

    const blob = new Blob([content], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `payroll_${selectedMonth}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
    toast.success("Payroll exported");
  };

  const getEmployeeName = (employeeId: string) => {
    const emp = employees.find((e) => e.id === employeeId);
    return emp?.fullName || employeeId;
  };

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Payroll Management</h1>
            <p className="text-gray-600 mt-1">Generate and manage payroll records</p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={exportPayrollCSV}
              className="w-full sm:w-auto"
            >
              <Download className="w-4 h-4 mr-2" />
              Export
            </Button>
            <Button
              onClick={() => {
                setSelectedPayroll(null);
                setShowModal(true);
              }}
              className="w-full sm:w-auto"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Payroll
            </Button>
          </div>
        </div>

        {/* Month Selector */}
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <label className="text-sm font-medium text-gray-900">
              Select Month:
            </label>
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <span className="text-sm text-gray-600">
              {filteredRecords.length} record(s)
            </span>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-2">Total Employees</p>
                <p className="text-2xl font-bold text-gray-900">
                  {summary.totalEmployees}
                </p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-2">Base Salary</p>
                <p className="text-2xl font-bold text-gray-900">
                  ${(summary.totalBaseSalary / 1000).toFixed(0)}k
                </p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-2">Bonuses</p>
                <p className="text-2xl font-bold text-success">
                  ${(summary.totalBonuses / 1000).toFixed(0)}k
                </p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-2">Deductions</p>
                <p className="text-2xl font-bold text-destructive">
                  ${(summary.totalDeductions / 1000).toFixed(0)}k
                </p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-2">Net Salary</p>
                <p className="text-2xl font-bold text-primary">
                  ${(summary.totalNetSalary / 1000).toFixed(0)}k
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Payroll Table */}
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                    Employee
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                    Period
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                    Base Salary
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                    Bonuses
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                    Deductions
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                    Net Salary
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
                      {getEmployeeName(record.employeeId)}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {record.periodStart} to {record.periodEnd}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900 font-medium">
                      ${record.baseSalary.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-sm text-success font-medium">
                      ${record.bonuses.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-sm text-destructive font-medium">
                      ${record.deductions.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-sm text-primary font-bold">
                      ${record.netSalary.toLocaleString()}
                    </td>
                    <td className="px-6 py-4">
                      <select
                        value={record.status}
                        onChange={(e) =>
                          handleStatusChange(
                            record.id,
                            e.target.value as PayrollRecord["status"]
                          )
                        }
                        className={`px-3 py-1 rounded-full text-xs font-medium border-0 cursor-pointer ${
                          record.status === "paid"
                            ? "bg-success/10 text-success"
                            : record.status === "approved"
                            ? "bg-info/10 text-info"
                            : "bg-warning/10 text-warning"
                        }`}
                      >
                        <option value="draft">Draft</option>
                        <option value="approved">Approved</option>
                        <option value="paid">Paid</option>
                      </select>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => {
                          setSelectedPayroll(record);
                          setShowModal(true);
                        }}
                        className="text-primary hover:underline text-sm font-medium"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredRecords.length === 0 && (
            <div className="px-6 py-12 text-center">
              <FileText className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-600">No payroll records for {selectedMonth}</p>
            </div>
          )}
        </div>

        {/* Payroll Modal */}
        {showModal && (
          <PayrollModal
            payroll={selectedPayroll}
            employees={employees}
            onSave={handleAddPayroll}
            onClose={() => {
              setShowModal(false);
              setSelectedPayroll(null);
            }}
          />
        )}
      </div>
    </Layout>
  );
}

interface PayrollModalProps {
  payroll: PayrollRecord | null;
  employees: Employee[];
  onSave: (data: any) => Promise<void>;
  onClose: () => void;
}

function PayrollModal({ payroll, employees, onSave, onClose }: PayrollModalProps) {
  const [formData, setFormData] = useState(
    payroll || {
      employeeId: "",
      periodStart: new Date().toISOString().substring(0, 10),
      periodEnd: new Date().toISOString().substring(0, 10),
      baseSalary: 0,
      overtime: 0,
      overtimeAmount: 0,
      bonuses: 0,
      deductions: 0,
      netSalary: 0,
      status: "draft" as const,
    }
  );
  const [isLoading, setIsLoading] = useState(false);

  const calculateNetSalary = () => {
    const baseSal = formData.baseSalary || 0;
    const overtime = formData.overtimeAmount || 0;
    const bonus = formData.bonuses || 0;
    const deduct = formData.deductions || 0;
    const net = baseSal + overtime + bonus - deduct;
    setFormData({ ...formData, netSalary: Math.max(0, isNaN(net) ? 0 : net) });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await onSave(formData);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900">
            {payroll ? "View Payroll" : "Create Payroll"}
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition text-gray-600"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-2">
                Employee
              </label>
              <select
                value={formData.employeeId}
                onChange={(e) =>
                  setFormData({ ...formData, employeeId: e.target.value })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                required
                disabled={!!payroll}
              >
                <option value="">Select Employee</option>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.fullName} ({emp.matricule})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-2">
                Period Start
              </label>
              <input
                type="date"
                value={formData.periodStart}
                onChange={(e) =>
                  setFormData({ ...formData, periodStart: e.target.value })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-2">
                Period End
              </label>
              <input
                type="date"
                value={formData.periodEnd}
                onChange={(e) =>
                  setFormData({ ...formData, periodEnd: e.target.value })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-2">
                Base Salary
              </label>
              <input
                type="number"
                value={formData.baseSalary || 0}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  setFormData({
                    ...formData,
                    baseSalary: isNaN(val) ? 0 : val,
                  });
                }}
                onBlur={calculateNetSalary}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-2">
                Overtime Amount
              </label>
              <input
                type="number"
                value={formData.overtimeAmount || 0}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  setFormData({
                    ...formData,
                    overtimeAmount: isNaN(val) ? 0 : val,
                  });
                }}
                onBlur={calculateNetSalary}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-2">
                Bonuses
              </label>
              <input
                type="number"
                value={formData.bonuses || 0}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  setFormData({
                    ...formData,
                    bonuses: isNaN(val) ? 0 : val,
                  });
                }}
                onBlur={calculateNetSalary}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-2">
                Deductions
              </label>
              <input
                type="number"
                value={formData.deductions || 0}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  setFormData({
                    ...formData,
                    deductions: isNaN(val) ? 0 : val,
                  });
                }}
                onBlur={calculateNetSalary}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-2">
                Net Salary
              </label>
              <div className="px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-900 font-semibold">
                ${isNaN(formData.netSalary) ? 0 : formData.netSalary.toLocaleString()}
              </div>
            </div>
          </div>

          <div className="flex gap-4 justify-end pt-4 border-t border-gray-200">
            <Button variant="outline" onClick={onClose} disabled={isLoading}>
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? "Saving..." : payroll ? "Update" : "Create"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
