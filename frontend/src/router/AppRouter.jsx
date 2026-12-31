import { useEffect } from "react";
import { AuctionDetail, CatalogFavorites } from "../views/home/auctions/AuctionCatalog";
import { UserProfile } from "../views/users/clients/profile/UserProfile";
import { ClientTestimonials } from "../views/users/clients/testimonials/ClientTestimonials";
import { ClientBidHistory } from "../views/users/clients/ClientDashboard";
import { AdminOverview } from "../views/admin/auth/AdminOverview";
import { Route, Routes } from "react-router-dom";
import { useDispatch } from "react-redux";
import {
  About,
  LoginAdmin,
  AdminHome,
  RegisterAdmin,
  Advisors,
  Appraisals,
  Approved,
  AuthHome,
  CheckOut,
  Clients,
  CommerceIndustry,
  Comunications,
  Consultancies,
  Contact,
  Coverage,
  DataTreathment,
  DetailSales,
  Finances,
  ForRentAuctionsw,
  Home,
  HomeAuctions,
  PublicAuctions,
  Leases,
  LocationImprovements,
  Login,
  Mision,
  Mortgage,
  Pqrs,
  PrivPoly,
  Auctions,
  PropertyList,
  QualityPolicy,
  RecentAuctions,
  Register,
  Rejected,
  Reports,
  Sales,
  Settings,
  Statics,
  Targets,
  Users,
  UserStatuses,
  Validations,
  Values,
  Vision,
  AdvisorDashboard,
  ClientDashboard,
  SectionsComponent,
  Issues,
  Verify,
  VerifyCode,
  RecoveryPasshordHome,
  Recovery,
  TyC,
  FaQ,
} from "../../index";
import { AdvisorLogin } from "../views/home/auth/AdvisorLogin";
import { AdvisorRegister } from "../views/home/auth/AdvisorRegister";
import { AuthAdvisorHome } from "../views/home/auth/AuthAdvisorHome";

import {
  startChecking,
  startCheckingAdmin,
  startCheckingAdvisor,
} from "../actions/authActions";
import { AuthHomeAdmin } from "../views/admin/auth/AuthHomeAdmin";
import { MyPropertie } from "../views/users/clients/auctions/MyPropertie";
import { Documents } from "../views/users/clients/auctions/Documents";

export const AppRouter = () => {
  return (
    <Routes>
      <Route exact path="/*" element={<Home />} />
      <Route exact path="auctions" element={<PublicAuctions />} />
      <Route exact path="sales" element={<Sales />} />
      <Route exact path="leases" element={<Leases />} />
      <Route exact path="list-your-property" element={<PropertyList />} />
      <Route exact path="client/register" element={<Register />} />
      <Route exact path="client/login" element={<Login />} />
      <Route exact path="advisor/register" element={<AdvisorLogin />} />
      <Route exact path="advisor/login" element={<AdvisorLogin />} />
      <Route exact path="coverage" element={<Coverage />} />
      <Route exact path="faq" element={<FaQ />} />
      <Route exact path="contact" element={<Contact />} />
      <Route exact path="pqrs" element={<Pqrs />} />
      <Route exact path="legal" element={<TyC />} />
      <Route exact path="data-treatment" element={<DataTreathment />} />
      <Route
        exact
        path="superintendency-of-industria-and-commerce"
        element={<CommerceIndustry />}
      />
      <Route exact path="about" element={<About />} />
      <Route exact path="mision" element={<Mision />} />
      <Route exact path="vision" element={<Vision />} />
      <Route exact path="values" element={<Values />} />
      <Route exact path="Targets" element={<Targets />} />
      <Route exact path="quality-policy" element={<QualityPolicy />} />
      <Route exact path="privacy-policy" element={<PrivPoly />} />
      <Route exact path="mortgage" element={<Mortgage />} />
      <Route
        exact
        path="location-improvements"
        element={<LocationImprovements />}
      />
      <Route exact path="appraisals" element={<Appraisals />} />
      <Route exact path="consultancies" element={<Consultancies />} />
    </Routes>
  );
};
export const VerifyRouter = () => {
  return (
    <Routes>
      <Route exact path="/*" element={<Verify />} />

      <Route
        exact
        path="clients/account/verify/:userId/:token"
        element={<VerifyCode />}
      />
    </Routes>
  );
};

export const VerifyAdvisorRouter = () => {
  return (
    <Routes>
      <Route exact path="/*" element={<Verify />} />

      <Route
        exact
        path="advisors/account/verify/:advisorId/:token"
        element={<VerifyCode />}
      />
    </Routes>
  );
};

export const AuthRouter = () => {
  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(startChecking());
  }, [dispatch]);

  return (
    <Routes>
      <Route exact path="/*" element={<AuthHome />} />

      <Route exact path="login" element={<Login />} />
      <Route exact path="register" element={<Register />} />
    </Routes>
  );
};

