import React, { useMemo } from "react";
import { IconCheck, IconEdit, IconTrash, IconX } from "@tabler/icons-react";
import { Image, Tag } from "antd";
import type { ColumnsType } from "antd/es/table";
import dayjs from "dayjs";
import { orderBy } from "lodash";
import { CanAccess, IconAction, Space, Table } from "../../components";
import type { CommissionVoucher } from "../../firebase/collections";

interface CommissionsTableProps {
  commissions: CommissionVoucher[];
  loading: boolean;
  onEditCommission: (item: CommissionVoucher) => void;
  onRemoveCommission: (item: CommissionVoucher) => void;
  onChangeStatus?: (
    item: CommissionVoucher,
    status: "approved" | "rejected"
  ) => void;
}

const STATUS_MAP: Record<
  CommissionVoucher["status"],
  { label: string; color: string }
> = {
  pending: { label: "Pendiente", color: "warning" },
  approved: { label: "Aprobada", color: "success" },
  rejected: { label: "Rechazada", color: "error" },
};

export const CommissionsTable: React.FC<CommissionsTableProps> = ({
  commissions,
  loading,
  onEditCommission,
  onRemoveCommission,
  onChangeStatus,
}) => {
  const columns = useMemo<ColumnsType<CommissionVoucher>>(
    () => [
      {
        title: "Fecha",
        dataIndex: "createAt",
        key: "createAt",
        width: 140,
        align: "center",
        render: (createAt: any) => {
          if (!createAt) return "-";
          const date = createAt?.toDate ? createAt.toDate() : createAt;
          return dayjs(date).format("DD/MM/YYYY HH:mm");
        },
      },
      {
        title: "Usuario",
        dataIndex: "userFullName",
        key: "userFullName",
        width: 180,
      },
      {
        title: "Comprobante",
        dataIndex: "voucherType",
        key: "voucherType",
        width: 140,
        align: "center",
        render: (type: CommissionVoucher["voucherType"]) => (
          <Tag color={type === "boleta" ? "blue" : "purple"}>
            {type === "boleta" ? "Boleta" : "Nota de Venta"}
          </Tag>
        ),
      },
      {
        title: "N° de Serie",
        dataIndex: "serialNumber",
        key: "serialNumber",
        width: 150,
        align: "center",
        render: (serial: string) => <strong>{serial}</strong>,
      },
      {
        title: "Foto",
        dataIndex: "voucherImage",
        key: "voucherImage",
        width: 100,
        align: "center",
        render: (image: CommissionVoucher["voucherImage"]) =>
          image?.url ? (
            <Image
              src={image.thumbUrl || image.url}
              alt="Comprobante"
              width={44}
              height={44}
              style={{ objectFit: "cover", borderRadius: 6 }}
            />
          ) : (
            "-"
          ),
      },
      {
        title: "Monto",
        dataIndex: "saleAmount",
        key: "saleAmount",
        width: 110,
        align: "center",
        render: (amount?: number) =>
          amount !== undefined ? `S/ ${Number(amount).toFixed(2)}` : "-",
      },
      {
        title: "Estado",
        dataIndex: "status",
        key: "status",
        width: 120,
        align: "center",
        render: (status: CommissionVoucher["status"] = "pending") => {
          const info = STATUS_MAP[status] || STATUS_MAP.pending;
          return <Tag color={info.color}>{info.label}</Tag>;
        },
      },
      {
        title: "Acciones",
        key: "actions",
        width: 140,
        align: "center",
        fixed: "right",
        render: (_, item) => (
          <Space size="small">
            {onChangeStatus && item.status === "pending" && (
              <>
                <CanAccess permission="commissions_approve">
                  <IconAction
                    tooltipTitle="Aprobar comisión"
                    icon={<IconCheck size={16} stroke={2} />}
                    iconStyles={{
                      color: (theme) => theme.colors.success,
                      hoverColor: (theme) => theme.colors.success,
                    }}
                    onClick={() => onChangeStatus(item, "approved")}
                  />
                </CanAccess>
                <CanAccess permission="commissions_approve">
                  <IconAction
                    tooltipTitle="Rechazar comisión"
                    icon={<IconX size={16} stroke={2} />}
                    iconStyles={{
                      color: (theme) => theme.colors.error,
                      hoverColor: (theme) => theme.colors.error,
                    }}
                    onClick={() => onChangeStatus(item, "rejected")}
                  />
                </CanAccess>
              </>
            )}
            <IconAction
              tooltipTitle="Editar"
              icon={<IconEdit size={16} stroke={1.75} />}
              onClick={() => onEditCommission(item)}
            />
            <IconAction
              tooltipTitle="Eliminar"
              icon={<IconTrash size={16} stroke={1.75} />}
              iconStyles={{
                color: (theme) => theme.colors.error,
                hoverColor: (theme) => theme.colors.error,
              }}
              onClick={() => onRemoveCommission(item)}
            />
          </Space>
        ),
      },
    ],
    [onChangeStatus, onEditCommission, onRemoveCommission]
  );

  const dataSource = useMemo(
    () => orderBy(commissions, ["createAt"], ["desc"]),
    [commissions]
  );

  return (
    <Table
      rowKey="id"
      columns={columns}
      dataSource={dataSource}
      loading={loading}
      size="small"
      scroll={{ x: 1050 }}
    />
  );
};
