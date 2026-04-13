export const convertToCSV = (data: any[]) => {
  if (!data.length) return "";

  const headers = Object.keys(data[0]);

  const rows = data.map(row =>
    headers.map(field => `"${row[field] ?? ""}"`).join(",")
  );

  return [headers.join(","), ...rows].join("\n");
};