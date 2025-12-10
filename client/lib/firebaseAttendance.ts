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
import { AttendanceRecord } from "@shared/api";

const ATTENDANCE_COLLECTION = "attendance";

export async function addAttendanceRecordToFirebase(
  record: Omit<AttendanceRecord, "id" | "createdAt" | "updatedAt">
): Promise<AttendanceRecord> {
  const now = new Date().toISOString();
  const docRef = await addDoc(collection(db, ATTENDANCE_COLLECTION), {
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

export async function addMultipleAttendanceRecordsToFirebase(
  records: Omit<AttendanceRecord, "id" | "createdAt" | "updatedAt">[]
): Promise<{
  success: AttendanceRecord[];
  errors: { record: any; error: string }[];
}> {
  const results = {
    success: [] as AttendanceRecord[],
    errors: [] as { record: any; error: string }[],
  };

  const now = new Date().toISOString();

  for (const record of records) {
    try {
      const docRef = await addDoc(collection(db, ATTENDANCE_COLLECTION), {
        ...record,
        createdAt: now,
        updatedAt: now,
      });

      results.success.push({
        id: docRef.id,
        ...record,
        createdAt: now,
        updatedAt: now,
      });
    } catch (error: any) {
      results.errors.push({
        record,
        error: error.message || "Failed to add attendance record",
      });
    }
  }

  return results;
}

export async function getAttendanceRecordsFromFirebase(): Promise<
  AttendanceRecord[]
> {
  const querySnapshot = await getDocs(
    collection(db, ATTENDANCE_COLLECTION)
  );
  return querySnapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  } as AttendanceRecord));
}

export async function getAttendanceByDateFromFirebase(
  date: string
): Promise<AttendanceRecord[]> {
  const q = query(
    collection(db, ATTENDANCE_COLLECTION),
    where("date", "==", date)
  );
  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  } as AttendanceRecord));
}

export async function getAttendanceByEmployeeFromFirebase(
  employeeId: string
): Promise<AttendanceRecord[]> {
  const q = query(
    collection(db, ATTENDANCE_COLLECTION),
    where("employeeId", "==", employeeId)
  );
  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  } as AttendanceRecord));
}

export async function updateAttendanceRecordInFirebase(
  id: string,
  updates: Partial<AttendanceRecord>
): Promise<void> {
  const docRef = doc(db, ATTENDANCE_COLLECTION, id);
  await updateDoc(docRef, {
    ...updates,
    updatedAt: new Date().toISOString(),
  });
}

export async function deleteAttendanceRecordFromFirebase(id: string): Promise<void> {
  const docRef = doc(db, ATTENDANCE_COLLECTION, id);
  await deleteDoc(docRef);
}
