/**
 * Sistema de notificaciones de novedades
 */

import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../app/firebase';

export interface WhatsNewItem {
  version: string;
  date: string;
  title: string;
  description: string;
  features: {
    icon: string;
    title: string;
    description: string;
  }[];
}

export const CURRENT_VERSION = '3.2.0';

export const whatsNewData: WhatsNewItem = {
  version: '3.2.0',
  date: '25 de novembre de 2025',
  title: '🎨 Millores en Etiquetes QR i Generador',
  description: 'Nou disseny d\'etiquetes QR amb informació millorada i generador actualitzat per crear etiquetes per aula.',
  features: [
    {
      icon: '🏷️',
      title: 'Nou Disseny d\'Etiquetes QR',
      description: 'Les etiquetes QR tenen un nou format millorat dissenyat per l\'equip guanyador format per Laura i Jimmy: contorn negre visible per facilitar el tall, informació d\'aula inclosa automàticament, i layout horitzontal amb QR a l\'esquerra i dades a la dreta (ID_Actiu, INSTITUT LA FERRERIA i Aula). 🏆'
    },
    {
      icon: '📋',
      title: 'Generador d\'Etiquetes per Aula',
      description: 'Menú "Generador d\'Etiquetes" → Ara pots seleccionar una aula existent i generar automàticament etiquetes per a tots els PCs assignats a aquesta aula. Cada etiqueta inclou el nom de l\'aula corresponent. Vista previa eliminada per centrar-se en el PDF final.'
    },
    {
      icon: '🖨️',
      title: 'Millores en Exportació PDF',
      description: 'Les etiquetes PDF ara es generen amb una taula estructurada de 3 columnes que manté l\'alineació perfecta. El contorn negre facilita el tall manual. Format optimitzat per impressió A4 amb dimensions 7×3.5cm per etiqueta.'
    },
    {
      icon: '💻',
      title: 'PCs: Inventari Complet',
      description: 'Menú "PCs" → Crea ordinadors amb etiqueta única i SACE. Afegeix CPU, RAM, GPU, disc. Assigna aula des del formulari. Genera PDF amb històric complet. Fes clic a un PC per veure detalls, accessoris, incidències i actualitzacions de components.'
    },
    {
      icon: '📱',
      title: 'Dispositius: Monitors, Routers i Més',
      description: 'Menú "Dispositius" → Gestiona monitors, impressores, routers, projectors. Cada un té incidències pròpies, codi QR i pot vincular-se amb un PC. Usa filtres per trobar ràpidament per tipus, ubicació o estat (operatiu, manteniment, avariat).'
    },
    {
      icon: '🐛',
      title: 'Incidències: Reporta Problemes',
      description: 'Dins de cada PC/Dispositiu → Botó "Nova Incidència". Tria categoria (hardware/software/xarxa), prioritat i descripció. Afegeix fotos si cal. Filtra per estat (obertes, en progrés, resoltes). Mira "Totes les Incidències" per veure-les totes.'
    },
    {
      icon: '🏫',
      title: 'Aules: Organitza per Ubicacions',
      description: 'Menú "Aules" → Crea nova aula amb nom i capacitat. Assigna PCs des del formulari d\'edició de cada PC (camp "Aula"). Visualitza estadístiques: quants PCs té cada aula, quants operatius, en manteniment o avariats. Sincronitza automàticament.'
    },
    {
      icon: '🔧',
      title: 'Accessoris: Cables i Perifèrics',
      description: 'Menú "Accessoris" → Gestiona cables HDMI/USB, adaptadors, carregadors, ratolins, teclats. Controla quantitats (ex: 10 cables HDMI). Assigna a PCs des del detall del PC. Estats: actiu, recanvi, trencat, perdut. Ideal per control de magatzem.'
    },
    {
      icon: '📊',
      title: 'Analítica: Dashboard i Estadístiques',
      description: 'Menú "Tauler" → Vista general amb totals de PCs, dispositius, incidències. "Analítica PCs" → Gràfics de distribució per estat i ubicació. "Estadístiques Dispositius" → Dades de monitors, routers, etc. Exporta informes amb filtres avançats.'
    },
    {
      icon: '📋',
      title: 'Informes Avançats: Exporta Dades',
      description: 'Menú "Informes Avançats" → Filtra per dates, estat, tipus, ubicació. Exporta a PDF (ficha visual), Excel (taules) o CSV (dades). Inclou tot: PCs, dispositius, incidències, accessoris. Perfecte per inventaris oficials o auditories.'
    },
    {
      icon: '📷',
      title: 'Codis QR: Accés Ràpid',
      description: 'Cada PC/Dispositiu té QR únic. Menú "Escàner" → Escaneja amb càmera o puja imatge. Accedeix instantàniament a la fitxa completa. Amb l\'app Android (proximament) podràs escanejar, reportar incidències i consultar tot des del mòbil.'
    },
    {
      icon: '👤',
      title: 'El Teu Perfil: Foto i Informació',
      description: 'Icona superior dreta → Veure perfil amb foto de Google, email i rol assignat. Els Admins poden anar a "Admin" per convidar usuaris nous (per email), canviar rols (Admin/Operador/Consultant) i gestionar permisos. Logout també aquí.'
    },
    {
      icon: '🔐',
      title: 'Rols: Qui Pot Fer Què',
      description: 'Admin: tot (crear, editar, esborrar, convidar usuaris). Operador: gestionar inventari i incidències (no pot esborrar ni gestionar usuaris). Consultant: només lectura (consultar dades, veure informes). El teu rol determina el que veus al menú.'
    },
    {
      icon: '🎯',
      title: 'Flux de Treball Recomanat',
      description: '1) Crea aules. 2) Afegeix PCs amb etiquetes úniques i assigna\'ls a aules. 3) Registra dispositius (monitors, etc.) i vincula\'ls. 4) Quan hi hagi problemes, crea incidències. 5) Consulta l\'analítica per veure l\'estat general. 6) Exporta informes quan calgui.'
    },
    {
      icon: '🔮',
      title: 'Proximament: Més Funcions',
      description: 'Correus automàtics quan es convida un usuari. Notificacions per email quan es crea/resol una incidència. Alertes de PCs amb moltes incidències. App Android oficial per escanejar QR, gestionar incidències i consultar inventari des del mòbil. Estigueu atents!'
    }
  ]
};

// Función para verificar si el usuario ha visto la versión actual
export const hasSeenCurrentVersion = (userLastSeenVersion?: string): boolean => {
  return userLastSeenVersion === CURRENT_VERSION;
};

// Función para marcar la versión como vista en Firestore
export const markVersionAsSeen = async (userId: string): Promise<void> => {
  try {
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, {
      lastSeenWhatsNewVersion: CURRENT_VERSION,
    });
    console.log('✅ Versión marcada como vista en Firestore:', CURRENT_VERSION);
  } catch (error) {
    console.warn('⚠️ Error al marcar versión como vista:', error);
  }
};

// Función para resetear (admin)
export const resetWhatsNew = async (userId: string): Promise<void> => {
  try {
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, {
      lastSeenWhatsNewVersion: '',
    });
    console.log('✅ What\'s New reseteado para usuario:', userId);
  } catch (error) {
    console.warn('⚠️ Error al resetear What\'s New:', error);
  }
};
