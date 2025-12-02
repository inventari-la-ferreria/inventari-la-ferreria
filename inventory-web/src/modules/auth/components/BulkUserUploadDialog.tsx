import { useState, useRef } from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Paper,
    Typography,
    Alert,
    CircularProgress,
    Box,
    Stack,
    Chip
} from '@mui/material';
import { CloudUpload as UploadIcon, Check as CheckIcon, Warning as WarningIcon, Download as DownloadIcon } from '@mui/icons-material';
import * as XLSX from 'xlsx';
import ExcelJS from 'exceljs';
import { collection, addDoc, getDocs, query, where } from 'firebase/firestore';
import { db } from '../../../app/firebase';
import { useAuth } from '../useAuth';
import { logAction } from '../../../services/logs';
import { sendMail } from '../../../lib/sendMail';

interface BulkUserUploadDialogProps {
    open: boolean;
    onClose: () => void;
    onSuccess: () => void;
}

interface ExcelUser {
    email: string;
    role: string;
    status?: 'pending' | 'valid' | 'error' | 'duplicate';
    message?: string;
}

const VALID_ROLES = ['admin', 'operator', 'consultant'];

const ROLE_LABELS: Record<string, string> = {
    'admin': 'Administrador',
    'operator': 'Operador',
    'consultant': 'Consultant'
};

// Dominis de correu permesos per invitacions
const ALLOWED_EMAIL_DOMAINS = ['inslaferreria.cat', 'inslaferreria.net', 'ieslaferreria.net'];

