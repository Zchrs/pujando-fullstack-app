import { Tabs } from "../../../components/Tabs";
import { AdminBidPayments } from "../../../components/AdminBidPayments";
import { RevenueCharts } from "./RevenueCharts";

export function Finances() {
  const tabs = [
    { label: "Pagos de pujas", content: <AdminBidPayments key="all" status="all" /> },
    { label: "Pujas aprobadas", content: <AdminBidPayments key="approved" status="approved" /> },
    { label: "Pujas pendientes", content: <AdminBidPayments key="pending" status="pending" /> },
    { label: "Pujas canceladas", content: <AdminBidPayments key="rejected" status="rejected" /> },
    { label: "Pujas vencidas", content: <AdminBidPayments key="expired" status="expired" /> },
    { label: "Recaudo", content: <RevenueCharts /> },
  ];
  return <Tabs tabs={tabs} />;
}
