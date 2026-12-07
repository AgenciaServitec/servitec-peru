import React, { useMemo } from "react";
import {
  IconBrandWhatsapp,
  IconClock,
  IconEye,
  IconInboxOff,
  IconMail,
  IconPhone,
  IconTrash,
  IconUser,
  IconWorld,
} from "@tabler/icons-react";
import dayjs from "dayjs";
import { motion } from "framer-motion";
import styled, { css, useTheme } from "styled-components";
import {
  Button,
  CanAccess,
  Checkbox,
  IconAction,
  Space,
} from "../../../components";
import { CATEGORY_LABELS } from "../../../data-list";

interface RenderListProps {
  entries: any[];
  sites: any[];
  selectedIds: string[];
  onSelectAll: (checked: boolean) => void;
  onSelectItem: (id: string) => void;
  onDeleteBulk: () => void;
  onConfirmRemoveEntry: (entry: any) => void;
  handleOpenDrawer: (ticket: any) => void;
}

const getCategoryColor = (category?: string): string => {
  switch (category?.toLowerCase()) {
    case "claim":
      return "#E11D48";
    case "complaints_book":
      return "#7C3AED";
    case "suggestion":
      return "#059669";
    case "contact":
    default:
      return "#2563EB";
  }
};

export const RenderList: React.FC<RenderListProps> = ({
  entries,
  sites,
  selectedIds,
  onSelectAll,
  onSelectItem,
  onDeleteBulk,
  onConfirmRemoveEntry,
  handleOpenDrawer,
}) => {
  const theme = useTheme();

  const sitesMap = useMemo(() => {
    const map = new Map<string, any>();
    for (const s of sites || []) {
      map.set(s.id, s);
    }
    return map;
  }, [sites]);

  const isAllSelected =
    entries.length > 0 && selectedIds.length === entries.length;
  const isIndeterminate =
    selectedIds.length > 0 && selectedIds.length < entries.length;

  if (!entries || entries.length === 0) {
    return (
      <EmptyContainer>
        <IconInboxOff size={36} stroke={1.5} />
        <p className="title">No hay registros disponibles</p>
        <span className="subtitle">
          Ajusta los filtros superiores para visualizar otras entradas.
        </span>
      </EmptyContainer>
    );
  }

  return (
    <motion.div
      key="list"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      <BulkActionBar>
        <SelectAllBox>
          <Checkbox
            indeterminate={isIndeterminate}
            onChange={(e) => onSelectAll(e.target.checked)}
            checked={isAllSelected}
          />
          <span>
            {isAllSelected
              ? "Desmarcar todos"
              : `Seleccionar todos (${entries.length})`}
          </span>
        </SelectAllBox>

        <CanAccess permission="entry_delete">
          <Button
            danger
            type="primary"
            icon={<IconTrash size={16} stroke={1.85} />}
            disabled={selectedIds.length === 0}
            onClick={onDeleteBulk}
          >
            Eliminar seleccionados ({selectedIds.length})
          </Button>
        </CanAccess>
      </BulkActionBar>

      <CardsStack>
        {entries.map((ticket) => {
          const site = sitesMap.get(ticket.siteId);
          const siteLogo = site?.branding?.logo?.url;
          const siteColor = site?.branding?.primaryColor || "#2563EB";
          const categoryColor = getCategoryColor(ticket.category);

          const clientFullName =
            ticket.client?.fullName?.trim() ||
            [
              ticket.client?.firstName,
              ticket.client?.paternalSurname,
              ticket.client?.maternalSurname,
            ]
              .filter(Boolean)
              .join(" ") ||
            "Sin nombre";

          const phonePrefix = ticket.client?.phone?.prefix || "+51";
          const phoneNumber = ticket.client?.phone?.number || "";

          return (
            <TicketRowCard
              key={ticket.id}
              $selected={selectedIds.includes(ticket.id)}
            >
              <LeftCluster>
                <Checkbox
                  checked={selectedIds.includes(ticket.id)}
                  onChange={() => onSelectItem(ticket.id)}
                />

                {siteLogo ? (
                  <SiteLogoButton
                    type="button"
                    onClick={() => handleOpenDrawer(ticket)}
                    title="Ver detalle"
                  >
                    <img src={siteLogo} alt={site?.name || "Sitio"} />
                  </SiteLogoButton>
                ) : (
                  <SiteFallbackBox
                    $color={siteColor}
                    onClick={() => handleOpenDrawer(ticket)}
                  >
                    <IconWorld size={19} stroke={2} />
                  </SiteFallbackBox>
                )}
              </LeftCluster>

              <MainContent onClick={() => handleOpenDrawer(ticket)}>
                <TopMetaRow>
                  <ClientHeadline>
                    <ClientField>
                      <IconUser size={15} stroke={1.85} />
                      <span className="field-label">Nombres y apellidos:</span>
                      <strong>{clientFullName}</strong>
                    </ClientField>

                    <BadgesGroup>
                      <SolidBadge $bg={categoryColor} $fg="#FFFFFF">
                        {CATEGORY_LABELS[ticket.category]?.label || "Contacto"}
                      </SolidBadge>
                    </BadgesGroup>
                  </ClientHeadline>

                  <ContactLinks onClick={(e) => e.stopPropagation()}>
                    <ContactField>
                      <IconPhone size={15} stroke={1.85} />
                      <span className="field-label">Celular:</span>
                      {phoneNumber ? (
                        <a href={`tel:${phonePrefix}${phoneNumber}`}>
                          {phonePrefix} {phoneNumber}
                        </a>
                      ) : (
                        <span className="empty-val">-</span>
                      )}
                    </ContactField>

                    {ticket.client?.email && (
                      <ContactField>
                        <IconMail size={15} stroke={1.85} />
                        <a href={`mailto:${ticket.client.email}`}>
                          {ticket.client.email}
                        </a>
                      </ContactField>
                    )}
                  </ContactLinks>
                </TopMetaRow>

                <MessageBox>
                  {ticket.message || "Sin contenido de mensaje"}
                </MessageBox>

                <BottomMetaRow>
                  <MetaItems>
                    <DomainBadge>
                      <IconWorld size={13} stroke={1.85} />
                      <span>{ticket.hostname || "-"}</span>
                    </DomainBadge>

                    <DateText>
                      <IconClock size={13} stroke={1.85} />
                      <span>
                        {ticket.createAt?.toDate
                          ? dayjs(ticket.createAt.toDate()).format(
                              "DD/MM/YYYY · HH:mm"
                            )
                          : "-"}
                      </span>
                    </DateText>
                  </MetaItems>

                  <ActionsCluster onClick={(e) => e.stopPropagation()}>
                    <Space size={4}>
                      <IconAction
                        tooltipTitle="Ver detalle"
                        icon={<IconEye size={17} stroke={1.85} />}
                        iconStyles={{ color: () => theme.colors.primary }}
                        onClick={() => handleOpenDrawer(ticket)}
                      />

                      {phoneNumber && (
                        <IconAction
                          tooltipTitle="WhatsApp"
                          icon={<IconBrandWhatsapp size={18} stroke={1.85} />}
                          iconStyles={{ color: () => theme.colors.success }}
                          onClick={() =>
                            window.open(
                              `https://wa.me/${phonePrefix.replace(
                                "+",
                                ""
                              )}${phoneNumber}`,
                              "_blank",
                              "noopener,noreferrer"
                            )
                          }
                        />
                      )}

                      {ticket.client?.email && (
                        <IconAction
                          tooltipTitle="Enviar correo"
                          icon={<IconMail size={17} stroke={1.85} />}
                          iconStyles={{ color: () => theme.colors.warning }}
                          onClick={() =>
                            window.open(
                              `mailto:${ticket.client.email}`,
                              "_self"
                            )
                          }
                        />
                      )}

                      {phoneNumber && (
                        <IconAction
                          tooltipTitle="Llamar"
                          icon={<IconPhone size={17} stroke={1.85} />}
                          iconStyles={{ color: () => theme.colors.info }}
                          onClick={() =>
                            window.open(
                              `tel:${phonePrefix}${phoneNumber}`,
                              "_self"
                            )
                          }
                        />
                      )}

                      <CanAccess permission="entry_delete">
                        <IconAction
                          tooltipTitle="Eliminar"
                          icon={<IconTrash size={17} stroke={1.85} />}
                          iconStyles={{ color: () => theme.colors.error }}
                          onClick={() => onConfirmRemoveEntry(ticket)}
                        />
                      </CanAccess>
                    </Space>
                  </ActionsCluster>
                </BottomMetaRow>
              </MainContent>
            </TicketRowCard>
          );
        })}
      </CardsStack>
    </motion.div>
  );
};

