import { Employee } from "@shared/api";

export interface ParsedEmployee {
  matricule: string;
  fullName: string;
  email: string;
  phone?: string;
  department: string;
  contractType: string;
  monthlySalary: number;
  dailySalary?: number;
  startDate: string;
  status?: string;
}

export interface ParseResult {
  success: ParsedEmployee[];
  errors: {
    row: number;
    data: any;
    error: string;
  }[];
}

export async function parseExcelFile(file: File): Promise<ParseResult> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = async (event) => {
      try {
        const data = event.target?.result as ArrayBuffer;
        const XLSX = await import("xlsx");
        
        const workbook = XLSX.read(data, { type: "array" });
        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(worksheet) as any[];

        const result: ParseResult = {
          success: [],
          errors: [],
        };

        rows.forEach((row, index) => {
          const rowNumber = index + 2; // +2 because of header and 0-based indexing

          try {
            const employee = validateEmployeeData(row, rowNumber);
            result.success.push(employee);
          } catch (error: any) {
            result.errors.push({
              row: rowNumber,
              data: row,
              error: error.message,
            });
          }
        });

        resolve(result);
      } catch (error: any) {
        reject(new Error(`Failed to parse Excel file: ${error.message}`));
      }
    };

    reader.onerror = () => {
      reject(new Error("Failed to read file"));
    };

    reader.readAsArrayBuffer(file);
  });
}

function validateEmployeeData(row: any, rowNumber: number): ParsedEmployee {
  const errors: string[] = [];

  const matricule = String(row.matricule || row.Matricule || "").trim();
  if (!matricule) {
    errors.push("Matricule is required");
  }

  const fullName = String(row.fullName || row["Full Name"] || row.name || row.Name || "").trim();
  if (!fullName) {
    errors.push("Full Name is required");
  }

  const email = String(row.email || row.Email || "").trim();
  if (!email) {
    errors.push("Email is required");
  } else if (!isValidEmail(email)) {
    errors.push("Invalid email format");
  }

  const department = String(row.department || row.Department || "").trim();
  if (!department) {
    errors.push("Department is required");
  }

  const contractType = String(row.contractType || row["Contract Type"] || "CDI").trim();
  if (!["CDI", "CDD", "Stage", "Freelance"].includes(contractType)) {
    errors.push(
      `Invalid contract type. Must be one of: CDI, CDD, Stage, Freelance. Got: ${contractType}`
    );
  }

  const monthlySalaryStr = String(row.monthlySalary || row["Monthly Salary"] || row.salary || row.Salary || "0").trim();
  const monthlySalary = parseFloat(monthlySalaryStr);
  if (isNaN(monthlySalary) || monthlySalary < 0) {
    errors.push("Monthly Salary must be a valid positive number");
  }

  const startDateStr = String(row.startDate || row["Start Date"] || "").trim();
  if (!startDateStr) {
    errors.push("Start Date is required");
  } else if (!isValidDate(startDateStr)) {
    errors.push(
      `Invalid date format: ${startDateStr}. Expected format: YYYY-MM-DD`
    );
  }

  if (errors.length > 0) {
    throw new Error(`Row ${rowNumber}: ${errors.join("; ")}`);
  }

  const phone = String(row.phone || row.Phone || "").trim() || undefined;

  return {
    matricule,
    fullName,
    email,
    phone,
    department,
    contractType: contractType as any,
    monthlySalary,
    dailySalary: monthlySalary / 20,
    startDate: startDateStr,
    status: "active",
  };
}

function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

function isValidDate(dateString: string): boolean {
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (!dateRegex.test(dateString)) {
    return false;
  }
  const date = new Date(dateString);
  return date instanceof Date && !isNaN(date.getTime());
}
