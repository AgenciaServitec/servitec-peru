import React, { useEffect, useState } from "react";
import {
  IconBrandWhatsapp,
  IconCalendar,
  IconCheck,
  IconClockHour4,
  IconCopy,
  IconMail,
  IconPhone,
  IconSend,
  IconWorld,
} from "@tabler/icons-react";
import { Button } from "antd";
import dayjs from "dayjs";
import styled, { css, useTheme } from "styled-components";
import { Avatar, Drawer, Tabs, Typography } from "../../../components";
import { CATEGORY_LABELS } from "../../../data-list";
import { useDevice } from "../../../hooks";
import { useModal } from "../../../providers";
import { MessageReplyModal } from "./MessageReplyModal.tsx";

interface DrawerDetailsProps {
  selectedTicket: any;
  sites: any[];
  setOpen: (open: boolean) => void;
  open: boolean;
  onUpdateStatus: (
    ticketId: string,
    status: "pending" | "attended"
  ) => Promise<void>;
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

export const DrawerDetails: React.FC<DrawerDetailsProps> = ({
  selectedTicket,
  sites,
  setOpen,
  open,
  onUpdateStatus,
}) => {
  const theme = useTheme();
  const { onShowModal } = useModal();
  const { isTablet } = useDevice();

  const [localStatus, setLocalStatus] = useState<"pending" | "attended">(
    "pending"
  );
  const [isSaving, setIsSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<"email" | "wsp">("email");
  const [copiedField, setCopiedField] = useState<
    "email" | "phone" | "message" | null
  >(null);

  useEffect(() => {
    if (selectedTicket) {
      setLocalStatus(selectedTicket.status || "pending");
    }
  }, [selectedTicket, open]);

  const handleSaveClick = async () => {
    if (!selectedTicket) return;

    setIsSaving(true);
    await onUpdateStatus(selectedTicket.id, localStatus);
    setIsSaving(false);

    setOpen(false);
  };

  const handleCopy = async (
    value: string,
    field: "email" | "phone" | "message"
  ) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch (err) {
      console.error("Error al copiar:", err);
    }
  };

  const currentSite = sites?.find((site) => site.id === selectedTicket?.siteId);
  const siteLogo = currentSite?.branding?.logo?.url;
  const siteColor = currentSite?.branding?.primaryColor || "#2563EB";
  const categoryColor = getCategoryColor(selectedTicket?.category);

  const onShowSubmitMessageReplyModal = () => {
    onShowModal({
      title: "Responder por correo",
      width: `${isTablet ? "92%" : "52%"}`,
      onRenderBody: () => (
        <MessageReplyModal
          entry={selectedTicket}
          clientEmail={selectedTicket.client?.email}
          companyEmail={currentSite?.businessInfo?.email}
          originalSubject=""
          siteId={currentSite?.id}
        />
      ),
    });
  };

  const phonePrefix = selectedTicket?.client?.phone?.prefix || "+51";
  const phoneNumber = selectedTicket?.client?.phone?.number || "";
  const fullPhone = phoneNumber ? `${phonePrefix} ${phoneNumber}` : "";
  const whatsappUrl = phoneNumber
    ? `https://wa.me/${phonePrefix.replace("+", "")}${phoneNumber}`
    : "";

  const clientFullName =
    selectedTicket?.client?.fullName?.trim() ||
    [
      selectedTicket?.client?.firstName,
      selectedTicket?.client?.paternalSurname,
      selectedTicket?.client?.maternalSurname,
    ]
      .filter(Boolean)
      .join(" ") ||
    "Sin nombre";

  return (
    <Drawer
      title={<DrawerTitleText strong>Detalle de la entrada</DrawerTitleText>}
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
          padding: 0,
          display: "flex",
          flexDirection: "column",
        },
      }}
    >
      {selectedTicket && (
        <DrawerLayout>
          <ScrollableBody>
            {/* Cabecera del remitente */}
            <ProfileHeader>
              <Avatar
                size={56}
                src={`https://ui-avatars.com/api/?name=${encodeURIComponent(
                  clientFullName
                )}&background=random`}
              />
              <ProfileMeta>
                <ClientTitle level={4}>{clientFullName}</ClientTitle>
                <BadgesRow>
                  <SolidCategoryBadge $bg={categoryColor}>
                    {CATEGORY_LABELS[selectedTicket.category]?.label ||
                      "Contacto"}
                  </SolidCategoryBadge>

                  <SiteDomainBadge $color={siteColor}>
                    {siteLogo ? (
                      <img src={siteLogo} alt={currentSite?.name || "Sitio"} />
                    ) : (
                      <IconWorld size={13} stroke={2} />
                    )}
                    <span>
                      {selectedTicket.hostname || currentSite?.name || "-"}
                    </span>
                  </SiteDomainBadge>
                </BadgesRow>
              </ProfileMeta>
            </ProfileHeader>

            {/* Mensaje recibido */}
            <SectionBlock>
              <SectionHeaderRow>
                <SectionLabel>Mensaje recibido</SectionLabel>
                {selectedTicket.message && (
                  <CopyTextBtn
                    type="button"
                    onClick={() =>
                      handleCopy(selectedTicket.message, "message")
                    }
                  >
                    {copiedField === "message" ? (
                      <>
                        <IconCheck size={13} stroke={2} />
                        <span>Copiado</span>
                      </>
                    ) : (
                      <>
                        <IconCopy size={13} stroke={1.75} />
                        <span>Copiar mensaje</span>
                      </>
                    )}
                  </CopyTextBtn>
                )}
              </SectionHeaderRow>
              <MessageCard>
                {selectedTicket.message || "Sin mensaje registrado"}
              </MessageCard>
            </SectionBlock>

            {/* Información de contacto */}
            <SectionBlock>
              <SectionLabel>Información de contacto</SectionLabel>
              <InfoCard>
                {selectedTicket.client?.email && (
                  <InfoRow>
                    <InfoLeft>
                      <IconBadge>
                        <IconMail size={15} stroke={1.85} />
                      </IconBadge>
                      <InfoTextGroup>
                        <span className="meta-caption">Correo electrónico</span>
                        <a href={`mailto:${selectedTicket.client.email}`}>
                          {selectedTicket.client.email}
                        </a>
                      </InfoTextGroup>
                    </InfoLeft>
                    <CopyMiniBtn
                      type="button"
                      onClick={() =>
                        handleCopy(selectedTicket.client.email, "email")
                      }
                      title="Copiar correo"
                    >
                      {copiedField === "email" ? (
                        <IconCheck size={14} stroke={2} />
                      ) : (
                        <IconCopy size={14} stroke={1.75} />
                      )}
                    </CopyMiniBtn>
                  </InfoRow>
                )}

                {fullPhone && (
                  <InfoRow>
                    <InfoLeft>
                      <IconBadge>
                        <IconPhone size={15} stroke={1.85} />
                      </IconBadge>
                      <InfoTextGroup>
                        <span className="meta-caption">Celular / teléfono</span>
                        <a href={`tel:${phonePrefix}${phoneNumber}`}>
                          {fullPhone}
                        </a>
                      </InfoTextGroup>
                    </InfoLeft>
                    <CopyMiniBtn
                      type="button"
                      onClick={() => handleCopy(fullPhone, "phone")}
                      title="Copiar teléfono"
                    >
                      {copiedField === "phone" ? (
                        <IconCheck size={14} stroke={2} />
                      ) : (
                        <IconCopy size={14} stroke={1.75} />
                      )}
                    </CopyMiniBtn>
                  </InfoRow>
                )}

                <InfoRow>
                  <InfoLeft>
                    <IconBadge>
                      <IconCalendar size={15} stroke={1.85} />
                    </IconBadge>
                    <InfoTextGroup>
                      <span className="meta-caption">Fecha de recepción</span>
                      <span>
                        {selectedTicket.createAt?.toDate
                          ? dayjs(selectedTicket.createAt.toDate()).format(
                              "DD/MM/YYYY · HH:mm A"
                            )
                          : "-"}
                      </span>
                    </InfoTextGroup>
                  </InfoLeft>
                </InfoRow>

                <InfoRow>
                  <InfoLeft>
                    <IconBadge>
                      <IconWorld size={15} stroke={1.85} />
                    </IconBadge>
                    <InfoTextGroup>
                      <span className="meta-caption">Sitio de origen</span>
                      <span>{selectedTicket.hostname || "-"}</span>
                    </InfoTextGroup>
                  </InfoLeft>
                </InfoRow>
              </InfoCard>
            </SectionBlock>

            {/* Canales de respuesta */}
            <SectionBlock>
              <SectionLabel>Responder al contacto</SectionLabel>
              <Tabs
                activeKey={activeTab}
                onChange={(key) => setActiveTab(key as "email" | "wsp")}
                type="card"
                items={[
                  {
                    key: "email",
                    label: (
                      <TabTitle>
                        <IconMail size={15} stroke={1.85} />
                        <span>Email</span>
                      </TabTitle>
                    ),
                    children: (
                      <ChannelPanel>
                        <Button
                          type="primary"
                          size="large"
                          block
                          disabled={!selectedTicket.client?.email}
                          onClick={onShowSubmitMessageReplyModal}
                          icon={<IconSend size={17} stroke={1.85} />}
                        >
                          Redactar respuesta por correo
                        </Button>
                      </ChannelPanel>
                    ),
                  },
                  {
                    key: "wsp",
                    label: (
                      <TabTitle>
                        <IconBrandWhatsapp size={16} stroke={1.85} />
                        <span>WhatsApp</span>
                      </TabTitle>
                    ),
                    children: (
                      <ChannelPanel>
                        {whatsappUrl ? (
                          <WhatsAppActionButton
                            type="button"
                            onClick={() =>
                              window.open(
                                whatsappUrl,
                                "_blank",
                                "noopener,noreferrer"
                              )
                            }
                          >
                            <IconBrandWhatsapp size={18} stroke={2} />
                            <span>Abrir chat en WhatsApp ({fullPhone})</span>
                          </WhatsAppActionButton>
                        ) : (
                          <EmptyChannelText>
                            El contacto no registró un número de teléfono.
                          </EmptyChannelText>
                        )}
                      </ChannelPanel>
                    ),
                  },
                ]}
              />
            </SectionBlock>
          </ScrollableBody>

          {/* Pie fijo con estado y botón guardar */}
          <StickyFooter>
            <StatusControlRow>
              <span className="status-label">Estado de atención:</span>
              <StatusSwitchGroup>
                <StatusOptionBtn
                  type="button"
                  $active={localStatus === "pending"}
                  $solidBg="#F59E0B"
                  $solidFg="#000000"
                  onClick={() => setLocalStatus("pending")}
                >
                  <IconClockHour4 size={15} stroke={2.1} />
                  <span>Pendiente</span>
                </StatusOptionBtn>

                <StatusOptionBtn
                  type="button"
                  $active={localStatus === "attended"}
                  $solidBg="#10B981"
                  $solidFg="#FFFFFF"
                  onClick={() => setLocalStatus("attended")}
                >
                  <IconCheck size={15} stroke={2.2} />
                  <span>Atendido</span>
                </StatusOptionBtn>
              </StatusSwitchGroup>
            </StatusControlRow>

            <Button
              type="primary"
              block
              size="large"
              loading={isSaving}
              onClick={handleSaveClick}
            >
              Guardar cambios
            </Button>
          </StickyFooter>
        </DrawerLayout>
      )}
    </Drawer>
  );
};

