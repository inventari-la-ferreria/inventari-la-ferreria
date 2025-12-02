import {
  collection,
  query,
  getDocs,
  addDoc,
  updateDoc,
  doc,
  orderBy,
  getDoc,
  arrayUnion,
  arrayRemove,
  where,
  deleteDoc,
  collectionGroup
} from 'firebase/firestore';
import { db } from '../app/firebase';
import type {
  Incident,
  IncidentAttachment,
  IncidentComment,
  IncidentChange
} from '../shared/types';
import { uploadToDrive } from './driveService';
import { sendMail } from '../lib/sendMail';

// Colección de incidencias en Firestore
// Nota: las incidencias se almacenan como subcolecciones en `pcs/{pcId}/incidents` o `classrooms/{classroomId}/incidents`

// Crear una Nova incidència en la subcolección del PC o Aula
export const createIncident = async (
  incident: Omit<Incident, 'id' | 'createdAt' | 'updatedAt'>,
  imageFile?: File
) => {
  try {
    if (!incident.pcId && !incident.classroomId) {
      throw new Error('pcId or classroomId is required to create incident');
    }

    let incidentsRef;
    let parentId;

    if (incident.pcId) {
      incidentsRef = collection(db, `pcs/${incident.pcId}/incidents`);
      parentId = incident.pcId;
    } else {
      incidentsRef = collection(db, `classrooms/${incident.classroomId}/incidents`);
      parentId = incident.classroomId!;
    }

    // Valores por defecto para nuevos campos
    const incidentWithDefaults = {
      ...incident,
      category: incident.category || 'other',
      type: incident.type || 'error',
      tags: incident.tags || [],
      meToo: incident.meToo || [],
      comments: [],
      changes: [],
      createdAt: new Date(),
      updatedAt: new Date()
    };

    // Eliminar campos undefined para evitar error de Firestore
    Object.keys(incidentWithDefaults).forEach(key => {
      if (incidentWithDefaults[key as keyof typeof incidentWithDefaults] === undefined) {
        delete incidentWithDefaults[key as keyof typeof incidentWithDefaults];
      }
    });

    const docRef = await addDoc(incidentsRef, incidentWithDefaults);

    // Si hay imagen, subirla antes de enviar correos
    let imageUrl = '';
    if (imageFile) {
      try {
        console.log('📤 Pujant imatge de la incidència...');
        const { fileUrl } = await addIncidentAttachment(docRef.id, imageFile, parentId, !!incident.classroomId);
        imageUrl = fileUrl;
        console.log('✅ Imatge pujada correctament');
      } catch (imageError) {
        console.error('❌ Error pujant imatge:', imageError);
        // Continuamos aunque falle la imagen
      }
    }

    // Enviar correo a todos los administradores
    try {
      // Obtener información del PC o Aula
      let itemTag = incident.pcId || incident.classroomId || 'Desconegut';

      if (incident.pcId) {
        const pcRef = doc(db, 'pcs', incident.pcId);
        const pcSnap = await getDoc(pcRef);
        const pcData = pcSnap.exists() ? pcSnap.data() : null;
        itemTag = pcData?.tag || incident.pcId;
      } else if (incident.classroomId) {
        const roomRef = doc(db, 'classrooms', incident.classroomId);
        const roomSnap = await getDoc(roomRef);
        const roomData = roomSnap.exists() ? roomSnap.data() : null;
        itemTag = roomData?.name || incident.classroomId;
      }

      // Obtener todos los usuarios con rol admin
      const usersRef = collection(db, 'users');
      const adminsQuery = query(usersRef, where('role', '==', 'admin'));
      const adminsSnapshot = await getDocs(adminsQuery);

      const adminEmails = adminsSnapshot.docs
        .map(d => d.data().email)
        .filter(email => email); // Filtrar emails vacíos

      // Enviar correo a cada admin
      for (const adminEmail of adminEmails) {
        await sendMail({
          to: adminEmail,
          subject: `🚨 Nova Incidència: ${incident.title}`,
          html: `
            <!DOCTYPE html>
            <html>
            <head>
              <meta charset="utf-8">
              <style>
                body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; }
                .header { background: linear-gradient(135deg, #d32f2f 0%, #c62828 100%); color: white; padding: 30px 20px; text-align: center; }
                .content { padding: 30px 20px; }
                .info-box { background-color: #f5f5f5; border-left: 4px solid #d32f2f; padding: 15px; margin: 20px 0; border-radius: 4px; }
                .info-box p { margin: 5px 0; }
                .image-box { text-align: center; margin: 20px 0; }
                .image-box img { max-width: 100%; height: auto; border-radius: 8px; border: 2px solid #ddd; }
                .button { display: inline-block; padding: 12px 24px; background: #d32f2f; color: white !important; text-decoration: none; border-radius: 4px; margin: 15px 0; }
                .footer { background-color: #f5f5f5; padding: 20px; text-align: center; color: #666; font-size: 12px; }
              </style>
            </head>
            <body>
              <div class="container">
                <div class="header">
                  <h1>🚨 Nova Incidència Reportada</h1>
                </div>
                
                <div class="content">
                  <p>S'ha creat una nova incidència que requereix la teva atenció:</p>
                  
                  <div class="info-box">
                    <p><strong>📋 Títol:</strong> ${incident.title}</p>
                    <p><strong>💻 Equip/Aula:</strong> ${itemTag}</p>
                    <p><strong>📝 Descripció:</strong> ${incident.description || 'Sense descripció'}</p>
                    <p><strong>⚠️ Prioritat:</strong> ${incident.priority || 'Normal'}</p>
                    <p><strong>📅 Data:</strong> ${new Date().toLocaleString('ca-ES')}</p>
                  </div>

                  ${imageUrl ? `
                  <div class="image-box">
                    <p><strong>📸 Captura adjunta:</strong></p>
                    <img src="${imageUrl}" alt="Captura de la incidència" />
                  </div>
                  ` : ''}

                  <p>Accedeix al sistema per revisar i gestionar la incidència:</p>
                  
                  <div style="text-align: center;">
                    <a href="https://laferreria-inventari.web.app/${incident.pcId ? 'pcs' : 'classrooms'}/${incident.pcId || incident.classroomId}" class="button">
                      Veure Incidència
                    </a>
                  </div>
                </div>

                <div class="footer">
                  <p><strong>Sistema d'Inventari - INS La Ferreria</strong></p>
                  <p>Aquest és un correu automàtic, si us plau no responguis.</p>
                </div>
              </div>
            </body>
            </html>
          `
        });
      }

      console.log(`✅ Correus enviats a ${adminEmails.length} administrador(s)`);
    } catch (emailError) {
      // No bloqueamos la creación de la incidencia si falla el correo
      console.error('❌ Error enviant correus als administradors:', emailError);
    }

    return {
      id: docRef.id,
      ...incident,
      createdAt: new Date(),
      updatedAt: new Date()
    };
  } catch (error) {
    console.error('Error en crear la incidència:', error);
    throw new Error('Error en crear la incidència');
  }
};

