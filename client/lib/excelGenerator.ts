export async function generateAttendanceTemplate() {
  const XLSX = await import("xlsx");

  const templateData = [
    ["Employee ID", "Date", "Entry Time", "Exit Time", "Breaks (minutes)"],
    ["EMP001", "2024-01-15", "08:30", "17:00", 60],
    ["EMP002", "2024-01-15", "09:00", "17:30", 60],
  ];

  const worksheet = XLSX.utils.aoa_to_sheet(templateData);

  const columnWidths = [
    { wch: 15 }, // Employee ID
    { wch: 15 }, // Date
    { wch: 15 }, // Entry Time
    { wch: 15 }, // Exit Time
    { wch: 20 }, // Breaks
  ];

  worksheet["!cols"] = columnWidths;

  const headerCellStyle = {
    font: {
      bold: true,
      color: { rgb: "FFFFFF" },
    },
    fill: {
      fgColor: { rgb: "0066CC" },
    },
    alignment: {
      horizontal: "center",
      vertical: "center",
    },
    border: {
      top: { style: "thin" },
      bottom: { style: "thin" },
      left: { style: "thin" },
      right: { style: "thin" },
    },
  };

  const dataCellStyle = {
    alignment: {
      horizontal: "left",
      vertical: "center",
    },
    border: {
      top: { style: "thin" },
      bottom: { style: "thin" },
      left: { style: "thin" },
      right: { style: "thin" },
    },
  };

  for (let i = 0; i < 5; i++) {
    const headerCell = worksheet[XLSX.utils.encode_cell({ r: 0, c: i })];
    if (headerCell) {
      headerCell.s = headerCellStyle;
    }
  }

  for (let row = 1; row < templateData.length; row++) {
    for (let col = 0; col < 5; col++) {
      const cell = worksheet[XLSX.utils.encode_cell({ r: row, c: col })];
      if (cell) {
        cell.s = dataCellStyle;
      }
    }
  }

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Attendance");

  XLSX.writeFile(workbook, "attendance_template.xlsx");
}

export async function parseAttendanceExcel(file: File): Promise<any[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = async (event) => {
      try {
        const data = event.target?.result as ArrayBuffer;
        const XLSX = await import("xlsx");

        const workbook = XLSX.read(data, { type: "array" });
        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[];

        const result: any[] = [];
        const headers = rows[0];

        for (let i = 1; i < rows.length; i++) {
          if (!rows[i] || rows[i].length === 0) continue;

          const record: any = {};
          for (let j = 0; j < headers.length; j++) {
            record[headers[j]] = rows[i][j];
          }
          result.push(record);
        }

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