const DrawerLayout = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  letter-spacing: normal;
`;

const ScrollableBody = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 20px;
  letter-spacing: normal;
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
  gap: 7px;
  min-width: 0;
  flex: 1;
`;

const DrawerTitleText = styled(Typography.Text)`
  && {
    color: ${({ theme }) => theme.colors.fontPrimary};
    font-size: 16px;
    letter-spacing: normal;
  }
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

const BadgesRow = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
`;

const SolidCategoryBadge = styled.span<{ $bg: string }>`
  ${({ theme, $bg }) => css`
    display: inline-flex;
    align-items: center;
    padding: 2px 10px;
    border-radius: ${theme.border_radius.full};
    background: ${$bg};
    color: #ffffff;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: normal;
    line-height: 1.4;
  `}
`;

const SiteDomainBadge = styled.span<{ $color: string }>`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 2px 10px;
    border-radius: ${theme.border_radius.full};
    background: ${theme.colors.bgTertiary};
    border: 1px solid ${theme.colors.border};
    color: ${theme.colors.fontPrimary};
    font-size: 11.5px;
    font-weight: ${theme.font_weight.medium};
    letter-spacing: normal;
    max-width: 100%;

    img {
      height: 14px;
      width: auto;
      max-width: 56px;
      object-fit: contain;
      background: #ffffff;
      padding: 1px 4px;
      border-radius: 3px;
    }

    span {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  `}
