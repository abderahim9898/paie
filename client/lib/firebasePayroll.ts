import { db } from "./firebase";
import {
  collection,
  addDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  doc,
  query,
  where,
} from "firebase/firestore";
import { PayrollRecord } from "@shared/api";

const PAYROLL_COLLECTION = "payroll";

export async function createPayrollRecordToFirebase(
  record: Omit<PayrollRecord, "id" | "createdAt" | "updatedAt">
): Promise<PayrollRecord> {
  const now = new Date().toISOString();
  const docRef = await addDoc(collection(db, PAYROLL_COLLECTION), {
    ...record,
    createdAt: now,
    updatedAt: now,
  });

  return {
    id: docRef.id,
    ...record,
    createdAt: now,
    updatedAt: now,
  };
}

export async function getPayrollRecordsFromFirebase(): Promise<PayrollRecord[]> {
  const querySnapshot = await getDocs(collection(db, PAYROLL_COLLECTION));
  return querySnapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  } as PayrollRecord));
}

export async function getPayrollByEmployeeFromFirebase(
  employeeId: string
): Promise<PayrollRecord[]> {
  const q = query(
    collection(db, PAYROLL_COLLECTION),
    where("employeeId", "==", employeeId)
  );
  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  } as PayrollRecord));
}

export async function getPayrollByPeriodFromFirebase(
  startDate: string,
  endDate: string
): Promise<PayrollRecord[]> {
  const allRecords = await getPayrollRecordsFromFirebase();
  return allRecords.filter(
    (record) => record.periodStart >= startDate && record.periodEnd <= endDate
  );
}

export async function updatePayrollRecordInFirebase(
  id: string,
  updates: Partial<PayrollRecord>
): Promise<void> {
  const docRef = doc(db, PAYROLL_COLLECTION, id);
  await updateDoc(docRef, {
    ...updates,
    updatedAt: new Date().toISOString(),
  });
}

export async function deletePayrollRecordFromFirebase(id: string): Promise<void> {
  const docRef = doc(db, PAYROLL_COLLECTION, id);
  await deleteDoc(docRef);
}

export interface PayrollSummary {
  totalEmployees: number;
  totalBaseSalary: number;
  totalDeductions: number;
  totalBonuses: number;
  totalNetSalary: number;
  averageSalary: number;
}

export function calculatePayrollSummary(records: PayrollRecord[]): PayrollSummary {
  return {
    totalEmployees: records.length,
    totalBaseSalary: records.reduce((sum, r) => sum + r.baseSalary, 0),
    totalDeductions: records.reduce((sum, r) => sum + r.deductions, 0),
    totalBonuses: records.reduce((sum, r) => sum + r.bonuses, 0),
    totalNetSalary: records.reduce((sum, r) => sum + r.netSalary, 0),
    averageSalary:
      records.length > 0
        ? records.reduce((sum, r) => sum + r.baseSalary, 0) / records.length
        : 0,
  };
}
