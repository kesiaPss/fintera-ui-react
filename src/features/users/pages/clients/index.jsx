import { useParams } from "react-router-dom";
import ClientsPortfolioView from "./ClientsPortfolioView";

// Route /users/:id/clients — one seller's client portfolio.
function SellerClients() {
  const { id } = useParams();
  return <ClientsPortfolioView key={id} sellerId={Number(id)} />;
}

export default SellerClients;
