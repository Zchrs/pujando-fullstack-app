# Botón de pagos Bold

Configura las siguientes variables en el entorno del backend (`.env.development` o `.env.production` según corresponda):

```dotenv
BOLD_IDENTITY_KEY=
BOLD_SECRET_KEY=
```

Obtén las llaves del comercio en Bold. Reinicia el backend después de configurarlas. Sin ambas llaves se mantiene el flujo Bre-B existente.

El botón utiliza el total de la reserva generado por el servidor. Configura en Bold el webhook hacia `https://TU_API/api/payments/bold/webhook` y usa el secreto del webhook en `BOLD_WEBHOOK_SECRET` (si no está definido, se usa `BOLD_SECRET_KEY`). Cuando Bold envía `SALE_APPROVED`, el backend confirma la reserva automáticamente y Finanzas la muestra como aprobada. Los rechazos de Bold también actualizan la reserva.

Todas las reservas duran 2 horas para usuarios e invitados. Si el pago aprobado llega después de que la reserva haya vencido o sus pujas ya no están disponibles, revisa la transacción directamente en Bold para conciliarla.

Documentación oficial: https://developers.bold.co/pagos-en-linea/boton-de-pagos/integracion-manual/integracion-manual
