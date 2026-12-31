import { Tabs } from "../../../components/Tabs";
import { AdminBidPayments } from "../../../components/AdminBidPayments";
import { AuctionBidManager } from "./AuctionBidManager";

export function Auctions() {
  const tabs = [
    { label: "Subastas", content: <AuctionBidManager /> },
    { label: "Aprobadas", content: <AdminBidPayments key="approved" status="approved" /> },
    { label: "Pendientes", content: <AdminBidPayments key="pending" status="pending" /> },
    { label: "Rechazadas", content: <AdminBidPayments key="rejected" status="rejected" /> },
    { label: "Vencidas", content: <AdminBidPayments key="expired" status="expired" /> },
  ];
  return <Tabs tabs={tabs} />;
}
