import { useState, useEffect } from "react";
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Plus, Edit2, Trash2, Search, Upload } from "lucide-react";
import { Employee } from "@shared/api";
import EmployeeUploadModal from "@/components/EmployeeUploadModal";
import {
  getEmployeesFromFirebase,
  addEmployeeToFirebase,
  updateEmployeeInFirebase,
  deleteEmployeeFromFirebase,
} from "@/lib/firebaseEmployees";
import { toast } from "sonner";

// Mock employee data
const MOCK_EMPLOYEES: Employee[] = [
  {
    id: "1",
    matricule: "EMP001",
    fullName: "Jean Dupont",
    email: "jean.dupont@company.com",
    phone: "+33 1 23 45 67 89",
    department: "Engineering",
    contractType: "CDI",
    monthlySalary: 3500,
    dailySalary: 175,
    startDate: "2020-01-15",
    benefits: ["Health Insurance", "Pension"],
    deductions: ["Tax", "Social Security"],
    status: "active",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "2",
    matricule: "EMP002",
    fullName: "Marie Martin",
    email: "marie.martin@company.com",
    phone: "+33 2 34 56 78 90",
    department: "HR",
    contractType: "CDI",
    monthlySalary: 2800,
    dailySalary: 140,
    startDate: "2021-06-01",
    benefits: ["Health Insurance", "Pension"],
    deductions: ["Tax", "Social Security"],
    status: "active",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

export default function EmployeesPage() {
  const [employees, setEmployees] = useState<Employee[]>(MOCK_EMPLOYEES);
  const [searchQuery, setSearchQuery] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadEmployees();
  }, []);

  const loadEmployees = async () => {
    try {
      setIsLoading(true);
      const firebaseEmployees = await getEmployeesFromFirebase();
      if (firebaseEmployees.length > 0) {
        setEmployees(firebaseEmployees);
      }
    } catch (error: any) {
      console.log("Using mock data (Firebase may not be configured)");
    } finally {
      setIsLoading(false);
    }
  };

  const filteredEmployees = employees.filter(
    (emp) =>
      emp.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      emp.matricule.toLowerCase().includes(searchQuery.toLowerCase()) ||
      emp.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleEdit = (employee: Employee) => {
    setEditingEmployee(employee);
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this employee?")) {
      try {
        await deleteEmployeeFromFirebase(id);
        setEmployees(employees.filter((emp) => emp.id !== id));
        toast.success("Employee deleted successfully");
      } catch (error: any) {
        toast.error(error.message || "Failed to delete employee");
      }
    }
  };

  const handleAddNew = () => {
    setEditingEmployee(null);
    setShowModal(true);
  };

  const handleUploadSuccess = (count: number) => {
    setShowUploadModal(false);
    loadEmployees();
    toast.success(`${count} employee(s) uploaded successfully!`);
  };

  const handleSave = async (formData: any) => {
    try {
      if (editingEmployee) {
        await updateEmployeeInFirebase(editingEmployee.id, {
          ...editingEmployee,
          ...formData,
        });
        setEmployees(
          employees.map((emp) =>
            emp.id === editingEmployee.id
              ? { ...emp, ...formData, updatedAt: new Date().toISOString() }
              : emp
          )
        );
        toast.success("Employee updated successfully");
      } else {
        const newEmployee = await addEmployeeToFirebase({
          ...formData,
          benefits: formData.benefits || [],
          deductions: formData.deductions || [],
        });
        setEmployees([...employees, newEmployee]);
        toast.success("Employee added successfully");
      }
      setShowModal(false);
    } catch (error: any) {
      toast.error(error.message || "Failed to save employee");
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Employees</h1>
            <p className="text-gray-600 mt-1">Manage your employee records</p>
          </div>
          <div className="flex gap-2 w-full sm:w-auto flex-col sm:flex-row">
            <Button
              onClick={() => setShowUploadModal(true)}
              variant="outline"
              className="w-full sm:w-auto"
            >
              <Upload className="w-4 h-4 mr-2" />
              Upload File
            </Button>
            <Button onClick={handleAddNew} className="w-full sm:w-auto">
              <Plus className="w-4 h-4 mr-2" />
              Add Employee
            </Button>
          </div>
        </div>

        {/* Search and Filter */}
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center gap-2 bg-gray-50 rounded-lg px-4 py-2">
            <Search className="w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search by name, email, or matricule..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1 bg-transparent outline-none text-gray-900 placeholder-gray-500"
            />
          </div>
        </div>

        {/* Employees Table */}
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Name</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Matricule</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Email</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Department</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Contract</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Salary</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Status</th>
                  <th className="px-6 py-4 text-right text-sm font-semibold text-gray-900">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredEmployees.map((employee) => (
                  <tr key={employee.id} className="border-b border-gray-200 hover:bg-gray-50 transition">
                    <td className="px-6 py-4">
                      <p className="font-medium text-gray-900">{employee.fullName}</p>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">{employee.matricule}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{employee.email}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{employee.department}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{employee.contractType}</td>
                    <td className="px-6 py-4 text-sm text-gray-900 font-medium">
                      ${employee.monthlySalary.toLocaleString()}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${
                          employee.status === "active"
                            ? "bg-success/10 text-success"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {employee.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleEdit(employee)}
                          className="p-2 hover:bg-gray-100 rounded-lg transition text-gray-600 hover:text-primary"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(employee.id)}
                          className="p-2 hover:bg-gray-100 rounded-lg transition text-gray-600 hover:text-destructive"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredEmployees.length === 0 && (
            <div className="px-6 py-12 text-center">
              <p className="text-gray-600">No employees found matching your search.</p>
            </div>
          )}
        </div>

        {/* Stats */}
        <div className="grid sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <p className="text-sm text-gray-600 mb-2">Total Employees</p>
            <p className="text-3xl font-bold text-gray-900">{employees.length}</p>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <p className="text-sm text-gray-600 mb-2">Active</p>
            <p className="text-3xl font-bold text-success">
              {employees.filter((e) => e.status === "active").length}
            </p>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <p className="text-sm text-gray-600 mb-2">Total Monthly Payroll</p>
            <p className="text-3xl font-bold text-gray-900">
              ${employees.reduce((sum, e) => sum + e.monthlySalary, 0).toLocaleString()}
            </p>
          </div>
        </div>

        {/* Add/Edit Modal */}
        {showModal && (
          <EmployeeModal
            employee={editingEmployee}
            onSave={handleSave}
            onClose={() => setShowModal(false)}
          />
        )}

        {/* Upload Modal */}
        {showUploadModal && (
          <EmployeeUploadModal
            onClose={() => setShowUploadModal(false)}
            onSuccess={handleUploadSuccess}
          />
        )}
      </div>
    </Layout>
  );
}

function EmployeeModal({
  employee,
  onSave,
  onClose,
}: {
  employee: Employee | null;
  onSave: (data: any) => Promise<void>;
  onClose: () => void;
}) {
  const [formData, setFormData] = useState(
    employee || {
      matricule: "",
      fullName: "",
      email: "",
      phone: "",
      department: "Engineering",
      contractType: "CDI",
      monthlySalary: 0,
      dailySalary: 0,
      startDate: "",
      benefits: [],
      deductions: [],
      status: "active",
    }
  );
  const [isLoading, setIsLoading] = useState(false);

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
            {employee ? "Edit Employee" : "Add Employee"}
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
                Matricule
              </label>
              <input
                type="text"
                value={formData.matricule}
                onChange={(e) =>
                  setFormData({ ...formData, matricule: e.target.value })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-2">
                Full Name
              </label>
              <input
                type="text"
                value={formData.fullName}
                onChange={(e) =>
                  setFormData({ ...formData, fullName: e.target.value })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-2">
                Email
              </label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-2">
                Phone
              </label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) =>
                  setFormData({ ...formData, phone: e.target.value })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-2">
                Department
              </label>
              <input
                type="text"
                value={formData.department}
                onChange={(e) =>
                  setFormData({ ...formData, department: e.target.value })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-2">
                Contract Type
              </label>
              <select
                value={formData.contractType}
                onChange={(e) =>
                  setFormData({ ...formData, contractType: e.target.value as any })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="CDI">CDI</option>
                <option value="CDD">CDD</option>
                <option value="Stage">Stage</option>
                <option value="Freelance">Freelance</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-2">
                Monthly Salary
              </label>
              <input
                type="number"
                value={formData.monthlySalary}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    monthlySalary: parseFloat(e.target.value),
                  })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-2">
                Start Date
              </label>
              <input
                type="date"
                value={formData.startDate}
                onChange={(e) =>
                  setFormData({ ...formData, startDate: e.target.value })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                required
              />
            </div>
          </div>

          <div className="flex gap-4 justify-end pt-4 border-t border-gray-200">
            <Button variant="outline" onClick={onClose} disabled={isLoading}>
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading
                ? employee
                  ? "Updating..."
                  : "Adding..."
                : employee
                ? "Update Employee"
                : "Add Employee"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
