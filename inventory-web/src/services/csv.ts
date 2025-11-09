import Papa from 'papaparse';

export const parseCsvFile = (file: File) => new Promise<any>((resolve, reject) => {
  Papa.parse(file, {
    header: true,
    skipEmptyLines: true,
    complete: (results: { data: any[] }) => resolve(results.data),
    error: (err: Error) => reject(err),
  });
});

export const downloadCsv = (rows: any[], filename = 'export.csv') => {
  const csv = Papa.unparse(rows);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

export default { parseCsvFile, downloadCsv };
