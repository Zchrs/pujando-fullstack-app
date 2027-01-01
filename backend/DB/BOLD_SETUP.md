# Botón de pagos Bold

Configura las siguientes variables en el entorno del backend (`.env.development` o `.env.production` según corresponda):

```dotenv
BOLD_IDENTITY_KEY=
BOLD_SECRET_KEY=
BOLD_DATAPHONE_IDENTITY_KEY=
```

Obtén las llaves del comercio en Bold. Reinicia el backend después de configurarlas. Sin ambas llaves se mantiene el flujo Bre-B existente.

El botón utiliza el total de la reserva generado por el servidor. Configura en Bold el webhook hacia `https://TU_API/api/payments/bold/webhook`. La firma `x-bold-signature` debe validarse con la llave secreta correspondiente a la integración que procesó el pago; configura esa llave como `BOLD_WEBHOOK_SECRET` (si no está definida, se usa `BOLD_SECRET_KEY`). En los links creados mediante API, Bold reporta el ID del link (`LNK_…`) como `data.metadata.reference`; el backend guarda y relaciona ese ID con la reserva. Al recibir `SALE_APPROVED`, confirma la reserva automáticamente para que aparezca aprobada en Finanzas. También consulta periódicamente el estado de los links pendientes como respaldo del webhook.

Para recuperar pagos históricos desde Finanzas, configura `BOLD_DATAPHONE_IDENTITY_KEY` con la llave de identidad API Datáfono habilitada para consultar notificaciones de transacciones. En **Pagos de pujas**, pega uno o más IDs de transacción Bold en **Recuperar pagos históricos de Bold**. El backend comprueba que cada transacción esté aprobada y que coincidan monto y correo con una única reserva antes de cambiarla a aprobada. No compartas las llaves en el chat.

Todas las reservas duran 2 horas para usuarios e invitados. Los links creados antes de guardar su ID se recuperan desde Finanzas con el ID de transacción de Bold.

Documentación oficial: https://developers.bold.co/pagos-en-linea/boton-de-pagos/integracion-manual/integracion-manual
