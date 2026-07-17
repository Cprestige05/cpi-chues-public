import React, { useState, useRef, useCallback } from 'react';
import { Helmet } from 'react-helmet';
import * as XLSX from 'xlsx';
import {
  Upload,
  FileSpreadsheet,
  Download,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Loader2,
  RefreshCw,
  Table2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import pb from '@/lib/pocketbaseClient.js';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

// ─── Constants ────────────────────────────────────────────────────────────────

const EXPECTED_COLUMNS = [
  'firstName',
  'lastName',
  'email',
  'phone',
  'profession',
  'region',
  'programme',
  'typologieChoisie',
  'modeFinancement',
];

const REQUIRED_COLUMNS = ['firstName', 'lastName', 'email'];

const TYPOLOGIE_VALUES = ['PARCELLE', 'F3', 'F4', 'F4_R1'];

const PREVIEW_ROWS = 10;

// ─── Validation helpers ────────────────────────────────────────────────────────

function isValidEmail(email) {
  if (!email) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim());
}

function validateRow(row, index) {
  const errors = [];

  REQUIRED_COLUMNS.forEach((col) => {
    if (!row[col] || String(row[col]).trim() === '') {
      errors.push(`Colonne "${col}" manquante ou vide`);
    }
  });

  if (row.email && !isValidEmail(row.email)) {
    errors.push(`Email invalide : ${row.email}`);
  }

  if (
    row.typologieChoisie &&
    !TYPOLOGIE_VALUES.includes(String(row.typologieChoisie).trim().toUpperCase())
  ) {
    errors.push(
      `Valeur de typologieChoisie invalide : "${row.typologieChoisie}". Attendu : ${TYPOLOGIE_VALUES.join(' / ')}`
    );
  }

  return errors;
}

// ─── Template download ─────────────────────────────────────────────────────────