// Obtenir incidències d'un PC o Aula específic
export const getIncidents = async (id: string, isClassroom: boolean = false): Promise<Incident[]> => {
  try {
    // Usar la subcolección de incidencias correcta
    const collectionPath = isClassroom ? `classrooms/${id}/incidents` : `pcs/${id}/incidents`;
    const incidentsRef = collection(db, collectionPath);
    const q = query(incidentsRef, orderBy('createdAt', 'desc'));

    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        pcId: isClassroom ? undefined : id,
        classroomId: isClassroom ? id : undefined
      } as Incident;
    });
  } catch (error) {
    console.error('Error en obtenir les incidències:', error);
    throw new Error('Error en obtenir les incidències');
  }
};

// Actualitzar una incidencia
export const updateIncident = async (
  pcId: string,
  incidentId: string,
  updates: Partial<Incident>
): Promise<void> => {
  try {
    const incidentRef = doc(db, `pcs/${pcId}/incidents`, incidentId);
    await updateDoc(incidentRef, {
      ...updates,
      updatedAt: new Date()
    });
  } catch (error) {
    console.error('Error en actualitzar la incidència:', error);
    throw new Error('Error en actualitzar la incidència');
  }
};

// Marcar una incidencia como resuelta
export const resolveIncident = async (
  pcId: string,
  incidentId: string,
  resolutionNotes: string,
  resolvedBy: string
): Promise<void> => {
  try {
    const incidentRef = doc(db, `pcs/${pcId}/incidents`, incidentId);
    await updateDoc(incidentRef, {
      status: 'resolved',
      resolutionNotes,
      resolvedBy,
      resolvedAt: new Date(),
      updatedAt: new Date()
    });
  } catch (error) {
    console.error('Error en resoldre la incidència:', error);
    throw new Error('Error en resoldre la incidència');
  }
};

// Añadir un adjunto a una incidencia
export const addIncidentAttachment = async (
  incidentId: string,
  file: File,
  parentId: string,
  isClassroom: boolean = false
): Promise<{ fileId: string; fileUrl: string }> => {
  try {
    console.log('📤 addIncidentAttachment - Iniciant pujada:', { incidentId, parentId, fileName: file.name });

    // 1. Pujar archivo a Google Drive usando como nombre el ID de la incidencia
    // Si es classroom, pasamos un prefijo especial para la carpeta
    const folderPrefix = isClassroom ? 'Classroom' : 'PC';
    const { fileId, fileUrl, webViewLink } = await uploadToDrive(file, parentId, incidentId, undefined, folderPrefix);
    console.log('✅ Fitxer pujat a Drive:', { fileId, fileUrl, webViewLink });

    // 2. Crear objeto de attachment
    const attachment: IncidentAttachment = {
      id: crypto.randomUUID(),
      incidentId,
      fileId,
      fileUrl, // URL directa de la imagen (thumbnail)
      webViewLink, // URL para abrir en Google Drive
      fileName: file.name,
      fileType: file.type,
      uploadedBy: 'current-user', // TODO: obtener del auth context
      uploadedAt: new Date()
    };

    // 3. Actualitzar el documento de la incidencia para añadir imageUrl, driveFileId y el attachment al array
    const collectionPath = isClassroom ? `classrooms/${parentId}/incidents` : `pcs/${parentId}/incidents`;
    const incidentRef = doc(db, collectionPath, incidentId);
    await updateDoc(incidentRef, {
      imageUrl: fileUrl,
      driveFileId: fileId,
      attachments: arrayUnion(attachment),
      updatedAt: new Date()
    });
    console.log('✅ Incident actualitzat amb attachment');

    // 4. Devolver info básica
    return { fileId, fileUrl };
  } catch (error) {
    console.error('❌ Error en afegir l\'adjunt:', error);
    throw error;
  }
};

