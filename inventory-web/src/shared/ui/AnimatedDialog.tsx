import { Dialog, Slide } from '@mui/material';
import type { DialogProps } from '@mui/material';
import { forwardRef } from 'react';
import type { ReactElement, Ref } from 'react';
import type { TransitionProps } from '@mui/material/transitions';

const Transition = forwardRef(function Transition(
  props: TransitionProps & {
    children: ReactElement<any, any>;
  },
  ref: Ref<unknown>,
) {
  return <Slide direction="up" ref={ref} {...props} />;
});

export const AnimatedDialog = (props: DialogProps) => {
  const { sx, ...otherProps } = props;
  return (
    <Dialog
      {...otherProps}
      TransitionComponent={Transition}
      sx={{
        '& .MuiDialog-paper': {
          borderRadius: 3,
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.15)',
        },
        ...sx,
      }}
    />
  );
};
