import React, { useCallback, useMemo } from "react";
import {
  IconBrandWhatsapp,
  IconBuilding,
  IconDeviceMobile,
  IconEdit,
  IconExternalLink,
  IconId,
  IconMapPin,
  IconPhone,
  IconTrash,
} from "@tabler/icons-react";
import { Space } from "antd";
import type { ColumnsType } from "antd/es/table";
import { isEmpty, orderBy } from "lodash";
import { useNavigate } from "react-router-dom";
import styled, { css } from "styled-components";
import { CanAccess, IconAction, Table } from "../../components";
import { SpecialtyOptions } from "../../data-list";
import type { Supplier } from "../../globalTypes.ts";
import { theme } from "../../styles";

interface SuppliersTableProps {
  suppliers: Supplier[];
  suppliersLoading?: boolean;
  onRemoveSupplier?: (supplier: Supplier) => void;
}

export const SuppliersTable: React.FC<SuppliersTableProps> = ({
  suppliers,
  suppliersLoading,
  onRemoveSupplier,
}) => {
  const navigate = useNavigate();

  const navigateTo = useCallback(
    (pathname: string) => navigate(pathname),
    [navigate]
  );

  const specialtyMap = useMemo(
    () =>
      new Map<string, string>(
        SpecialtyOptions.map((opt) => [opt.value, opt.label])
      ),
    []
  );

  const sortedSuppliers = useMemo(
    () => orderBy(suppliers, ["createAt"], ["desc"]),
    [suppliers]
  );

  const columns = useMemo<ColumnsType<Supplier>>(
    () => [
      {
        title: "Encargado",
        key: "encargado",
        dataIndex: "fullName",
        width: 150,
        render: (_, supplier) => (
          <Space align="start" direction="vertical" size={3}>
            <strong>{supplier.fullName || "-"}</strong>
            <MetaBadge>
              <IconId size={14} stroke={1.75} />
              <span>DNI:</span>
              <strong>{supplier.document?.number || "-"}</strong>
            </MetaBadge>
          </Space>
        ),
      },
      {
        title: "Empresa",
        key: "empresa",
        dataIndex: ["company", "legalName"],
        width: 165,
        render: (_, supplier) => (
          <Space align="start" direction="vertical" size={3}>
            <strong>{supplier.company?.legalName || "-"}</strong>
            <MetaBadge>
              <IconBuilding size={14} stroke={1.75} />
              <span>RUC:</span>
              <strong>{supplier.company?.ruc || "-"}</strong>
            </MetaBadge>
          </Space>
        ),
      },
      {
        title: "Contacto",
        key: "contacto",
        width: 160,
        render: (_, supplier) => {
          const hasEmail = !isEmpty(supplier.email);
          const hasPhone = Boolean(supplier.phone?.number);
          const hasWhatsapp = Boolean(supplier.whatsapp?.number);

          if (!hasEmail && !hasPhone && !hasWhatsapp) return "-";

          return (
            <Space direction="vertical" size={4}>
              {hasEmail && (
                <a href={`mailto:${supplier.email}`}>{supplier.email}</a>
              )}

              {hasPhone && (
                <Space size={6}>
                  <IconAction
                    tooltipTitle={
                      supplier.phone!.type === "mobile"
                        ? "Llamar a celular"
                        : "Llamar a fijo"
                    }
                    icon={
                      supplier.phone!.type === "mobile" ? (
                        <IconDeviceMobile size={16} stroke={1.75} />
                      ) : (
                        <IconPhone size={16} stroke={1.75} />
                      )
                    }
                    iconStyles={{ color: () => theme.colors.info }}
                    onClick={() =>
                      window.open(
                        `tel:${supplier.phone!.prefix}${supplier.phone!.number}`,
                        "_self"
                      )
                    }
                  />
                  <span>
                    {supplier.phone!.prefix} {supplier.phone!.number}
                  </span>
                </Space>
              )}

              {hasWhatsapp && (
                <Space size={6}>
                  <IconAction
                    tooltipTitle="WhatsApp"
                    icon={<IconBrandWhatsapp size={17} stroke={1.75} />}
                    iconStyles={{ color: () => theme.colors.success }}
                    onClick={() =>
                      window.open(
                        `https://api.whatsapp.com/send?phone=${supplier.whatsapp!.prefix.replace(
                          "+",
                          ""
                        )}${supplier.whatsapp!.number}`,
                        "_blank",
                        "noopener,noreferrer"
                      )
                    }
                  />
                  <span>
                    {supplier.whatsapp!.prefix} {supplier.whatsapp!.number}
                  </span>
                </Space>
              )}
            </Space>
          );
        },
      },
      {
        title: "Dirección",
        key: "direccion",
        width: 185,
        render: (_, supplier) => {
          const address = supplier.company?.address;
          const district = supplier.company?.district;

          if (!address && !district) return "-";

          const searchQuery = encodeURIComponent(
            `${address || ""} ${district || ""}`.trim()
          );
          const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${searchQuery}`;

          return (
            <Space direction="vertical" size={5}>
              <AddressText>{address || "-"}</AddressText>
              {district && <DistrictText>{district}</DistrictText>}
              <MapButton
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Abrir ubicación en Google Maps"
              >
                <IconMapPin size={14} stroke={2} className="pin-icon" />
                <span>Cómo llegar</span>
                <IconExternalLink
                  size={12}
                  stroke={1.75}
                  className="ext-icon"
                />
              </MapButton>
            </Space>
          );
        },
      },
      {
        title: "Especialidades",
        key: "specialties",
        dataIndex: "specialties",
        width: 170,
        render: (_, supplier) => {
          const validSpecialties = (supplier.specialties || []).filter(Boolean);
          if (validSpecialties.length === 0) return "-";

          const labels = validSpecialties.map(
            (specialty) => specialtyMap.get(specialty) ?? specialty
          );

          return <SpecialtyText>{labels.join(", ")}</SpecialtyText>;
        },
      },
      {
        title: "Acciones",
        key: "actions",
        dataIndex: "actions",
        width: 90,
        align: "center",
        fixed: "right",
        render: (_, supplier) => (
          <Space size="small">
            <CanAccess permission="suppliers_edit">
              <IconAction
                tooltipTitle="Editar"
                icon={<IconEdit size={16} stroke={1.75} />}
                onClick={() => navigateTo(`/suppliers/${supplier.id}`)}
              />
            </CanAccess>
            <CanAccess permission="suppliers_delete">
              <IconAction
                tooltipTitle="Eliminar proveedor"
                icon={<IconTrash size={16} stroke={1.75} />}
                iconStyles={{ color: () => theme.colors.error }}
                onClick={() => onRemoveSupplier?.(supplier)}
              />
            </CanAccess>
          </Space>
        ),
      },
    ],
    [navigateTo, specialtyMap, onRemoveSupplier]
  );

  return (
    <Table
      rowKey="id"
      columns={columns}
      dataSource={sortedSuppliers}
      size="small"
      scroll={{ x: 1000 }}
      loading={suppliersLoading}
    />
  );
};

const MetaBadge = styled.span`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-size: 12px;
    color: ${theme.colors.fontSecondary};
    font-variant-numeric: tabular-nums;

    svg {
      color: ${theme.colors.fontTertiary};
      flex-shrink: 0;
    }

    strong {
      color: ${theme.colors.fontPrimary};
      font-weight: ${theme.font_weight.semibold};
    }
  `}
`;

const AddressText = styled.span`
  line-height: 1.35;
`;

const DistrictText = styled.span`
  ${({ theme }) => css`
    font-size: 12px;
    color: ${theme.colors.fontTertiary};
  `}
`;

const MapButton = styled.a`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    gap: 5px;
    width: fit-content;
    padding: 3px 9px;
    border-radius: ${theme.border_radius.sm};
    background: ${theme.colors.bgTertiary};
    border: 1px solid ${theme.colors.border};
    font-size: 12px;
    font-weight: ${theme.font_weight.medium};
    color: ${theme.colors.fontPrimary};
    text-decoration: none;
    transition:
      background ${theme.transitions.fast},
      border-color ${theme.transitions.fast},
      transform ${theme.transitions.fast};

    .pin-icon {
      color: ${theme.colors.error};
      flex-shrink: 0;
    }

    .ext-icon {
      color: ${theme.colors.fontTertiary};
      flex-shrink: 0;
      transition: transform ${theme.transitions.fast};
    }

    &:hover {
      background: ${theme.colors.bgHover};
      border-color: ${theme.colors.borderHover};
      color: ${theme.colors.fontPrimary};

      .ext-icon {
        color: ${theme.colors.fontPrimary};
        transform: translate(1px, -1px);
      }
    }
  `}
`;

const SpecialtyText = styled.span`
  ${({ theme }) => css`
    color: ${theme.colors.fontPrimary};
    font-size: ${theme.font_sizes.sm};
    line-height: 1.4;
  `}
`;
