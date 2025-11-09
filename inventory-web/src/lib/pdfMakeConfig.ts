// Importar pdfmake y vfs_fonts según la documentación oficial
import pdfMake from 'pdfmake/build/pdfmake';
import * as pdfFonts from 'pdfmake/build/vfs_fonts';

// Asignar las fuentes de forma defensiva
try {
  const fontsObj = pdfFonts as any;
  
  // Estructura moderna de pdfmake (v0.2+) - vfs está en default
  if (fontsObj.default && fontsObj.default.vfs) {
    pdfMake.vfs = fontsObj.default.vfs;
    console.log('✅ pdfMake.vfs cargado desde pdfFonts.default.vfs');
  }
  // Si hay archivos .ttf directamente en el objeto (nueva estructura)
  else if (fontsObj.default && Object.keys(fontsObj.default).some((k: string) => k.endsWith('.ttf'))) {
    pdfMake.vfs = fontsObj.default;
    console.log('✅ pdfMake.vfs cargado desde pdfFonts.default (archivos ttf)');
  }
  // Estructura legacy - vfs en pdfMake.vfs
  else if (fontsObj.pdfMake?.vfs) {
    pdfMake.vfs = fontsObj.pdfMake.vfs;
    console.log('✅ pdfMake.vfs cargado desde pdfFonts.pdfMake.vfs');
  } 
  // vfs directamente en el objeto raíz
  else if (fontsObj.vfs) {
    pdfMake.vfs = fontsObj.vfs;
    console.log('✅ pdfMake.vfs cargado desde pdfFonts.vfs');
  }
  // Si hay archivos .ttf directamente en el objeto raíz
  else if (Object.keys(fontsObj).some((k: string) => k.endsWith('.ttf'))) {
    // Crear un objeto vfs excluyendo 'default'
    const vfs: any = {};
    Object.keys(fontsObj).forEach(key => {
      if (key !== 'default') {
        vfs[key] = fontsObj[key];
      }
    });
    pdfMake.vfs = vfs;
    console.log('✅ pdfMake.vfs cargado desde archivos ttf en raíz');
  }
  else {
    console.warn('⚠️ No s\'ha trobat vfs en pdfFonts. Estructura:', Object.keys(fontsObj));
    console.warn('⚠️ Els PDFs utilitzaran fonts per defecte');
  }
} catch (error) {
  console.error('❌ Error al carregar pdfMake.vfs:', error);
  console.warn('⚠️ Els PDFs utilitzaran fonts per defecte');
}

// Configuració simple: verificar que tenim fonts
async function setupPdfMake() {
  if (!pdfMake.vfs || Object.keys(pdfMake.vfs).length === 0) {
    console.warn('⚠️ pdfMake.vfs no inicialitzat - Els PDFs utilitzaran fonts per defecte');
    return pdfMake;
  }
  console.log('✅ pdfMake.vfs inicialitzat correctament');
  return pdfMake;
}

export { setupPdfMake };
export default pdfMake;

export function isVfsAvailable() {
  return !!(pdfMake as any).vfs && Object.keys((pdfMake as any).vfs).length > 0;
}