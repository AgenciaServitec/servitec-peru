import React, { useMemo } from "react";
import {
  IconAlertCircle,
  IconBook,
  IconBrandWhatsapp,
  IconBulb,
  IconHistoryOff,
  IconMail,
  IconMessageCircle,
  IconWorld,
} from "@tabler/icons-react";
import { Spin, Timeline } from "antd";
import dayjs from "dayjs";
import { orderBy } from "lodash";
import styled, { css, useTheme } from "styled-components";
import { Avatar, Drawer, Typography } from "../../../components";
import { CATEGORY_LABELS } from "../../../data-list";

interface ContactHistoryDrawerProps {
  selectedContact: any;
  setOpen: (open: boolean) => void;
  open: boolean;
  entries: any[];
  loading?: boolean;
}

const getCategoryMeta = (category?: string) => {
  switch (category?.toLowerCase()) {
    case "claim":
      return {
        label: CATEGORY_LABELS.claim?.label || "Reclamo",
        color: "#E11D48",
        icon: IconAlertCircle,
      };
    case "complaints_book":
      return {
        label:
          CATEGORY_LABELS.complaints_book?.label || "Libro de Reclamaciones",
        color: "#7C3AED",
        icon: IconBook,
      };
    case "suggestion":
      return {
        label: CATEGORY_LABELS.suggestion?.label || "Sugerencia",
        color: "#059669",
        icon: IconBulb,
      };
    case "contact":
    default:
      return {
        label: CATEGORY_LABELS.contact?.label || "Contacto",
        color: "#2563EB",
        icon: IconMessageCircle,
      };
  }
};

