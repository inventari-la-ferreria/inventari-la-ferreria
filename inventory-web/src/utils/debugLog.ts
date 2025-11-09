// Helper para logging persistente que sobrevive a redirects
export const persistentLog = (message: string, ...args: any[]) => {
  console.log(message, ...args);
  
  if (typeof window === 'undefined') return;
  
  try {
    const logs = JSON.parse(localStorage.getItem('auth_debug_logs') || '[]');
    logs.push({ 
      time: new Date().toISOString(), 
      message, 
      args: args.map(arg => {
        // Convertir objetos a string para que puedan guardarse en localStorage
        if (typeof arg === 'object') {
          try {
            return JSON.stringify(arg);
          } catch {
            return String(arg);
          }
        }
        return arg;
      })
    });
    localStorage.setItem('auth_debug_logs', JSON.stringify(logs.slice(-30))); // Mantener últimos 30
  } catch (e) {
    // Ignorar errores de localStorage
  }
};

export const showPreviousLogs = () => {
  if (typeof window === 'undefined') return;
  
  try {
    const previousLogs = JSON.parse(localStorage.getItem('auth_debug_logs') || '[]');
    if (previousLogs.length > 0) {
      console.log('📜 ==================== LOGS ANTERIORES (antes del redirect) ====================');
      previousLogs.forEach((log: any) => {
        const args = log.args?.map((arg: any) => {
          try {
            return JSON.parse(arg);
          } catch {
            return arg;
          }
        }) || [];
        console.log(`  [${new Date(log.time).toLocaleTimeString()}] ${log.message}`, ...args);
      });
      console.log('📜 ==================== FIN DE LOGS ANTERIORES ====================');
    }
  } catch (e) {
    // Ignorar errores
  }
};

export const clearAuthLogs = () => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem('auth_debug_logs');
  } catch (e) {
    // Ignorar errores
  }
};