export const BulkUserUploadDialog = ({ open, onClose, onSuccess }: BulkUserUploadDialogProps) => {
    const { user } = useAuth();
    const [users, setUsers] = useState<ExcelUser[]>([]);
    const [isProcessing, setIsProcessing] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const downloadTemplate = async () => {
        // Crear workbook con ExcelJS
        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Usuaris');

        // Definir columnas
        worksheet.columns = [
            { header: 'email', key: 'email', width: 35 },
            { header: 'role', key: 'role', width: 20 }
        ];

        // Estilo para encabezados
        worksheet.getRow(1).font = { bold: true };
        worksheet.getRow(1).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFE0E0E0' }
        };

        // Añadir filas de ejemplo
        worksheet.addRow({ email: 'exemple@inslaferreria.cat', role: 'admin' });
        worksheet.addRow({ email: 'alumne@inslaferreria.cat', role: 'consultant' });

        // Crear hoja oculta con los valores válidos
        const validationSheet = workbook.addWorksheet('_Validacions');
        validationSheet.state = 'hidden';
        VALID_ROLES.forEach((role, index) => {
            validationSheet.getCell(`A${index + 1}`).value = role;
        });

        // Aplicar validación usando referencia a la hoja oculta
        // Esto es más compatible con Excel
        worksheet.getColumn(2).eachCell({ includeEmpty: true }, (cell, rowNumber) => {
            if (rowNumber > 1 && rowNumber <= 1000) {
                cell.dataValidation = {
                    type: 'list',
                    allowBlank: false,
                    formulae: [`_Validacions!$A$1:$A$${VALID_ROLES.length}`],
                    showErrorMessage: true,
                    errorStyle: 'error',
                    errorTitle: 'Rol invàlid',
                    error: 'Selecciona un rol de la llista',
                    showInputMessage: true,
                    promptTitle: 'Rol',
                    prompt: 'Fes clic a la cel·la per veure les opcions'
                };
            }
        });

        // Generar el archivo y descargarlo
        const buffer = await workbook.xlsx.writeBuffer();
        const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'plantilla_usuaris.xlsx';
        link.click();
        window.URL.revokeObjectURL(url);
    };

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        setIsProcessing(true);
        setError(null);

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = e.target?.result;
                const workbook = XLSX.read(data, { type: 'binary' });
                const sheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[sheetName];
                const jsonData = XLSX.utils.sheet_to_json(worksheet) as any[];

                const parsedUsers: ExcelUser[] = [];
                // Guardem els emails en minúscules per detectar duplicats case-insensitive
                const emails = new Set<string>();

                // Validar estructura y contenido
                for (const row of jsonData) {
                    const excelUser: ExcelUser = {
                        email: (row.email || row.Email || row.correo || '').toString().trim(),
                        role: (row.role || row.Role || row.rol || row.Rol || '').toString().trim().toLowerCase(),
                        status: 'pending'
                    };

                    const emailLower = excelUser.email.toLowerCase().trim();
                    const [, domain] = emailLower.split('@');

                    // Validaciones básicas
                    if (!excelUser.email || !excelUser.email.includes('@')) {
                        excelUser.status = 'error';
                        excelUser.message = 'Email invàlid';
                    } else if (!excelUser.role || !VALID_ROLES.includes(excelUser.role)) {
                        excelUser.status = 'error';
                        excelUser.message = `Rol invàlid. Vàlids: ${VALID_ROLES.join(', ')}`;
                    } else if (!domain || !ALLOWED_EMAIL_DOMAINS.includes(domain)) {
                        excelUser.status = 'error';
                        excelUser.message = `Domini no permès. Només es permeten correus ${ALLOWED_EMAIL_DOMAINS.map(d => '@' + d).join(' o ')}`;
                    } else if (emails.has(emailLower)) {
                        excelUser.status = 'duplicate';
                        excelUser.message = 'Email duplicat al fitxer';
                    } else {
                        excelUser.status = 'valid';
                        emails.add(emailLower);
                    }

                    parsedUsers.push(excelUser);
                }

                setUsers(parsedUsers);
                setIsProcessing(false);
            } catch (err: any) {
                setError(`Error llegint fitxer: ${err.message}`);
                setIsProcessing(false);
            }
        };

        reader.readAsBinaryString(file);
    };

    const handleUpload = async () => {
        if (!user) return;
        setIsUploading(true);

        let successCount = 0;
        const newUsers = [...users];

        for (let i = 0; i < newUsers.length; i++) {
            const excelUser = newUsers[i];
            if (excelUser.status !== 'valid') continue;

            try {
                // Verificar si ja existeix a allowed_users
                const q = query(collection(db, 'allowed_users'), where('email', '==', excelUser.email.toLowerCase()));
                const snap = await getDocs(q);

                if (!snap.empty) {
                    newUsers[i] = { ...excelUser, status: 'duplicate', message: 'Ja existeix a la BD' };
                    continue;
                }

                // Afegir a allowed_users
                await addDoc(collection(db, 'allowed_users'), {
                    email: excelUser.email.toLowerCase(),
                    role: excelUser.role.toLowerCase(),
                    createdAt: new Date(),
                    createdBy: user.uid,
                    linked_uid: null
                });

                // Registrar acción
                await logAction(
                    { uid: user.uid, email: user.email, displayName: user.displayName, role: user.role },
                    'USER_INVITE',
                    `Va convidar l'usuari ${excelUser.email} amb rol ${excelUser.role}`
                );

                // Enviar correo de invitación
                try {
                    await sendMail({
                        to: excelUser.email.toLowerCase(),
                        subject: '🎉 Has estat convidat al Sistema d\'Inventari INS La Ferreria',
                        html: `
                            <!DOCTYPE html>
                            <html>
                            <head>
                              <meta charset="utf-8">
                              <meta name="viewport" content="width=device-width, initial-scale=1.0">
                              <style>
                                body {
                                  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
                                  line-height: 1.6;
                                  color: #333;
                                  margin: 0;
                                  padding: 0;
                                  background-color: #f5f5f5;
                                }
                                .container {
                                  max-width: 600px;
                                  margin: 0 auto;
                                  background-color: #ffffff;
                                }
                                .header {
                                  background: linear-gradient(135deg, #1976d2 0%, #1565c0 100%);
                                  color: white;
                                  padding: 40px 20px;
                                  text-align: center;
                                }
                                .logo {
                                  max-width: 120px;
                                  height: auto;
                                  margin-bottom: 20px;
                                  filter: brightness(0) invert(1);
                                }
                                .header h1 {
                                  margin: 0;
                                  font-size: 28px;
                                  font-weight: 600;
                                }
                                .content {
                                  padding: 40px 30px;
                                }
                                .content h2 {
                                  color: #1976d2;
                                  font-size: 24px;
                                  margin-top: 0;
                                }
                                .info-box {
                                  background-color: #f8f9fa;
                                  border-left: 4px solid #1976d2;
                                  padding: 20px;
                                  margin: 25px 0;
                                  border-radius: 4px;
                                }
                                .info-box p {
                                  margin: 8px 0;
                                }
                                .info-box strong {
                                  color: #1976d2;
                                }
                                .button {
                                  display: inline-block;
                                  padding: 14px 32px;
                                  background: linear-gradient(135deg, #1976d2 0%, #1565c0 100%);
                                  color: white !important;
                                  text-decoration: none;
                                  border-radius: 6px;
                                  font-weight: 600;
                                  margin: 25px 0;
                                  box-shadow: 0 4px 6px rgba(25, 118, 210, 0.3);
                                  transition: all 0.3s ease;
                                }
                                .button:hover {
                                  box-shadow: 0 6px 12px rgba(25, 118, 210, 0.4);
                                  transform: translateY(-2px);
                                }
                                .footer {
                                  background-color: #f8f9fa;
                                  padding: 30px;
                                  text-align: center;
                                  color: #666;
                                  font-size: 14px;
                                  border-top: 1px solid #e0e0e0;
                                }
                                .footer p {
                                  margin: 5px 0;
                                }
                                .divider {
                                  height: 1px;
                                  background: linear-gradient(to right, transparent, #e0e0e0, transparent);
                                  margin: 30px 0;
                                }
                              </style>
                            </head>
                            <body>
                              <div class="container">
                                <div class="header">
                                  <img src="https://i.imgur.com/VbmOPJb.png" alt="INS La Ferreria" class="logo" />
                                  <h1>🎉 Has estat convidat!</h1>
                                </div>
                                
                                <div class="content">
                                  <h2>Benvingut al Sistema d'Inventari</h2>
                                  <p>Hola,</p>
                                  <p>T'informem que <strong>${user.displayName || user.email}</strong> t'ha convidat a formar part del Sistema d'Inventari de l'INS La Ferreria.</p>
                                  
                                  <div class="info-box">
                                    <p><strong>📧 Correu:</strong> ${excelUser.email.toLowerCase()}</p>
                                    <p><strong>👤 Rol assignat:</strong> ${ROLE_LABELS[excelUser.role] || excelUser.role}</p>
                                    <p><strong>📅 Data d'invitació:</strong> ${new Date().toLocaleDateString('ca-ES', { 
                                      day: 'numeric', 
                                      month: 'long', 
                                      year: 'numeric' 
                                    })}</p>
                                  </div>

                                  <p>Per accedir al sistema, fes clic al botó següent:</p>
                                  
                                  <div style="text-align: center;">
                                    <a href="https://laferreria-inventari.web.app/" class="button">
                                      🚀 Accedir al Sistema
                                    </a>
                                  </div>

                                  <div class="divider"></div>

                                  <p style="font-size: 14px; color: #666;">
                                    <strong>Nota:</strong> Utilitza el teu correu institucional (@inslaferreria.cat) per iniciar sessió.
                                  </p>
                                </div>

                                <div class="footer">
                                  <p><strong>Sistema d'Inventari</strong></p>
                                  <p>INS La Ferreria</p>
                                  <p style="margin-top: 15px; font-size: 12px;">
                                    Aquest és un correu automàtic, si us plau no responguis a aquest missatge.
                                  </p>
                                </div>
                              </div>
                            </body>
                            </html>
                        `
                    });
                    console.log('✅ Correo enviado a', excelUser.email);
                } catch (emailError) {
                    console.error('❌ Error enviando correo a', excelUser.email, emailError);
                    // No bloqueamos la importación si falla el correo
                }

                newUsers[i] = { ...excelUser, status: 'valid', message: 'Importat correctament' };
                successCount++;
            } catch (err: any) {
                console.error(err);
                newUsers[i] = { ...excelUser, status: 'error', message: err.message || 'Error al guardar' };
            }
        }

        setUsers(newUsers);
        setIsUploading(false);

        if (successCount > 0) {
            setTimeout(() => {
                onSuccess();
                // No tanquem automàticament per deixar veure els resultats
            }, 1500);
        }
    };

    const validCount = users.filter(u => u.status === 'valid').length;

    return (
        <Dialog open={open} onClose={onClose} maxWidth="lg" fullWidth>
            <DialogTitle>Importació Masiva d'Usuaris</DialogTitle>
            <DialogContent>
                <Stack spacing={3} sx={{ mt: 1 }}>
                    <Box>
                        <Typography variant="body2" gutterBottom>
                            Descarrega la plantilla Excel, omple les columnes <strong>email</strong> i <strong>role</strong>, i puja el fitxer.
                        </Typography>
                        <Typography variant="caption" color="text.secondary" display="block">
                            Els usuaris hauran de registrar-se amb el seu correu electrònic i crear la seva contrasenya.
                        </Typography>
                    </Box>

                    <Box display="flex" gap={2} alignItems="center" flexWrap="wrap">
                        <Button
                            variant="contained"
                            color="success"
                            startIcon={<DownloadIcon />}
                            onClick={downloadTemplate}
                        >
                            Descarregar Plantilla Excel
                        </Button>
                        
                        <Button
                            variant="outlined"
                            component="label"
                            startIcon={<UploadIcon />}
                            disabled={isProcessing || isUploading}
                        >
                            Pujar Fitxer Excel
                            <input
                                type="file"
                                hidden
                                accept=".xlsx,.xls"
                                ref={fileInputRef}
                                onChange={handleFileChange}
                            />
                        </Button>
                        {isProcessing && <CircularProgress size={24} />}
                    </Box>

                    {error && <Alert severity="error">{error}</Alert>}

                    {users.length > 0 && (
                        <>
                            <Alert severity="info">
                                S'han llegit <strong>{users.length}</strong> usuaris. 
                                Vàlids: <strong>{validCount}</strong>
                            </Alert>
                            <TableContainer component={Paper} sx={{ maxHeight: 400 }}>
                                <Table stickyHeader size="small">
                                    <TableHead>
                                        <TableRow>
                                            <TableCell>Estat</TableCell>
                                            <TableCell>Email</TableCell>
                                            <TableCell>Rol</TableCell>
                                            <TableCell>Missatge</TableCell>
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {users.map((u, idx) => (
                                            <TableRow key={idx}>
                                                <TableCell>
                                                    {u.status === 'valid' && <Chip size="small" label="Vàlid" color="success" icon={<CheckIcon />} />}
                                                    {u.status === 'error' && <Chip size="small" label="Error" color="error" icon={<WarningIcon />} />}
                                                    {u.status === 'duplicate' && <Chip size="small" label="Duplicat" color="warning" />}
                                                    {u.status === 'pending' && <Chip size="small" label="Pendent" />}
                                                </TableCell>
                                                <TableCell>{u.email}</TableCell>
                                                <TableCell>
                                                    <Chip 
                                                        label={ROLE_LABELS[u.role] || u.role} 
                                                        size="small" 
                                                        variant="outlined"
                                                    />
                                                </TableCell>
                                                <TableCell>
                                                    <Typography variant="caption" color={u.status === 'error' ? 'error' : 'textSecondary'}>
                                                        {u.message}
                                                    </Typography>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </TableContainer>
                        </>
                    )}
                </Stack>
            </DialogContent>
            <DialogActions>
                <Button onClick={onClose} disabled={isUploading}>Tancar</Button>
                <Button
                    onClick={handleUpload}
                    variant="contained"
                    disabled={isUploading || validCount === 0}
                >
                    {isUploading ? 'Importar...' : `Importar ${validCount} Usuaris`}
                </Button>
            </DialogActions>
        </Dialog>
    );
};
