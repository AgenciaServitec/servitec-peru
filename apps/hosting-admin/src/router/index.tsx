import { Navigate, Route, Routes } from "react-router-dom";
import * as A from "../pages";
import { AdminLayout, PublicLayout } from "../components";
import { PrivateRoute } from "./PrivateRoute";
import { DailyReportsIntegration } from "../pages/dailyReports";

export function Router() {
  return (
    <Routes>
      <Route path="/login" element={<A.Login />} />
      <Route path="/register" element={<A.Register />} />
      <Route
        path="/assistances/assistance"
        element={
          <PublicLayout>
            <A.AssistanceIntegration />
          </PublicLayout>
        }
      />
      <Route
        path="/quotations/:quotationId/sheets"
        element={<A.QuotationSheets />}
      />

      <Route path="/" element={<PrivateRoute />}>
        <Route
          path="home"
          element={
            <AdminLayout>
              <A.Home />
            </AdminLayout>
          }
        />
        <Route
          path="profile"
          element={
            <AdminLayout>
              <A.Profile />
            </AdminLayout>
          }
        />
        <Route
          path="quotations"
          element={
            <AdminLayout>
              <A.QuotationsIntegrations />
            </AdminLayout>
          }
        />
        <Route
          path="quotations/:quotationId"
          element={
            <AdminLayout>
              <A.QuotationIntegration />
            </AdminLayout>
          }
        />
        <Route
          path="services-requests"
          element={
            <AdminLayout>
              <A.ServicesRequestsIntegrations />
            </AdminLayout>
          }
        />
        <Route
          path="services-requests/:serviceRequestId"
          element={
            <AdminLayout>
              <A.ServiceRequestIntegration />
            </AdminLayout>
          }
        />
        <Route
          path="suppliers"
          element={
            <AdminLayout>
              <A.SuppliersIntegration />
            </AdminLayout>
          }
        />
        <Route
          path="suppliers/:supplierId"
          element={
            <AdminLayout>
              <A.SupplierIntegration />
            </AdminLayout>
          }
        />
        <Route
          path="assistances"
          element={
            <AdminLayout>
              <A.AssistancesIntegration />
            </AdminLayout>
          }
        />
        <Route
          path="assistances/new"
          element={
            <AdminLayout>
              <A.AssistancesIntegration />
            </AdminLayout>
          }
        />
        <Route
          path="assistances/register"
          element={
            <AdminLayout>
              <A.FaceRegistration />
            </AdminLayout>
          }
        />
        <Route
          path="daily-reports"
          element={
            <AdminLayout>
              <DailyReportsIntegration />
            </AdminLayout>
          }
        />
        <Route
          path="users"
          element={
            <AdminLayout>
              <A.Users />
            </AdminLayout>
          }
        />
        <Route
          path="users/:userId"
          element={
            <AdminLayout>
              <A.UserIntegration />
            </AdminLayout>
          }
        />
        <Route
          path="roles-and-permissions"
          element={
            <AdminLayout>
              <A.RolesList />
            </AdminLayout>
          }
        />
        <Route
          path="roles-and-permissions/:roleAndPermissionId"
          element={
            <AdminLayout>
              <A.RoleIntegration />
            </AdminLayout>
          }
        />
        <Route
          path="web-manager/contacts"
          element={
            <AdminLayout>
              <A.ContactsIntegration />
            </AdminLayout>
          }
        />
        <Route
          path="web-manager/sites"
          element={
            <AdminLayout>
              <A.SitesIntegration />
            </AdminLayout>
          }
        />
        <Route
          path="web-manager/sites/:siteId"
          element={
            <AdminLayout>
              <A.SiteIntegration />
            </AdminLayout>
          }
        />
        <Route
          path="web-manager/entries"
          element={
            <AdminLayout>
              <A.EntriesIntegration />
            </AdminLayout>
          }
        />
        <Route
          path="web-manager/reviews"
          element={
            <AdminLayout>
              <A.ReviewsIntegration />
            </AdminLayout>
          }
        />
        <Route
          path="tools/qr-generator"
          element={
            <AdminLayout>
              <A.QrsGeneratorIntegration />
            </AdminLayout>
          }
        />
        <Route
          path="tools/qr-generator/:qrGeneratorId"
          element={
            <AdminLayout>
              <A.QrGeneratorIntegration />
            </AdminLayout>
          }
        />
        <Route
          path="inventory/products/:productId"
          element={
            <AdminLayout>
              <A.ProductIntegration />
            </AdminLayout>
          }
        />
        <Route
          path="inventory/products"
          element={
            <AdminLayout>
              <A.ProductsIntegrations />
            </AdminLayout>
          }
        />
        <Route
          path="inventory/branches/:branchId"
          element={
            <AdminLayout>
              <A.BranchIntegration />
            </AdminLayout>
          }
        />
        <Route
          path="inventory/branches"
          element={
            <AdminLayout>
              <A.BranchIntegration />
            </AdminLayout>
          }
        />
        <Route
          path="commissions"
          element={
            <AdminLayout>
              <A.CommissionsIntegration />
            </AdminLayout>
          }
        />
        <Route
          path="commissions/:commissionId"
          element={
            <AdminLayout>
              <A.CommissionIntegration />
            </AdminLayout>
          }
        />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