export const DashboardClientsRouter = () => {
  const dispatch = useDispatch();
  useEffect(() => {
    dispatch(startChecking());
  }, [dispatch]);

  return (
    <>
      <Routes>
        <Route index element={<ClientDashboard />} />
        <Route path="offers" element={<ClientBidHistory />} />
        <Route path="history" element={<ClientBidHistory history />} />
        <Route path="favorites" element={<CatalogFavorites />} />
        <Route exact path="profile" element={<UserProfile />} />
        <Route exact path="testimonials" element={<ClientTestimonials />} />
        <Route exact path="auctions" element={<MyPropertie />} />
        <Route exact path="documents" element={<Documents />} />
        <Route exact path="issues" element={<Issues />} />
        <Route exact path="settings" element={<Settings />} />
      </Routes>
    </>
  );
};

export const AuthAdvisorRouter = () => {
  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(startCheckingAdvisor());
  }, [dispatch]);

  return (
    <Routes>
      <Route exact path="/*" element={<AuthAdvisorHome />} />

      <Route exact path="login" element={<AdvisorLogin />} />
      <Route exact path="register" element={<AdvisorRegister />} />
    </Routes>
  );
};

export const DashboardAdvisorRouter = () => {
  const dispatch = useDispatch();
  useEffect(() => {
    dispatch(startCheckingAdvisor());
  }, [dispatch]);

  return (
    <>
      <Routes>
        <Route exact path="/*" element={<AdvisorDashboard />} />
        <Route exact path="sales" element={<SectionsComponent sales />} />
        <Route
          exact
          path="profile"
          element={<SectionsComponent userAdvisor />}
        />
        <Route exact path="finances" element={<SectionsComponent finances />} />
        <Route exact path="reports" element={<Reports />} />
        <Route exact path="statics" element={<Statics />} />
        <Route exact path="auctions" element={<Auctions />} />
        <Route exact path="leased" element={<Auctions />} />
        <Route exact path="clients" element={<SectionsComponent client />} />
        <Route exact path="settings" element={<Settings />} />
      </Routes>
    </>
  );
};

export const AuthAdminRouter = () => {
  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(startCheckingAdmin());
  }, [dispatch]);

  return (
    <Routes>
      <Route index element={<LoginAdmin />} />
      <Route path="*" element={<AuthHomeAdmin />} />

      <Route exact path="login" element={<LoginAdmin />} />
      <Route exact path="register" element={<RegisterAdmin />} />
    </Routes>
  );
};

export const RecoveryPasswordRouterAdvisor = () => {
  return (
    <Routes>
      <Route exact path="/*" element={<Recovery />} />

      <Route
        exact
        path="recovery-password"
        element={<RecoveryPasshordHome />}
      />
      <Route exact path="recovery-send-code" element={<CheckOut />} />
    </Routes>
  );
};
export const RecoveryPasswordRouterClient = () => {
  return (
    <Routes>
      <Route exact path="/*" element={<Recovery />} />

      <Route
        exact
        path="recovery-password"
        element={<RecoveryPasshordHome />}
      />
      <Route exact path="recovery-send-code" element={<CheckOut />} />
    </Routes>
  );
};

export const DashboardAdminRouter = () => {
  const dispatch = useDispatch();
  useEffect(() => {
    dispatch(startCheckingAdmin());
  }, [dispatch]);

  return (
    <>
      <Routes>
        <Route index element={<AdminOverview />} />
        <Route path="herramientas" element={<AdminHome />} />
        <Route exact path="sales" element={<DetailSales />} />
        <Route
          exact
          path="auctions-for-rent"
          element={<ForRentAuctionsw />}
        />
        <Route exact path="recent-auctions" element={<RecentAuctions />} />
        <Route exact path="comunications" element={<Comunications />} />
        <Route exact path="finances" element={<Finances />} />
        <Route exact path="reports" element={<Reports />} />
        <Route exact path="statics" element={<Statics />} />
        <Route exact path="auctions" element={<Auctions />} />
        <Route exact path="aproved-auctions" element={<Approved />} />
        <Route exact path="rejected-auctions" element={<Rejected />} />
        <Route exact path="clients" element={<Clients />} />
        <Route exact path="Users" element={<Users />} />
        <Route exact path="validations" element={<Validations />} />
        <Route exact path="user-status" element={<UserStatuses />} />
        <Route exact path="clients/advivosrs" element={<Advisors />} />
        <Route exact path="settings" element={<Settings />} />
      </Routes>
    </>
  );
};

export const AuctionsRouter = () => {
  return (
    <Routes>
      <Route exact path="/*" element={<HomeAuctions />} />
      <Route exact path=":propertyId" element={<AuctionDetail />} />
      <Route exact path=":propertyId/checkout" element={<CheckOut />} />
    </Routes>
  );
};