export const DrawerDetails: React.FC<ContactHistoryDrawerProps> = ({
  selectedContact,
  setOpen,
  open,
  entries,
  loading = false,
}) => {
  const theme = useTheme();

  const sortedEntries = useMemo(
    () => orderBy(entries || [], ["createAt"], ["desc"]),
    [entries]
  );

  const displayName =
    selectedContact?.fullName?.trim() ||
    [
      selectedContact?.firstName,
      selectedContact?.paternalSurname,
      selectedContact?.maternalSurname,
    ]
      .filter(Boolean)
      .join(" ") ||
    "Cliente";

  const phoneNumber =
    typeof selectedContact?.phone === "object"
      ? selectedContact.phone?.number || ""
      : selectedContact?.phone || "";
  const rawPrefix =
    typeof selectedContact?.phone === "object"
      ? selectedContact.phone?.prefix || "+51"
      : "+51";
  const cleanPrefix = rawPrefix.replace("+", "");
  const hasPhone = Boolean(String(phoneNumber).trim());

  return (
    <Drawer
      title={<DrawerTitleText strong>Historial de actividad</DrawerTitleText>}
      placement="right"
      onClose={() => setOpen(false)}
      open={open}
      width={500}
      destroyOnClose={false}
      styles={{
        header: {
          background: theme.colors.bgTertiary,
          borderBottom: `1px solid ${theme.colors.border}`,
        },
        body: {
          background: theme.colors.bgSecondary,
          padding: "20px",
        },
      }}
    >
      {selectedContact && (
        <DrawerBodyStack>
          <ProfileHeader>
            <Avatar
              size={56}
              src={`https://ui-avatars.com/api/?name=${encodeURIComponent(
                displayName
              )}&background=random`}
            />
            <ProfileMeta>
              <NameRow>
                <ClientTitle level={4}>{displayName}</ClientTitle>
                <SolidBadge $bg="#2563EB" $fg="#FFFFFF">
                  Cliente
                </SolidBadge>
              </NameRow>

              <ContactSubMeta>
                {hasPhone && (
                  <a
                    href={`https://wa.me/${cleanPrefix}${phoneNumber}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <IconBrandWhatsapp
                      size={15}
                      stroke={1.85}
                      color="#10B981"
                    />
                    <span>
                      +{cleanPrefix} {phoneNumber}
                    </span>
                  </a>
                )}

                {selectedContact.email && (
                  <a href={`mailto:${selectedContact.email}`}>
                    <IconMail size={15} stroke={1.85} />
                    <span>{selectedContact.email}</span>
                  </a>
                )}
              </ContactSubMeta>
            </ProfileMeta>
          </ProfileHeader>

          <TimelineSection>
            <SectionHeaderRow>
              <SectionLabel>Línea de tiempo de interacciones</SectionLabel>
              <CountPill>{sortedEntries.length}</CountPill>
            </SectionHeaderRow>

            {loading ? (
              <LoadingBox>
                <Spin />
              </LoadingBox>
            ) : sortedEntries.length > 0 ? (
              <TimelineContainer>
                <Timeline
                  mode="left"
                  items={sortedEntries.map((entry: any) => {
                    const catMeta = getCategoryMeta(entry.category);
                    const IconComp = catMeta.icon;
                    const isAttended = entry.status === "attended";

                    return {
                      dot: (
                        <TimelineDotBadge $bg={catMeta.color}>
                          <IconComp size={13} stroke={2} />
                        </TimelineDotBadge>
                      ),
                      children: (
                        <TimelineCard>
                          <CardTopRow>
                            <span className="card-title">
                              Consulta enviada desde web
                            </span>
                            <span className="card-date">
                              {entry.createAt?.toDate
                                ? dayjs(entry.createAt.toDate()).format(
                                    "DD/MM/YYYY · HH:mm"
                                  )
                                : "Fecha desconocida"}
                            </span>
                          </CardTopRow>

                          <MessageText>
                            {entry.message || "Sin contenido de mensaje"}
                          </MessageText>

                          <CardFooterRow>
                            <DomainChip>
                              <IconWorld size={12} stroke={1.85} />
                              <span>{entry.hostname || "-"}</span>
                            </DomainChip>

                            <BadgesGroup>
                              <SolidBadge $bg={catMeta.color} $fg="#FFFFFF">
                                {catMeta.label}
                              </SolidBadge>
                              <SolidBadge
                                $bg={isAttended ? "#10B981" : "#F59E0B"}
                                $fg={isAttended ? "#FFFFFF" : "#000000"}
                              >
                                {isAttended ? "Atendido" : "Pendiente"}
                              </SolidBadge>
                            </BadgesGroup>
                          </CardFooterRow>
                        </TimelineCard>
                      ),
                    };
                  })}
                />
              </TimelineContainer>
            ) : (
              <EmptyHistoryBox>
                <IconHistoryOff size={28} stroke={1.5} />
                <span>
                  No hay interacciones previas registradas para este contacto.
                </span>
              </EmptyHistoryBox>
            )}
          </TimelineSection>
        </DrawerBodyStack>
      )}
    </Drawer>
  );
};

const DrawerBodyStack = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
  letter-spacing: normal;
`;

const DrawerTitleText = styled(Typography.Text)`
  && {
    color: ${({ theme }) => theme.colors.fontPrimary};
    font-size: 16px;
    letter-spacing: normal;
  }
`;

const ProfileHeader = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    gap: 14px;
    padding-bottom: 16px;
    border-bottom: 1px solid ${theme.colors.divider};

    .ant-avatar {
      flex-shrink: 0;
    }
  `}
`;

const ProfileMeta = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  flex: 1;
`;

const NameRow = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
`;

const ClientTitle = styled(Typography.Title)`
  && {
    margin: 0 !important;
    font-size: 18px !important;
    line-height: 1.25 !important;
    letter-spacing: normal !important;
    color: ${({ theme }) => theme.colors.fontPrimary} !important;
    word-break: break-word;
  }
`;

const ContactSubMeta = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px 14px;
    font-size: 12.5px;
    letter-spacing: normal;
    font-variant-numeric: tabular-nums;

    a {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      color: ${theme.colors.fontSecondary};
      transition: color ${theme.transitions.fast};

      &:hover {
        color: ${theme.colors.primary};
      }
    }
  `}
`;

const TimelineSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

const SectionHeaderRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
`;

const SectionLabel = styled.span`
  ${({ theme }) => css`
    font-size: 13px;
    font-weight: ${theme.font_weight.semibold};
    letter-spacing: normal;
    text-transform: none;
    color: ${theme.colors.fontPrimary};
  `}
`;

const CountPill = styled.span`
  ${({ theme }) => css`
    padding: 1px 8px;
    border-radius: ${theme.border_radius.full};
    background: ${theme.colors.bgTertiary};
    border: 1px solid ${theme.colors.border};
    font-size: 11.5px;
    font-weight: ${theme.font_weight.semibold};
    color: ${theme.colors.fontSecondary};
    font-variant-numeric: tabular-nums;
  `}
`;

const LoadingBox = styled.div`
  padding: 36px 0;
  display: flex;
  justify-content: center;
`;

const TimelineContainer = styled.div`
  ${({ theme }) => css`
    padding-top: 4px;

    .ant-timeline-item-tail {
      border-inline-start: 2px solid ${theme.colors.border};
    }

    .ant-timeline-item-head-custom {
      background: transparent;
      padding: 0;
    }

    .ant-timeline-item-content {
      margin-inline-start: 24px;
      padding-bottom: 18px;
    }
  `}
`;

const TimelineDotBadge = styled.span<{ $bg: string }>`
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: ${({ $bg }) => $bg};
  color: #ffffff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.25);
`;

const TimelineCard = styled.div`
  ${({ theme }) => css`
    background: ${theme.colors.bgTertiary};
    border: 1px solid ${theme.colors.border};
    border-radius: ${theme.border_radius.md};
    padding: 12px 14px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    letter-spacing: normal;
    transition: border-color ${theme.transitions.fast};

    &:hover {
      border-color: ${theme.colors.borderHover};
    }
  `}
`;

const CardTopRow = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 6px;

    .card-title {
      font-size: 13px;
      font-weight: ${theme.font_weight.semibold};
      color: ${theme.colors.fontPrimary};
    }

    .card-date {
      font-size: 11.5px;
      color: ${theme.colors.fontTertiary};
      font-variant-numeric: tabular-nums;
    }
  `}
`;

const MessageText = styled.p`
  ${({ theme }) => css`
    margin: 0;
    font-size: 13px;
    line-height: 1.5;
    color: ${theme.colors.fontSecondary};
    word-break: break-word;
  `}
`;

const CardFooterRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 2px;
`;

const DomainChip = styled.span`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 2px 8px;
    border-radius: ${theme.border_radius.xs};
    background: ${theme.colors.bgSecondary};
    border: 1px solid ${theme.colors.border};
    font-size: 11.5px;
    color: ${theme.colors.fontSecondary};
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
    padding: 2px 9px;
    border-radius: ${theme.border_radius.full};
    background: ${$bg};
    color: ${$fg};
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: normal;
    line-height: 1.4;
    white-space: nowrap;
  `}
`;

const EmptyHistoryBox = styled.div`
  ${({ theme }) => css`
    padding: 36px 16px;
    border-radius: ${theme.border_radius.md};
    border: 1px dashed ${theme.colors.border};
    background: ${theme.colors.bgTertiary};
    color: ${theme.colors.fontTertiary};
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 8px;
    font-size: 13px;
    letter-spacing: normal;
  `}
`;