`;

const SectionBlock = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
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

const CopyTextBtn = styled.button`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 3px 8px;
    border-radius: ${theme.border_radius.xs};
    border: 1px solid ${theme.colors.border};
    background: ${theme.colors.bgTertiary};
    color: ${theme.colors.fontSecondary};
    font-size: 12px;
    font-weight: ${theme.font_weight.medium};
    letter-spacing: normal;
    cursor: pointer;
    transition: all ${theme.transitions.fast};

    &:hover {
      color: ${theme.colors.primary};
      border-color: ${theme.colors.primary};
    }
  `}
`;

const MessageCard = styled.div`
  ${({ theme }) => css`
    background: ${theme.colors.bgTertiary};
    padding: 14px 16px;
    border-radius: ${theme.border_radius.md};
    border: 1px solid ${theme.colors.border};
    color: ${theme.colors.fontPrimary};
    font-size: 13.5px;
    line-height: 1.6;
    letter-spacing: normal;
    white-space: pre-wrap;
    word-break: break-word;
  `}
`;

const InfoCard = styled.div`
  ${({ theme }) => css`
    background: ${theme.colors.bgTertiary};
    border: 1px solid ${theme.colors.border};
    border-radius: ${theme.border_radius.md};
    padding: 12px 14px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  `}
`;

const InfoRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
`;

const InfoLeft = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  flex: 1;
`;

const IconBadge = styled.span`
  ${({ theme }) => css`
    width: 30px;
    height: 30px;
    border-radius: ${theme.border_radius.sm};
    background: ${theme.colors.bgSecondary};
    border: 1px solid ${theme.colors.border};
    color: ${theme.colors.fontSecondary};
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  `}
`;

const InfoTextGroup = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    min-width: 0;
    letter-spacing: normal;
    font-variant-numeric: tabular-nums;

    .meta-caption {
      font-size: 11px;
      color: ${theme.colors.fontTertiary};
      line-height: 1.2;
    }

    a,
    span:not(.meta-caption) {
      font-size: 13px;
      font-weight: ${theme.font_weight.medium};
      color: ${theme.colors.fontPrimary};
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    a:hover {
      color: ${theme.colors.primary};
    }
  `}
`;

const CopyMiniBtn = styled.button`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    border-radius: ${theme.border_radius.xs};
    border: 1px solid ${theme.colors.border};
    background: ${theme.colors.bgSecondary};
    color: ${theme.colors.fontSecondary};
    cursor: pointer;
    flex-shrink: 0;
    transition: all ${theme.transitions.fast};

    &:hover {
      color: ${theme.colors.primary};
      border-color: ${theme.colors.primary};
    }
  `}
`;

const TabTitle = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  letter-spacing: normal;
`;

const ChannelPanel = styled.div`
  ${({ theme }) => css`
    background: ${theme.colors.bgTertiary};
    padding: 16px;
    border-radius: ${theme.border_radius.md};
    border: 1px solid ${theme.colors.border};
  `}
`;

const WhatsAppActionButton = styled.button`
  ${({ theme }) => css`
    width: 100%;
    height: 40px;
    padding: 0 16px;
    border-radius: ${theme.border_radius.sm};
    border: none;
    background: #10b981;
    color: #ffffff;
    font-size: 14px;
    font-weight: ${theme.font_weight.semibold};
    letter-spacing: normal;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    cursor: pointer;
    transition: opacity ${theme.transitions.fast};

    &:hover {
      opacity: 0.92;
    }
  `}
`;

const EmptyChannelText = styled.p`
  ${({ theme }) => css`
    margin: 0;
    text-align: center;
    font-size: 13px;
    letter-spacing: normal;
    color: ${theme.colors.fontTertiary};
  `}
`;

const StickyFooter = styled.div`
  ${({ theme }) => css`
    padding: 14px 20px;
    background: ${theme.colors.bgTertiary};
    border-top: 1px solid ${theme.colors.border};
    display: flex;
    flex-direction: column;
    gap: 12px;
    letter-spacing: normal;
  `}
`;

const StatusControlRow = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 10px;

    .status-label {
      font-size: 13px;
      font-weight: ${theme.font_weight.medium};
      letter-spacing: normal;
      color: ${theme.colors.fontPrimary};
    }
  `}
`;

const StatusSwitchGroup = styled.div`
  ${({ theme }) => css`
    display: inline-grid;
    grid-template-columns: 1fr 1fr;
    gap: 4px;
    padding: 3px;
    background: ${theme.colors.bgSecondary};
    border: 1px solid ${theme.colors.border};
    border-radius: ${theme.border_radius.sm};
  `}
`;

const StatusOptionBtn = styled.button<{
  $active: boolean;
  $solidBg: string;
  $solidFg: string;
}>`
  ${({ theme, $active, $solidBg, $solidFg }) => css`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    height: 30px;
    padding: 0 12px;
    border-radius: ${theme.border_radius.xs};
    border: none;
    background: ${$active ? $solidBg : "transparent"};
    color: ${$active ? $solidFg : theme.colors.fontSecondary};
    font-size: 12.5px;
    font-weight: ${theme.font_weight.semibold};
    letter-spacing: normal;
    cursor: pointer;
    transition: all ${theme.transitions.fast};

    &:hover {
      color: ${$active ? $solidFg : theme.colors.fontPrimary};
    }
  `}
`;
