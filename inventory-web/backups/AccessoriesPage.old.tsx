import { useState } from 'react';
import {
  Box,
  Typography,
  Button,
  import { Box } from '@mui/material';
  converter: 'Conversor',
  charger: 'Cargador',
  export const AccessoriesPage = () => {
    return (
      <Box sx={{ p: 3, height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <UnderConstruction 
            title="¡Construyendo algo Especial!" 
            message="Estamos mejorando el sistema de gestión de accesorios para ofrecerte una experiencia más intuitiva y potente. ¡Vuelve pronto para descubrir las nuevas funcionalidades!"
          />
      </Box>
    );
  };

  export default AccessoriesPage;