function downloadTemplate() {
  const ws = XLSX.utils.aoa_to_sheet([
    EXPECTED_COLUMNS,
    [
      'Jean',
      'Dupont',
      'jean.dupont@email.com',
      '+221 77 000 00 00',
      'Ingénieur',
      'Dakar',
      'Cité CPI Thiès',
      'F3',
      'Comptant',
    ],
  ]);

  // Set column widths
  ws['!cols'] = EXPECTED_COLUMNS.map(() => ({ wch: 20 }));

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Modèle');
  XLSX.writeFile(wb, 'modele_import_clients.xlsx');
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function SuperAdminImportPage() {
  const [fileName, setFileName] = useState('');
  const [parsedData, setParsedData] = useState([]); // all rows as objects
  const [validationResults, setValidationResults] = useState([]); // per-row errors array
  const [isDragging, setIsDragging] = useState(false);

  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [report, setReport] = useState(null); // { success, errors: [{rowIndex, errors}] }

  const fileInputRef = useRef(null);

  // ── Parse file ─────────────────────────────────────────────────────────────

  const parseFile = useCallback((file) => {
    if (!file) return;

    const allowed = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
      'text/csv',
    ];
    const allowedExt = ['.xlsx', '.xls', '.csv'];
    const ext = '.' + file.name.split('.').pop().toLowerCase();

    if (!allowedExt.includes(ext) && !allowed.includes(file.type)) {
      toast.error('Format non supporté. Utilisez .xlsx, .xls ou .csv');
      return;
    }

    setFileName(file.name);
    setReport(null);

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(firstSheet, { defval: '' });

        if (rows.length === 0) {
          toast.error('Le fichier est vide ou ne contient pas de données.');
          return;
        }

        // Validate each row
        const validation = rows.map((row, i) => validateRow(row, i));

        setParsedData(rows);
        setValidationResults(validation);

        const errorCount = validation.filter((e) => e.length > 0).length;
        if (errorCount > 0) {
          toast.warning(
            `${rows.length} ligne(s) lues. ${errorCount} ligne(s) avec des erreurs détectées.`
          );
        } else {
          toast.success(`${rows.length} ligne(s) valides prêtes à importer.`);
        }
      } catch (err) {
        toast.error("Erreur lors de la lecture du fichier.");
        console.error('[Import] parse error:', err);
      }
    };
    reader.readAsArrayBuffer(file);
  }, []);

  // ── Drag & drop handlers ───────────────────────────────────────────────────

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => setIsDragging(false);

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) parseFile(file);
  };

  const handleFileInput = (e) => {
    const file = e.target.files[0];
    if (file) parseFile(file);
    e.target.value = '';
  };

  // ── Reset ──────────────────────────────────────────────────────────────────

  const resetAll = () => {
    setFileName('');
    setParsedData([]);
    setValidationResults([]);
    setReport(null);
    setProgress({ current: 0, total: 0 });
  };

  // ── Import ─────────────────────────────────────────────────────────────────

  const handleImport = async () => {
    const validRows = parsedData.filter((_, i) => validationResults[i]?.length === 0);

    if (validRows.length === 0) {
      toast.error('Aucune ligne valide à importer.');
      return;
    }

    setImporting(true);
    setProgress({ current: 0, total: validRows.length });
    setReport(null);

    let successCount = 0;
    const errorDetails = [];

    for (let i = 0; i < validRows.length; i++) {
      const row = validRows[i];
      setProgress({ current: i + 1, total: validRows.length });

      try {
        await pb.collection('registrations').create(
          {
            firstName: String(row.firstName || '').trim(),
            lastName: String(row.lastName || '').trim(),
            email: String(row.email || '').trim().toLowerCase(),
            phone: String(row.phone || '').trim(),
            profession: String(row.profession || '').trim(),
            region: String(row.region || '').trim(),
            program: String(row.programme || '').trim(),
            typologie_choisie: String(row.typologieChoisie || '')
              .trim()
              .toUpperCase(),
            modeFinancement: String(row.modeFinancement || '').trim(),
            status: 'Nouveau',
            source: 'import_excel',
          },
          { $autoCancel: false }
        );
        successCount++;
      } catch (err) {
        errorDetails.push({
          rowIndex: i + 1,
          name: `${row.firstName} ${row.lastName}`,
          email: row.email,
          error: err?.message || 'Erreur inconnue',
        });
        console.warn(`[Import] Failed row ${i + 1}:`, err);
      }
    }

    setReport({ success: successCount, errors: errorDetails });
    setImporting(false);

    if (errorDetails.length === 0) {
      toast.success(`${successCount} client(s) importé(s) avec succès.`);
    } else {
      toast.warning(
        `${successCount} importé(s), ${errorDetails.length} erreur(s). Consultez le rapport.`
      );
    }
  };

  // ── Derived values ─────────────────────────────────────────────────────────

  const validCount = parsedData.filter((_, i) => validationResults[i]?.length === 0).length;
  const invalidCount = parsedData.length - validCount;
  const previewRows = parsedData.slice(0, PREVIEW_ROWS);

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <>
      <Helmet>
        <title>Import Excel | SuperAdmin</title>
      </Helmet>

      <div className="p-6 space-y-6 max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg" style={{ backgroundColor: '#3A0E14' }}>
              <FileSpreadsheet className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold" style={{ color: '#3A0E14' }}>
                Import Excel
              </h1>
              <p className="text-sm text-gray-500">
                Importez des inscriptions clients en masse depuis un fichier Excel ou CSV
              </p>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={downloadTemplate}
            className="border-gray-300 gap-2"
          >
            <Download className="w-4 h-4" />
            Télécharger le modèle
          </Button>
        </div>

        {/* Expected columns info */}
        <Card className="border-gray-200 bg-gray-50/50">
          <CardContent className="pt-4 pb-3">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
              Colonnes attendues
            </p>
            <div className="flex flex-wrap gap-1.5">
              {EXPECTED_COLUMNS.map((col) => (
                <span
                  key={col}
                  className={`text-xs px-2 py-0.5 rounded-full border font-mono ${
                    REQUIRED_COLUMNS.includes(col)
                      ? 'bg-red-50 border-red-200 text-red-700'
                      : 'bg-white border-gray-200 text-gray-600'
                  }`}
                >
                  {col}
                  {REQUIRED_COLUMNS.includes(col) && (
                    <span className="ml-0.5 text-red-500">*</span>
                  )}
                </span>
              ))}
            </div>
            <p className="text-xs text-gray-400 mt-2">
              <span className="text-red-500">*</span> Champs obligatoires.
              typologieChoisie doit être : {TYPOLOGIE_VALUES.join(' / ')}
            </p>
          </CardContent>
        </Card>

        {/* Drop zone */}
        {parsedData.length === 0 && (
          <div
            onClick={() => fileInputRef.current?.click()}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`
              border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-all
              ${isDragging
                ? 'border-[#8B1A1A] bg-[#8B1A1A]/5 scale-[1.01]'
                : 'border-gray-300 hover:border-[#8B1A1A]/60 hover:bg-gray-50'
              }
            `}
          >
            <div className="flex flex-col items-center gap-3">
              <div
                className="w-14 h-14 rounded-full flex items-center justify-center"
                style={{ backgroundColor: '#3A0E14' + '15' }}
              >
                <Upload className="w-7 h-7" style={{ color: '#8B1A1A' }} />
              </div>
              <div>
                <p className="font-semibold text-gray-700">
                  Glissez-déposez votre fichier ici
                </p>
                <p className="text-sm text-gray-500 mt-0.5">
                  ou{' '}
                  <span className="font-medium underline" style={{ color: '#8B1A1A' }}>
                    cliquez pour parcourir
                  </span>
                </p>
              </div>
              <p className="text-xs text-gray-400">Formats acceptés : .xlsx, .xls, .csv</p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleFileInput}
              className="hidden"
            />
          </div>
        )}

        {/* File loaded — stats + preview */}
        {parsedData.length > 0 && (
          <>
            {/* File info bar */}
            <div className="flex items-center justify-between flex-wrap gap-3 p-3 rounded-lg border border-gray-200 bg-gray-50">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-gray-500" />
                <span className="font-medium text-sm text-gray-700">{fileName}</span>
              </div>
              <div className="flex items-center gap-3 flex-wrap">
                <span className="text-sm text-gray-600">
                  <strong>{parsedData.length}</strong> ligne(s)
                </span>
                <Badge className="bg-green-100 text-green-800 border-green-200 hover:bg-green-100">
                  <CheckCircle2 className="w-3 h-3 mr-1" />
                  {validCount} valide(s)
                </Badge>
                {invalidCount > 0 && (
                  <Badge className="bg-red-100 text-red-800 border-red-200 hover:bg-red-100">
                    <XCircle className="w-3 h-3 mr-1" />
                    {invalidCount} erreur(s)
                  </Badge>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={resetAll}
                  className="text-gray-500 hover:text-gray-700 h-7 px-2"
                >
                  <X className="w-4 h-4 mr-1" />
                  Effacer
                </Button>
              </div>
            </div>

            {/* Preview table */}
            <Card className="border-gray-200">
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2" style={{ color: '#3A0E14' }}>
                  <Table2 className="w-4 h-4" />
                  Aperçu{parsedData.length > PREVIEW_ROWS ? ` (${PREVIEW_ROWS} premières lignes sur ${parsedData.length})` : ''}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr style={{ backgroundColor: '#3A0E14' }}>
                        <th className="text-left px-3 py-2 text-white/70 font-semibold w-10">#</th>
                        {EXPECTED_COLUMNS.map((col) => (
                          <th
                            key={col}
                            className="text-left px-3 py-2 text-white/80 font-semibold whitespace-nowrap"
                          >
                            {col}
                          </th>
                        ))}
                        <th className="text-left px-3 py-2 text-white/70 font-semibold">Statut</th>
                      </tr>
                    </thead>
                    <tbody>
                      {previewRows.map((row, idx) => {
                        const errs = validationResults[idx] || [];
                        const hasError = errs.length > 0;
                        return (
                          <tr
                            key={idx}
                            className={`border-b border-gray-50 ${
                              hasError ? 'bg-red-50' : idx % 2 === 0 ? 'bg-white' : 'bg-gray-50/40'
                            }`}
                          >
                            <td className="px-3 py-2 text-gray-400 font-mono">{idx + 1}</td>
                            {EXPECTED_COLUMNS.map((col) => (
                              <td
                                key={col}
                                className={`px-3 py-2 max-w-[120px] truncate ${
                                  REQUIRED_COLUMNS.includes(col) && (!row[col] || row[col] === '')
                                    ? 'text-red-500 font-medium'
                                    : 'text-gray-700'
                                }`}
                                title={String(row[col] ?? '')}
                              >
                                {String(row[col] ?? '') || (
                                  <span className="text-gray-300 italic">–</span>
                                )}
                              </td>
                            ))}
                            <td className="px-3 py-2 whitespace-nowrap">
                              {hasError ? (
                                <div className="group relative inline-block">
                                  <span className="flex items-center gap-1 text-red-600 font-medium cursor-help">
                                    <AlertTriangle className="w-3.5 h-3.5" />
                                    {errs.length} erreur(s)
                                  </span>
                                  <div className="absolute left-0 top-5 z-10 bg-white border border-red-200 rounded-md shadow-lg p-2 text-xs text-red-700 w-56 hidden group-hover:block">
                                    <ul className="space-y-0.5">
                                      {errs.map((e, ei) => (
                                        <li key={ei} className="list-disc ml-3">{e}</li>
                                      ))}
                                    </ul>
                                  </div>
                                </div>
                              ) : (
                                <span className="flex items-center gap-1 text-green-600 font-medium">
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  OK
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>

            {/* Progress bar */}
            {importing && (
              <Card className="border-gray-200">
                <CardContent className="pt-5 pb-4 space-y-2">
                  <div className="flex items-center justify-between text-sm text-gray-600">
                    <span className="flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" style={{ color: '#8B1A1A' }} />
                      Import en cours…
                    </span>
                    <span className="font-semibold" style={{ color: '#8B1A1A' }}>
                      {progress.current} / {progress.total}
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                    <div
                      className="h-3 rounded-full transition-all duration-200"
                      style={{
                        width: `${progress.total > 0 ? (progress.current / progress.total) * 100 : 0}%`,
                        backgroundColor: '#8B1A1A',
                      }}
                    />
                  </div>
                  <p className="text-xs text-gray-400 text-right">
                    {progress.total > 0
                      ? `${Math.round((progress.current / progress.total) * 100)}%`
                      : '0%'}
                  </p>
                </CardContent>
              </Card>
            )}

            {/* Import button */}
            {!importing && !report && (
              <div className="flex justify-end">
                <Button
                  onClick={handleImport}
                  disabled={validCount === 0}
                  className="text-white font-semibold px-6 gap-2"
                  style={{ backgroundColor: validCount === 0 ? undefined : '#8B1A1A' }}
                >
                  <Upload className="w-4 h-4" />
                  Importer {validCount} ligne(s) valide(s)
                </Button>
              </div>
            )}
          </>
        )}

        {/* Report */}
        {report && (
          <Card
            className={`border-2 ${report.errors.length === 0 ? 'border-green-200 bg-green-50' : 'border-amber-200 bg-amber-50'}`}
          >
            <CardHeader className="pb-2">
              <CardTitle
                className={`text-base flex items-center gap-2 ${
                  report.errors.length === 0 ? 'text-green-800' : 'text-amber-800'
                }`}
              >
                {report.errors.length === 0 ? (
                  <CheckCircle2 className="w-5 h-5" />
                ) : (
                  <AlertTriangle className="w-5 h-5" />
                )}
                Rapport d'import
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap gap-3">
                <div className="flex items-center gap-2 bg-green-100 text-green-800 border border-green-200 rounded-lg px-3 py-2">
                  <CheckCircle2 className="w-4 h-4" />
                  <span className="font-semibold">{report.success}</span>
                  <span className="text-sm">importé(s) avec succès</span>
                </div>
                {report.errors.length > 0 && (
                  <div className="flex items-center gap-2 bg-red-100 text-red-800 border border-red-200 rounded-lg px-3 py-2">
                    <XCircle className="w-4 h-4" />
                    <span className="font-semibold">{report.errors.length}</span>
                    <span className="text-sm">erreur(s)</span>
                  </div>
                )}
              </div>

              {report.errors.length > 0 && (
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  <p className="text-xs font-semibold text-amber-700 uppercase tracking-wide">
                    Détail des erreurs
                  </p>
                  {report.errors.map((err, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-2 p-2 bg-white border border-red-100 rounded text-xs text-red-700"
                    >
                      <XCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                      <span>
                        <strong>Ligne {err.rowIndex}</strong> — {err.name} ({err.email}) :{' '}
                        {err.error}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex gap-2 pt-1">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={resetAll}
                  className="gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Nouvel import
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </>
  );
}
