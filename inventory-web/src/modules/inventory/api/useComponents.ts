import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../auth/useAuth';
import {
  addComponent,
  updateComponent,
  removeComponent,
  getComponentsByPc,
  getSpareComponents,
} from '../../../services/components';
import type { Component } from '../../../shared/types';

export const useComponents = (pcId?: string) => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  // Obtener componentes activos de un PC
  const componentsQuery = useQuery({
    queryKey: ['components', pcId],
    queryFn: () => getComponentsByPc(pcId!),
    enabled: !!pcId,
  });

  // Obtener componentes de repuesto
  const spareComponentsQuery = useQuery({
    queryKey: ['components', 'spare'],
    queryFn: getSpareComponents,
  });

  // Añadir componente
  const addComponentMutation = useMutation({
    mutationFn: (data: Omit<Component, 'id'>) =>
      addComponent(data, user?.uid || '', user?.email || ''),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['components'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
    },
  });

  // Actualitzar componente
  const updateComponentMutation = useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: Partial<Component>;
    }) => updateComponent(id, data, user?.uid || '', user?.email || ''),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['components'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
    },
  });

  // Remover componente
  const removeComponentMutation = useMutation({
    mutationFn: ({
      id,
      name,
      pcId,
    }: {
      id: string;
      name: string;
      pcId?: string;
    }) =>
      removeComponent(id, name, user?.uid || '', user?.email || '', pcId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['components'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
    },
  });

  return {
    // Queries
    components: componentsQuery.data || [],
    isLoadingComponents: componentsQuery.isLoading,
    spareComponents: spareComponentsQuery.data || [],
    isLoadingSpareComponents: spareComponentsQuery.isLoading,

    // Mutations
    addComponent: addComponentMutation.mutate,
  isAddingComponent: (addComponentMutation as any).isLoading ?? (addComponentMutation as any).status === 'loading',
    updateComponent: updateComponentMutation.mutate,
  isUpdatingComponent: (updateComponentMutation as any).isLoading ?? (updateComponentMutation as any).status === 'loading',
    removeComponent: removeComponentMutation.mutate,
  isRemovingComponent: (removeComponentMutation as any).isLoading ?? (removeComponentMutation as any).status === 'loading',
  };
};