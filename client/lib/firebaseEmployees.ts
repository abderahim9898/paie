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
  Timestamp,
} from "firebase/firestore";
import { Employee } from "@shared/api";

const EMPLOYEES_COLLECTION = "employees";

export async function addEmployeeToFirebase(
  employee: Omit<Employee, "id" | "createdAt" | "updatedAt">
): Promise<Employee> {
  const now = new Date().toISOString();
  const docRef = await addDoc(collection(db, EMPLOYEES_COLLECTION), {
    ...employee,
    createdAt: now,
    updatedAt: now,
  });

  return {
    id: docRef.id,
    ...employee,
    createdAt: now,
    updatedAt: now,
  };
}

export async function addMultipleEmployeesToFirebase(
  employees: Omit<Employee, "id" | "createdAt" | "updatedAt">[]
): Promise<{ success: Employee[]; errors: { employee: any; error: string }[] }> {
  const results = {
    success: [] as Employee[],
    errors: [] as { employee: any; error: string }[],
  };

  const now = new Date().toISOString();

  for (const employee of employees) {
    try {
      const docRef = await addDoc(collection(db, EMPLOYEES_COLLECTION), {
        ...employee,
        createdAt: now,
        updatedAt: now,
      });

      results.success.push({
        id: docRef.id,
        ...employee,
        createdAt: now,
        updatedAt: now,
      });
    } catch (error: any) {
      results.errors.push({
        employee,
        error: error.message || "Failed to add employee",
      });
    }
  }

  return results;
}

export async function getEmployeesFromFirebase(): Promise<Employee[]> {
  const querySnapshot = await getDocs(
    collection(db, EMPLOYEES_COLLECTION)
  );
  return querySnapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  } as Employee));
}

export async function updateEmployeeInFirebase(
  id: string,
  updates: Partial<Employee>
): Promise<void> {
  const docRef = doc(db, EMPLOYEES_COLLECTION, id);
  await updateDoc(docRef, {
    ...updates,
    updatedAt: new Date().toISOString(),
  });
}

export async function deleteEmployeeFromFirebase(id: string): Promise<void> {
  const docRef = doc(db, EMPLOYEES_COLLECTION, id);
  await deleteDoc(docRef);
}

export async function checkEmailExists(email: string): Promise<boolean> {
  const q = query(
    collection(db, EMPLOYEES_COLLECTION),
    where("email", "==", email)
  );
  const querySnapshot = await getDocs(q);
  return !querySnapshot.empty;
}

export async function checkMatriculeExists(matricule: string): Promise<boolean> {
  const q = query(
    collection(db, EMPLOYEES_COLLECTION),
    where("matricule", "==", matricule)
  );
  const querySnapshot = await getDocs(q);
  return !querySnapshot.empty;
}
