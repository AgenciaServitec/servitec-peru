import React, { useMemo, useState } from "react";
import { IconPlus, IconSearch } from "@tabler/icons-react";
import { isEmpty } from "lodash";
import { useCollectionData } from "react-firebase-hooks/firestore";
import { useNavigate } from "react-router-dom";
import styled, { css } from "styled-components";
import {
  Button,
  Col,
  Input,
  Row,
  Title,
  useModalConfirm,
  useNotification,
} from "../../components";
import {
  commissionsRef,
  type CommissionVoucher,
  deleteCommission,
  updateCommission,
} from "../../firebase/collections";
import { useDefaultFirestoreProps } from "../../hooks";
import { CommissionsTable } from "./CommissionsTable.tsx";

export const CommissionsIntegration: React.FC = () => {
  const navigate = useNavigate();
  const { modalConfirm } = useModalConfirm();
  const { notification } = useNotification();
  const { assignDeleteProps, assignUpdateProps } = useDefaultFirestoreProps();

  const [search, setSearch] = useState("");

  const commissionsQuery = useMemo(
    () => commissionsRef.where("isDeleted", "==", false),
    []
  );

  const [commissions = [], loading] =
    useCollectionData<CommissionVoucher>(commissionsQuery);

  const filteredCommissions = useMemo(() => {
    if (isEmpty(search.trim())) return commissions;
    const term = search.toLowerCase().trim();
    return commissions.filter((item) => {
      const text =
        `${item.serialNumber} ${item.userFullName} ${item.notes || ""}`.toLowerCase();
      return text.includes(term);
    });
  }, [commissions, search]);

  const onConfirmRemove = (item: CommissionVoucher) => {
    modalConfirm({
      content: "El registro de comisión se eliminará",
      onOk: async () => {
        await deleteCommission(item.id, assignDeleteProps(item));
        notification({
          type: "success",
          title: "¡Comisión eliminada!",
        });
      },
    });
  };

  const onChangeStatus = async (
    item: CommissionVoucher,
    status: "approved" | "rejected"
  ) => {
    await updateCommission(item.id, assignUpdateProps({ ...item, status }));
    notification({
      type: "success",
      title: status === "approved" ? "Comisión aprobada" : "Comisión rechazada",
    });
  };

  return (
    <Row gutter={[16, 16]}>
      <Col span={24}>
        <Row gutter={[16, 12]} justify="space-between" align="middle">
          <Col>
            <ResponsivePageTitle level={2}>
              Comisiones ({filteredCommissions.length})
            </ResponsivePageTitle>
          </Col>
          <Col>
            <Button
              type="primary"
              size="large"
              icon={<IconPlus size={18} stroke={2} />}
              onClick={() => navigate("/commissions/new")}
            >
              Registrar Comisión
            </Button>
          </Col>
        </Row>
      </Col>

      <Col span={24}>
        <Input
          label="Buscar por número de serie o usuario"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          name="commissionSearch"
          suffix={<IconSearch size={18} stroke={1.75} />}
        />
      </Col>

      <Col span={24}>
        <CommissionsTable
          commissions={filteredCommissions}
          loading={loading}
          onEditCommission={(item) => navigate(`/commissions/${item.id}`)}
          onRemoveCommission={onConfirmRemove}
          onChangeStatus={onChangeStatus}
        />
      </Col>
    </Row>
  );
};

const ResponsivePageTitle = styled(Title)`
  ${({ theme }) => css`
    margin: 0 !important;
    font-size: clamp(1.35rem, 2.5vw, 1.85rem) !important;
    font-weight: ${theme.font_weight.semibold} !important;
    line-height: 1.25 !important;
    color: ${theme.colors.fontPrimary} !important;
  `}
`;