const EmptyContainer = styled.div`
  ${({ theme }) => css`
    border: 1px dashed ${theme.colors.border};
    border-radius: ${theme.border_radius.lg};
    background: ${theme.colors.bgSecondary};
    padding: 56px 20px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    gap: 8px;
    letter-spacing: normal;
    color: ${theme.colors.fontTertiary};

    .title {
      margin: 4px 0 0;
      font-size: ${theme.font_sizes.md};
      font-weight: ${theme.font_weight.semibold};
      color: ${theme.colors.fontPrimary};
    }

    .subtitle {
      font-size: ${theme.font_sizes.sm};
      color: ${theme.colors.fontSecondary};
    }
  `}
`;

const BulkActionBar = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 14px;
`;

const SelectAllBox = styled.label`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    gap: 8px;
    height: 36px;
    padding: 0 14px;
    border-radius: ${theme.border_radius.sm};
    background: ${theme.colors.bgSecondary};
    border: 1px solid ${theme.colors.border};
    font-size: 13px;
    font-weight: ${theme.font_weight.medium};
    letter-spacing: normal;
    color: ${theme.colors.fontPrimary};
    cursor: pointer;
    user-select: none;
    transition: border-color ${theme.transitions.fast};

    &:hover {
      border-color: ${theme.colors.borderHover};
    }
  `}
`;