// Añadir un comentario a una incidencia
export const addIncidentComment = async (
  pcId: string,
  incidentId: string,
  content: string,
  user: { uid: string; displayName?: string }
): Promise<void> => {
  try {
    const incidentRef = doc(db, `pcs/${pcId}/incidents`, incidentId);
    const comment: IncidentComment = {
      id: crypto.randomUUID(),
      incidentId,
      content,
      createdBy: user.uid,
      createdByName: user.displayName,
      createdAt: new Date()
    };

    await updateDoc(incidentRef, {
      comments: arrayUnion(comment),
      updatedAt: new Date()
    });
  } catch (error) {
    console.error('Error en afegir comentari:', error);
    throw new Error('Error en afegir comentari');
  }
};

// Registrar un cambio en la incidencia
export const logIncidentChange = async (
  pcId: string,
  incidentId: string,
  field: IncidentChange['field'],
  oldValue: string,
  newValue: string,
  user: { uid: string; displayName?: string }
): Promise<void> => {
  try {
    const incidentRef = doc(db, `pcs/${pcId}/incidents`, incidentId);
    const change: IncidentChange = {
      id: crypto.randomUUID(),
      incidentId,
      field,
      oldValue,
      newValue,
      changedBy: user.uid,
      changedByName: user.displayName,
      changedAt: new Date()
    };

    await updateDoc(incidentRef, {
      changes: arrayUnion(change),
      updatedAt: new Date()
    });
  } catch (error) {
    console.error('Error en registrar canvi:', error);
    throw new Error('Error en registrar canvi');
  }
};

// Marcar "me too" en una incidencia
export const toggleMeToo = async (
  pcId: string,
  incidentId: string,
  userId: string
): Promise<void> => {
  try {
    const incidentRef = doc(db, `pcs/${pcId}/incidents`, incidentId);
    const incidentDoc = await getDoc(incidentRef);
    const incident = incidentDoc.data() as Incident;

    const meToo = incident.meToo || [];
    const hasMarked = meToo.includes(userId);

    await updateDoc(incidentRef, {
      meToo: hasMarked ? arrayRemove(userId) : arrayUnion(userId),
      updatedAt: new Date()
    });
  } catch (error) {
    console.error('Error en actualitzar me too:', error);
    throw new Error('Error en actualitzar me too');
  }
};

// Relacionar incidencias
export const linkIncidents = async (
  pcId: string,
  incidentId: string,
  relatedId: string
): Promise<void> => {
  try {
    const incidentRef = doc(db, `pcs/${pcId}/incidents`, incidentId);
    await updateDoc(incidentRef, {
      relatedIncidents: arrayUnion(relatedId),
      updatedAt: new Date()
    });
  } catch (error) {
    console.error('Error en relacionar incidències:', error);
    throw new Error('Error en relacionar incidències');
  }
};

// Obtener adjuntos de una incidencia (si existen en el propio documento)
export const getIncidentAttachments = async (pcId: string, incidentId: string): Promise<IncidentAttachment[]> => {
  try {
    const incidentRef = doc(db, `pcs/${pcId}/incidents`, incidentId);
    const snap = await getDoc(incidentRef);
    const data = snap.data();
    if (!data) return [];
    return (data.attachments || []) as IncidentAttachment[];
  } catch (error) {
    console.error('Error en obtenir els adjunts:', error);
    throw new Error('Error en obtenir els adjunts');
  }
};

/**
 * Elimina totes les incidències de tots els PCs (NOMÉS DEV / LOCALHOST)
 * Usa collectionGroup per recuperar totes les subcol·leccions 'incidents'
 */
export const deleteAllPcIncidents = async (): Promise<number> => {
  try {
    const snap = await getDocs(collectionGroup(db, 'incidents'));
    let deleted = 0;
    for (const d of snap.docs) {
      await deleteDoc(d.ref);
      deleted++;
    }
    // eslint-disable-next-line no-console
    console.log(`🗑️ Incidències de PC eliminades: ${deleted}`);
    return deleted;
  } catch (err) {
    console.error('Error eliminant totes les incidències de PC:', err);
    throw err;
  }
};