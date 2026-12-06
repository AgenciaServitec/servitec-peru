import { IconPlus } from "@tabler/icons-react";
import { useCollectionData } from "react-firebase-hooks/firestore";
import { type NavigateFunction, useNavigate } from "react-router-dom";
import styled, { css } from "styled-components";
import { Button, CanAccess, Col, Row, Title } from "../../components";
import { firestore } from "../../firebase";
import type { Supplier } from "../../globalTypes";
import { SuppliersTable } from "./SuppliersTable";

interface SuppliersProps {
  navigate: NavigateFunction;
  suppliers: Supplier[];
  suppliersLoading: boolean;
}

export function SuppliersIntegration() {
  const navigate = useNavigate();

  const [suppliers = [], suppliersLoading, suppliersError] =
    useCollectionData<Supplier>(
      firestore.collection("suppliers").where("isDeleted", "==", false)
    );

  if (suppliersError) {
    console.error("Error cargando proveedores:", suppliersError);
  }

  return (
    <Suppliers
      suppliers={suppliers}
      navigate={navigate}
      suppliersLoading={suppliersLoading}
    />
  );
}

function Suppliers({ navigate, suppliers, suppliersLoading }: SuppliersProps) {
  return (
    <Row gutter={[16, 16]}>
      <Col span={24}>
        <Row gutter={[16, 12]} justify="space-between" align="middle">
          <Col>
            <ResponsivePageTitle level={2}>
              Proveedores ({suppliers.length})
            </ResponsivePageTitle>
          </Col>
          <Col>
            <CanAccess permission="suppliers_create">
              <Button
                type="primary"
                icon={<IconPlus size={18} stroke={2} />}
                size="large"
                onClick={() => navigate("/suppliers/new")}
              >
                Agregar Proveedor
              </Button>
            </CanAccess>
          </Col>
        </Row>
      </Col>

      <Col span={24}>
        <CanAccess permission="suppliers_view_all">
          <SuppliersTable
            suppliers={suppliers}
            suppliersLoading={suppliersLoading}
          />
        </CanAccess>
      </Col>
    </Row>
  );
}

const ResponsivePageTitle = styled(Title)`
  ${({ theme }) => css`
    margin: 0 !important;
    font-size: clamp(1.35rem, 2.5vw, 1.85rem) !important;
    font-weight: ${theme.font_weight.semibold} !important;
    line-height: 1.25 !important;
    color: ${theme.colors.fontPrimary} !important;
  `}
`;
