import { Tabs } from "../../../components/Tabs";
import { AdminBidPayments } from "../../../components/AdminBidPayments";

export function Finances() {
  const tabs = [
    { label: "Pagos de pujas", content: <AdminBidPayments key="all" status="all" /> },
    { label: "Pujas aprobadas", content: <AdminBidPayments key="approved" status="approved" /> },
    { label: "Pujas pendientes", content: <AdminBidPayments key="pending" status="pending" /> },
    { label: "Pujas canceladas", content: <AdminBidPayments key="rejected" status="rejected" /> },
    { label: "Pujas vencidas", content: <AdminBidPayments key="expired" status="expired" /> },
  ];
  return <Tabs tabs={tabs} />;
}
