import React, { useCallback, useMemo } from "react";
import {
  IconBrandWhatsapp,
  IconEdit,
  IconFileTypePdf,
  IconSend,
  IconTrash,
} from "@tabler/icons-react";
import type { ColumnsType } from "antd/es/table";
import { isEmpty, truncate } from "lodash";
import { useNavigate } from "react-router-dom";
import {
  CanAccess,
  IconAction,
  Space,
  Table,
  useModalConfirm,
  useNotification,
} from "../../components";
import { deleteQuotation } from "../../firebase/collections";
import { useDefaultFirestoreProps } from "../../hooks";
import { theme } from "../../styles";

export interface QuotationItem {
  id: string;
  sequenceNumber?: number;
  contractNumber?: string;
  reportedIssueText?: string;
  analysisText?: string;
  solutionAndRecommendationsText?: string;
  client?: {
    firstName?: string;
    paternalSurname?: string;
    maternalSurname?: string;
    companyName?: string;
    email?: string;
    document?: {
      type?: string;
      number?: string;
    };
    phone?: {
      prefix?: string;
      number?: string;
    };
  };
}

interface QuotationTableProps {
  quotations: QuotationItem[];
  quotationsLoading: boolean;
}

export const QuotationTable: React.FC<QuotationTableProps> = ({
  quotations,
  quotationsLoading,
}) => {
  const navigate = useNavigate();
  const { assignDeleteProps } = useDefaultFirestoreProps();
  const { modalConfirm } = useModalConfirm();
  const { notification } = useNotification();

  const navigateTo = useCallback(
    (pathname: string) => navigate(pathname),
    [navigate]
  );

  const onDeleteQuotation = useCallback(
    async (quotation: QuotationItem) => {
      try {
        await deleteQuotation(quotation.id, assignDeleteProps(quotation));

        notification({
          type: "success",
          title: "¡Cotización eliminada exitosamente!",
        });
      } catch (e) {
        console.error(e);
      }
    },
    [assignDeleteProps, notification]
  );

  const onConfirmRemoveQuotation = useCallback(
    (quotation: QuotationItem): void => {
      modalConfirm({
        content: "La cotización se eliminará",
        onOk: async () => {
          await onDeleteQuotation(quotation);
        },
      });
    },
    [modalConfirm, onDeleteQuotation]
  );

  const columns = useMemo<ColumnsType<QuotationItem>>(
    () => [
      {
        title: "N°",
        key: "correlative",
        dataIndex: "sequenceNumber",
        width: 55,
        align: "center",
        render: (sequenceNumber?: number) => sequenceNumber || "-",
      },
      {
        title: "N° de Contrato",
        key: "contractNumber",
        dataIndex: "contractNumber",
        width: 120,
        align: "center",
        render: (contractNumber?: string) => contractNumber || "-",
      },
      {
        title: "Cliente",
        key: "client",
        dataIndex: "client",
        width: 170,
        align: "center",
        render: (_, quotation) => {
          const client = quotation.client;
          const isDni = client?.document?.type === "dni";

          if (isDni) {
            const fullName = [
              client?.paternalSurname,
              client?.maternalSurname,
              client?.firstName,
            ]
              .filter(Boolean)
              .join(" ");

            return (
              <Space align="center" direction="vertical" size={2}>
                <strong>{fullName || "-"}</strong>
                <span>
                  DNI: <strong>{client?.document?.number || "-"}</strong>
                </span>
              </Space>
            );
          }

          return (
            <Space align="center" direction="vertical" size={2}>
              <strong>{client?.companyName || "-"}</strong>
              <span>
                RUC: <strong>{client?.document?.number || "-"}</strong>
              </span>
            </Space>
          );
        },
      },
      {
        title: "Contacto",
        key: "contact",
        dataIndex: "contact",
        width: 160,
        align: "center",
        render: (_, quotation) => {
          const email = quotation.client?.email;
          const prefix = quotation.client?.phone?.prefix || "";
          const number = quotation.client?.phone?.number || "";
          const hasPhone = Boolean(number.trim());

          return (
            <Space direction="vertical" size={2}>
              {!isEmpty(email) ? <a href={`mailto:${email}`}>{email}</a> : "-"}
              <Space size={4}>
                {hasPhone && (
                  <IconAction
                    tooltipTitle="WhatsApp"
                    icon={<IconBrandWhatsapp size={17} stroke={1.75} />}
                    iconStyles={{ color: () => theme.colors.success }}
                    onClick={() =>
                      window.open(
                        `https://api.whatsapp.com/send?phone=${prefix.replace(
                          "+",
                          ""
                        )}${number}`,
                        "_blank",
                        "noopener,noreferrer"
                      )
                    }
                  />
                )}
                <span>
                  {prefix} {number || "-"}
                </span>
              </Space>
            </Space>
          );
        },
      },
      {
        title: "Problema",
        key: "reportedIssueText",
        dataIndex: "reportedIssueText",
        width: 160,
        align: "center",
        render: (text?: string) => (
          <span>{truncate(text, { length: 50 }) || "-"}</span>
        ),
      },
      {
        title: "Análisis",
        key: "analysisText",
        dataIndex: "analysisText",
        width: 160,
        align: "center",
        render: (text?: string) => (
          <span>{truncate(text, { length: 50 }) || "-"}</span>
        ),
      },
      {
        title: "Solución",
        key: "solutionAndRecommendationsText",
        dataIndex: "solutionAndRecommendationsText",
        width: 160,
        align: "center",
        render: (text?: string) => (
          <span>{truncate(text, { length: 50 }) || "-"}</span>
        ),
      },
      {
        title: "Acciones",
        key: "actions",
        dataIndex: "actions",
        width: 140,
        align: "center",
        fixed: "right",
        render: (_, quotation) => (
          <Space size="small">
            <CanAccess permission="quotes_edit">
              <IconAction
                tooltipTitle="Editar"
                icon={<IconEdit />}
                onClick={() => navigateTo(`/quotations/${quotation.id}`)}
              />
            </CanAccess>
            <CanAccess permission="quotes_view_pdf">
              <IconAction
                tooltipTitle="PDF"
                icon={<IconFileTypePdf />}
                iconStyles={{ color: () => theme.colors.error }}
                onClick={() => navigateTo(`${quotation.id}/sheets`)}
              />
            </CanAccess>
            <CanAccess permission="quotes_send_email">
              <IconAction
                tooltipTitle="Enviar por correo"
                icon={<IconSend />}
                iconStyles={{ color: () => theme.colors.info }}
                onClick={() => navigateTo(`/quotations/${quotation.id}`)}
              />
            </CanAccess>
            <CanAccess permission="quotes_delete">
              <IconAction
                tooltipTitle="Eliminar"
                icon={<IconTrash />}
                iconStyles={{ color: () => theme.colors.error }}
                onClick={() => onConfirmRemoveQuotation(quotation)}
              />
            </CanAccess>
          </Space>
        ),
      },
    ],
    [navigateTo, onConfirmRemoveQuotation]
  );

  return (
    <Table
      rowKey="id"
      columns={columns}
      dataSource={quotations}
      size="small"
      scroll={{ x: 1100 }}
      loading={quotationsLoading}
    />
  );
};
