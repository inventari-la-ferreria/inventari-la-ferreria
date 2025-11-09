import { useQuery } from '@tanstack/react-query';
import { collection, getDocs, orderBy, query, where, Timestamp, limit } from 'firebase/firestore';
import { db } from '../../../app/firebase';
import { startOfMonth, subMonths, format } from 'date-fns';
import { es } from 'date-fns/locale';
import type { Pc } from '../../../shared/types';

type ActionLog = {
  id: string;
  action: string;
  details: string;
  pcId: string;
  timestamp: Timestamp;
  userId: string;
  userEmail?: string;
  pcTag?: string;
  pending?: boolean;
};



const formatActionType = (action: string): string => {
  switch (action) {
    case 'SCAN_VIEW':
      return 'Consulta por código QR';
    case 'PC_SAVED':
    case 'PC_EDIT':
      return 'Modificación de PC';
    case 'PC_CREATE':
      return 'Creación de PC';
    case 'PC_DELETE':
      return 'Eliminación de PC';
    case 'QR_FALLBACK':
      return 'Entrada manual de código';
    case 'SCAN_VIEW_IMAGE':
      return 'Escaneo de imagen QR';
    case 'EXPORT_QR_BULK':
      return 'Exportación masiva de QR';
    case 'QR_SHARE':
      return 'Compartir código QR';
    case 'TAGS_EXPORT':
      return 'Exportación de etiquetas';
    case 'STATUS_CHANGE':
      return 'Cambio de estado del PC';
    case 'COMPONENT_ADD':
      return 'Añadir componente';
    case 'COMPONENT_REMOVE':
      return 'Quitar componente';
    default:
      // Si no reconocemos la acción, la formateamos para ser más legible
      return action
        .toLowerCase()
        .split('_')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
  }
};

const formatDate = (timestamp: Timestamp | Date | any) => {
  const date = timestamp?.toDate ? timestamp.toDate() : (timestamp instanceof Date ? timestamp : new Date(timestamp));
  return format(date, "d 'de' MMMM 'a las' HH:mm", { locale: es });
};

interface AnalyticsOptions {
  userFilter?: string[];
  searchTerm?: string;
}

export const useAnalytics = ({ userFilter, searchTerm }: AnalyticsOptions = {}) => {
  const pcStatsQuery = useQuery({
    queryKey: ['analytics-pcs'],
    queryFn: async () => {
      const snapshot = await getDocs(collection(db, 'pcs'));
      const pcs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Pc[];
      
      return {
        total: pcs.length,
        byStatus: {
          ok: pcs.filter(pc => pc.status === 'ok').length,
          maintenance: pcs.filter(pc => pc.status === 'maintenance').length,
          down: pcs.filter(pc => pc.status === 'down').length,
        },
        byModel: Object.entries(
          pcs.reduce((acc, pc) => {
            acc[pc.brand_model] = (acc[pc.brand_model] || 0) + 1;
            return acc;
          }, {} as Record<string, number>)
        )
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10) // Solo los 10 modelos más comunes
        .map(([name, value]) => ({ name, value })),
      };
    },
  });

  const maintenanceHistoryQuery = useQuery({
    queryKey: ['analytics-maintenance'],
    queryFn: async () => {
      const lastMonths = Array.from({ length: 6 }).map((_, i) => subMonths(new Date(), i));
      
      const actionsQuery = query(
        collection(db, 'actions_log'),
        orderBy('timestamp', 'desc'),
        where('timestamp', '>=', startOfMonth(lastMonths[lastMonths.length - 1]))
      );

      const snapshot = await getDocs(actionsQuery);
      const actions = snapshot.docs.map(doc => {
        const data = doc.data() as ActionLog;
        return {
          ...data,
          id: doc.id,
        };
      });

      return lastMonths.map(month => {
        const start = startOfMonth(month);
        const end = startOfMonth(subMonths(month, -1));
        
        const monthActions = actions.filter(action => {
          const ts = action.timestamp;
          const actionDate = ts?.toDate ? ts.toDate() : (ts instanceof Date ? ts : new Date(ts as any));
          return actionDate >= start && actionDate < end;
        });

        const pcEdits = monthActions.filter(a => a.action === 'PC_EDIT').length;
        const componentChanges = monthActions.filter(a => 
          a.action === 'COMPONENT_ADD' || a.action === 'COMPONENT_REMOVE'
        ).length;

        return {
          month: start,
          maintenanceCount: pcEdits,
          totalEvents: pcEdits + componentChanges,
        };
      }).reverse();
    },
  });

  const actionsStatsQuery = useQuery({
    queryKey: ['analytics-actions', { userFilter, searchTerm }],
    queryFn: async () => {
      const queryConstraints = [
        orderBy('timestamp', 'desc'),
      ];

      // Si hay un filtro de rol de usuario, lo aplicamos
      if (userFilter?.length) {
        queryConstraints.push(orderBy('userRole'));
      }

      // Primero obtenemos los usuarios para filtrar por rol si es necesario
      let userRoles: Record<string, string> = {};
      if (userFilter?.length) {
        const usersSnap = await getDocs(collection(db, 'users'));
        userRoles = Object.fromEntries(
          usersSnap.docs.map(doc => [doc.id, doc.data().role as string])
        );
      }

      const recentActionsQuery = query(
        collection(db, 'actions_log'),
        orderBy('timestamp', 'desc'),
        limit(100) // Aumentamos el límite para tener más datos para filtrar
      );

      const snapshot = await getDocs(recentActionsQuery);
      let actions = snapshot.docs.map(doc => {
        const data = doc.data() as ActionLog;
        return {
          ...data,
          id: doc.id,
          formattedDate: formatDate(data.timestamp),
        };
      });

      // Filtramos las acciones según los criterios
      if (userFilter?.length) {
        actions = actions.filter(action => {
          const userRole = userRoles[action.userId];
          return userFilter.includes(userRole);
        });
      }

      // Aplicamos el filtro de búsqueda si existe
      if (searchTerm) {
        const searchLower = searchTerm.toLowerCase();
        actions = actions.filter(action => 
          action.userEmail?.toLowerCase().includes(searchLower) ||
          action.details.toLowerCase().includes(searchLower)
        );
      }

      // Limitamos a los primeros 50 resultados después del filtrado
      actions = actions.slice(0, 50);

      const actionStats = actions.reduce((acc, action) => {
        acc[action.action] = (acc[action.action] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      return {
        total: actions.length,
        byType: Object.entries(actionStats)
          .map(([action, count]) => ({
            name: formatActionType(action),
            value: count,
          }))
          .sort((a, b) => b.value - a.value),
        recentActivity: actions
          .slice(0, 10)
          .map(action => ({
            id: action.id,
            description: action.details,
            performedBy: action.userEmail || action.userId,
            pcTag: action.pcTag || action.pcId,
            formattedDate: action.formattedDate,
          })),
      };
    },
  });

  return {
    pcStats: pcStatsQuery.data,
    isLoadingPcStats: pcStatsQuery.isLoading,
    maintenanceHistory: maintenanceHistoryQuery.data,
    isLoadingMaintenanceHistory: maintenanceHistoryQuery.isLoading,
    actionsStats: actionsStatsQuery.data,
    isLoadingActionsStats: actionsStatsQuery.isLoading,
  };
};