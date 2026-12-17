import type { GlobalConfig } from 'payload';

export const ExchangeRates: GlobalConfig = {
  slug: 'exchange-rates',
  label: 'Tipos de Cambio',
  access: {
    read: () => true,
    update: ({ req: { user } }) => Boolean(user),
  },
  fields: [
    {
      name: 'megaTravelMode',
      type: 'select',
      label: 'MEGA Travel - Modo',
      defaultValue: 'auto',
      required: true,
      options: [
        { label: 'Automático (desde megatravel.com.mx)', value: 'auto' },
        { label: 'Manual (valor personalizado)', value: 'manual' },
      ],
    },
    {
      name: 'megaTravelRate',
      type: 'number',
      label: 'MEGA Travel - Tipo de cambio manual / respaldo (MXN)',
      min: 1,
      max: 100,
      admin: {
        step: 0.01,
        description:
          'Se usa directamente en modo Manual, o como valor de respaldo si el sitio de Mega Travel no responde en modo Automático.',
      },
    },
    {
      name: 'megaTravelVisible',
      type: 'checkbox',
      label: 'Mostrar tipo de cambio de MEGA Travel en el menú',
      defaultValue: true,
    },
    {
      name: 'nefertariMode',
      type: 'select',
      label: 'Nefertari - Modo',
      defaultValue: 'auto',
      required: true,
      options: [
        { label: 'Automático (desde nefertaritravel.com.mx)', value: 'auto' },
        { label: 'Manual (valor personalizado)', value: 'manual' },
      ],
    },
    {
      name: 'nefertariRate',
      type: 'number',
      label: 'Nefertari - Tipo de cambio manual / respaldo (MXN)',
      min: 1,
      max: 100,
      admin: {
        step: 0.01,
        description:
          'Se usa directamente en modo Manual, o como valor de respaldo si el sitio de Nefertari no responde en modo Automático.',
      },
    },
    {
      name: 'nefertariVisible',
      type: 'checkbox',
      label: 'Mostrar tipo de cambio de Nefertari en el menú',
      defaultValue: true,
    },
  ],
};