const CardsStack = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const TicketRowCard = styled.div<{ $selected: boolean }>`
  ${({ theme, $selected }) => css`
    display: flex;
    align-items: flex-start;
    gap: 14px;
    padding: 16px 18px;
    border-radius: ${theme.border_radius.lg};
    background: ${theme.colors.bgSecondary};
    border: 1px solid ${$selected ? theme.colors.primary : theme.colors.border};
    box-shadow: ${theme.shadows.sm};
    letter-spacing: normal;
    transition:
      border-color ${theme.transitions.fast},
      box-shadow ${theme.transitions.fast};

    &:hover {
      border-color: ${$selected
        ? theme.colors.primary
        : theme.colors.borderHover};
      box-shadow: ${theme.shadows.md};
    }

    @media (max-width: 768px) {
      flex-direction: column;
      padding: 14px;
      gap: 10px;
    }
  `}
`;

const LeftCluster = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
  padding-top: 2px;
`;

const SiteLogoButton = styled.button`
  ${({ theme }) => css`
    width: 118px;
    height: 46px;
    padding: 5px 8px;
    border-radius: ${theme.border_radius.sm};
    background: #ffffff;
    border: 1px solid ${theme.colors.border};
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;

    img {
      max-width: 100%;
      max-height: 100%;
      object-fit: contain;
    }
  `}
`;

const SiteFallbackBox = styled.div<{ $color: string }>`
  ${({ theme, $color }) => css`
    width: 46px;
    height: 46px;
    border-radius: ${theme.border_radius.sm};
    background: ${$color};
    color: #ffffff;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
  `}
`;

const MainContent = styled.div`
  flex: 1;
  min-width: 0;
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 10px;
  cursor: pointer;
`;

const TopMetaRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 16px;
`;

const ClientHeadline = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
`;

const ClientField = styled.span`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 5px;
    font-size: 13.5px;
    letter-spacing: normal;

    svg {
      color: ${theme.colors.fontTertiary};
      flex-shrink: 0;
    }

    .field-label {
      color: ${theme.colors.fontSecondary};
    }

    strong {
      font-size: 14.5px;
      font-weight: ${theme.font_weight.semibold};
      color: ${theme.colors.fontPrimary};
    }
  `}
`;

const BadgesGroup = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 6px;
`;

const SolidBadge = styled.span<{ $bg: string; $fg: string }>`
  ${({ theme, $bg, $fg }) => css`
    display: inline-flex;
    align-items: center;
    padding: 2px 10px;
    border-radius: ${theme.border_radius.full};
    background: ${$bg};
    color: ${$fg};
    font-size: 11px;
    font-weight: 700;
    letter-spacing: normal;
    line-height: 1.4;
    white-space: nowrap;
  `}
`;

const ContactLinks = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 16px;
  font-size: 13px;
  letter-spacing: normal;
`;

const ContactField = styled.span`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-variant-numeric: tabular-nums;

    svg {
      color: ${theme.colors.fontTertiary};
      flex-shrink: 0;
    }

    .field-label {
      color: ${theme.colors.fontSecondary};
    }

    .empty-val {
      color: ${theme.colors.fontTertiary};
    }

    a {
      color: ${theme.colors.fontPrimary};
      font-weight: ${theme.font_weight.medium};
      transition: color ${theme.transitions.fast};

      &:hover {
        color: ${theme.colors.primary};
      }
    }
  `}
`;

const MessageBox = styled.p`
  ${({ theme }) => css`
    margin: 0;
    padding: 10px 14px;
    border-radius: ${theme.border_radius.sm};
    background: ${theme.colors.bgTertiary};
    border: 1px solid ${theme.colors.border};
    font-size: 13.5px;
    line-height: 1.5;
    letter-spacing: normal;
    color: ${theme.colors.fontPrimary};
    word-break: break-word;
  `}
`;

const BottomMetaRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
`;

const MetaItems = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
`;

const DomainBadge = styled.span`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 2px 9px;
    border-radius: ${theme.border_radius.xs};
    background: ${theme.colors.bgTertiary};
    border: 1px solid ${theme.colors.border};
    font-size: 12px;
    font-weight: ${theme.font_weight.medium};
    letter-spacing: normal;
    color: ${theme.colors.fontSecondary};
  `}
`;

const DateText = styled.span`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-size: 12px;
    letter-spacing: normal;
    color: ${theme.colors.fontTertiary};
    font-variant-numeric: tabular-nums;
  `}
`;

const ActionsCluster = styled.div`
  margin-left: auto;
`;
