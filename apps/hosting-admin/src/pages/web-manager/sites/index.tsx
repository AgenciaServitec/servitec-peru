import React, { useCallback, useMemo, useState } from "react";
import {
  IconCalendar,
  IconEdit,
  IconExternalLink,
  IconMail,
  IconPhone,
  IconPlus,
  IconSearch,
  IconServer,
  IconTrash,
  IconWorld,
  IconWorldOff,
  IconX,
} from "@tabler/icons-react";
import { Input } from "antd";
import dayjs from "dayjs";
import { motion } from "framer-motion";
import { orderBy } from "lodash";
import { useCollectionData } from "react-firebase-hooks/firestore";
import { useNavigate } from "react-router-dom";
import styled, { css, useTheme } from "styled-components";
import {
  Alert,
  Avatar,
  Button,
  CanAccess,
  Col,
  IconAction,
  Row,
  Space,
  Spin,
  Typography,
  useModalConfirm,
  useNotification,
} from "../../../components";
import { deleteSite, sitesRef } from "../../../firebase/collections";
import { useDefaultFirestoreProps } from "../../../hooks";

const { Title } = Typography;

export const SitesIntegration = () => {
  const navigate = useNavigate();
  const { assignDeleteProps } = useDefaultFirestoreProps();
  const { notification } = useNotification();
  const { modalConfirm } = useModalConfirm();

  const [searchQuery, setSearchQuery] = useState("");

  const activeSitesQuery = useMemo(
    () => sitesRef.where("isDeleted", "==", false),
    []
  );

  const [sites = [], sitesLoading, sitesError] =
    useCollectionData(activeSitesQuery);

  const sortedAndFilteredSites = useMemo(() => {
    const sorted = orderBy(sites, ["createAt"], ["desc"]);
    const term = searchQuery.trim().toLowerCase();
    if (!term) return sorted;

    return sorted.filter((site: any) => {
      const searchable = [
        site.name,
        site.hostname,
        site.notifications?.mainReceiver,
        site.notifications?.phone?.number,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchable.includes(term);
    });
  }, [sites, searchQuery]);

  const onAddSite = useCallback(
    () => navigate("/web-manager/sites/new"),
    [navigate]
  );

  const onEditSite = useCallback(
    (siteId: string) => navigate(`/web-manager/sites/${siteId}`),
    [navigate]
  );

  const onDeleteSite = useCallback(
    async (site: any) => {
      try {
        await deleteSite(site.id, assignDeleteProps(site));
        notification({
          type: "success",
          title: "¡Cliente web eliminado exitosamente!",
        });
      } catch (e) {
        console.error(e);
        notification({
          type: "error",
          title: "Error al eliminar el cliente web",
        });
      }
    },
    [assignDeleteProps, notification]
  );

  const onConfirmRemoveSite = useCallback(
    (site: any): void => {
      modalConfirm({
        content: `Se eliminará el sitio "${site.name || site.hostname}". Esta acción no se puede deshacer.`,
        onOk: async () => {
          await onDeleteSite(site);
        },
      });
    },
    [modalConfirm, onDeleteSite]
  );

  if (sitesError) {
    return (
      <CenterBox>
        <Col xs={24} md={12}>
          <Alert
            message="Error de conexión"
            description="No se pudieron cargar los sitios conectados desde Firebase. Inténtalo nuevamente."
            type="error"
            showIcon
          />
        </Col>
      </CenterBox>
    );
  }

  if (sitesLoading) {
    return (
      <CenterBox>
        <Spin size="large" />
        <LoadingText>Cargando sitios conectados...</LoadingText>
      </CenterBox>
    );
  }

  return (
    <Row gutter={[16, 16]}>
      <Col span={24}>
        <HeaderBar>
          <TitleGroup>
            <ResponsivePageTitle level={2}>
              Sitios conectados ({sortedAndFilteredSites.length})
            </ResponsivePageTitle>
            <SubtitleText>
              Administra los dominios vinculados, identidad visual y canales de
              notificación
            </SubtitleText>
          </TitleGroup>

          <HeaderActions>
            <SearchWrapper>
              <Input
                size="large"
                placeholder="Buscar por nombre, dominio o correo..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                prefix={<IconSearch size={17} stroke={1.85} />}
                suffix={
                  searchQuery ? (
                    <ClearIconBtn
                      type="button"
                      onClick={() => setSearchQuery("")}
                      title="Limpiar búsqueda"
                    >
                      <IconX size={14} stroke={2} />
                    </ClearIconBtn>
                  ) : null
                }
              />
            </SearchWrapper>

            <CanAccess permission="client_create">
              <Button
                type="primary"
                icon={<IconPlus size={18} stroke={2} />}
                size="large"
                onClick={onAddSite}
              >
                Agregar Cliente
              </Button>
            </CanAccess>
          </HeaderActions>
        </HeaderBar>
      </Col>

      <Col span={24}>
        <SitesList
          sites={sortedAndFilteredSites}
          onEditSite={onEditSite}
          onConfirmRemoveSite={onConfirmRemoveSite}
        />
      </Col>
    </Row>
  );
};

interface SitesListProps {
  sites: any[];
  onEditSite: (siteId: string) => void;
  onConfirmRemoveSite: (site: any) => void;
}

const SitesList: React.FC<SitesListProps> = ({
  sites,
  onEditSite,
  onConfirmRemoveSite,
}) => {
  const theme = useTheme();

  if (sites.length === 0) {
    return (
      <EmptyContainer>
        <IconWorldOff size={36} stroke={1.5} />
        <p className="title">No se encontraron sitios conectados</p>
        <span className="subtitle">
          Agrega un nuevo cliente web o ajusta los términos de búsqueda.
        </span>
      </EmptyContainer>
    );
  }

  return (
    <CardsStack
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      {sites.map((site: any) => {
        const brandColor = site.branding?.primaryColor || theme.colors.primary;
        const avatarSrc =
          site.branding?.isotype?.url || site.branding?.logo?.url;
        const phonePrefix = site.notifications?.phone?.prefix || "+51";
        const phoneNumber = site.notifications?.phone?.number || "";
        const hasPhone = Boolean(String(phoneNumber).trim());
        const mainReceiver = site.notifications?.mainReceiver || "";
        const cleanUrl = site.hostname
          ? site.hostname.startsWith("http")
            ? site.hostname
            : `https://${site.hostname}`
          : "";

        return (
          <SiteCard key={site.id}>
            <BrandAvatarWrapper
              $brandColor={brandColor}
              onClick={() => onEditSite(site.id)}
              title="Editar cliente"
            >
              {avatarSrc ? (
                <Avatar size={54} src={avatarSrc} shape="square" />
              ) : (
                <FallbackBrandIcon $bg={brandColor}>
                  <IconWorld size={26} stroke={1.85} />
                </FallbackBrandIcon>
              )}
            </BrandAvatarWrapper>

            <MainContent>
              <TopMetaRow>
                <TitleAndColor>
                  <SiteNameButton
                    type="button"
                    onClick={() => onEditSite(site.id)}
                  >
                    {site.name || "Sitio sin nombre"}
                  </SiteNameButton>

                  <BrandColorPill $color={brandColor}>
                    <span className="swatch" />
                    <span>{brandColor}</span>
                  </BrandColorPill>
                </TitleAndColor>

                <ContactLinks>
                  {hasPhone && (
                    <a
                      href={`tel:${phonePrefix}${phoneNumber}`}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <IconPhone size={15} stroke={1.85} />
                      <span>
                        {phonePrefix} {phoneNumber}
                      </span>
                    </a>
                  )}

                  {mainReceiver && (
                    <a
                      href={`mailto:${mainReceiver}`}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <IconMail size={15} stroke={1.85} />
                      <span>{mainReceiver}</span>
                    </a>
                  )}
                </ContactLinks>
              </TopMetaRow>

              <DomainBanner $brandColor={brandColor}>
                <DomainInfo>
                  <DomainIconBadge $bg={brandColor}>
                    <IconWorld size={15} stroke={2} />
                  </DomainIconBadge>
                  <span className="label">Hostname:</span>
                  {cleanUrl ? (
                    <a
                      href={cleanUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {site.hostname}
                    </a>
                  ) : (
                    <strong>-</strong>
                  )}
                </DomainInfo>

                <SmtpSolidBadge
                  $bg={site.customSmtp ? "#10B981" : "#3B82F6"}
                  $fg="#FFFFFF"
                >
                  <IconServer size={12} stroke={2.1} />
                  <span>
                    SMTP: {site.customSmtp ? "Personalizado" : "Sistema"}
                  </span>
                </SmtpSolidBadge>
              </DomainBanner>

              <BottomMetaRow>
                <DateText>
                  <IconCalendar size={13} stroke={1.85} />
                  <span>
                    Registrado el{" "}
                    {site.createAt?.toDate
                      ? dayjs(site.createAt.toDate()).format("DD/MM/YYYY")
                      : "-"}
                  </span>
                </DateText>

                <ActionsCluster>
                  <Space size={6}>
                    <CanAccess permission="client_edit">
                      <IconAction
                        tooltipTitle="Editar cliente"
                        onClick={() => onEditSite(site.id)}
                        icon={<IconEdit size={17} stroke={1.85} />}
                      />
                    </CanAccess>

                    {cleanUrl && (
                      <IconAction
                        tooltipTitle="Visitar sitio web"
                        onClick={() =>
                          window.open(cleanUrl, "_blank", "noopener,noreferrer")
                        }
                        icon={<IconExternalLink size={17} stroke={1.85} />}
                        iconStyles={{ color: () => theme.colors.info }}
                      />
                    )}

                    <CanAccess permission="client_delete">
                      <IconAction
                        tooltipTitle="Eliminar cliente"
                        onClick={() => onConfirmRemoveSite(site)}
                        icon={<IconTrash size={17} stroke={1.85} />}
                        iconStyles={{ color: () => theme.colors.error }}
                      />
                    </CanAccess>
                  </Space>
                </ActionsCluster>
              </BottomMetaRow>
            </MainContent>
          </SiteCard>
        );
      })}
    </CardsStack>
  );
};

const CenterBox = styled.div`
  min-height: 360px;
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
`;

const LoadingText = styled.span`
  ${({ theme }) => css`
    color: ${theme.colors.fontSecondary};
    font-size: ${theme.font_sizes.sm};
    letter-spacing: normal;
  `}
`;

const HeaderBar = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
`;

const TitleGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
`;

const ResponsivePageTitle = styled(Title)`
  ${({ theme }) => css`
    margin: 0 !important;
    font-size: clamp(1.35rem, 2.5vw, 1.85rem) !important;
    font-weight: ${theme.font_weight.semibold} !important;
    line-height: 1.25 !important;
    letter-spacing: normal !important;
    color: ${theme.colors.fontPrimary} !important;
  `}
`;

const SubtitleText = styled.span`
  ${({ theme }) => css`
    font-size: 13px;
    letter-spacing: normal;
    color: ${theme.colors.fontSecondary};
  `}
`;

const HeaderActions = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  flex: 1;
  justify-content: flex-end;
  min-width: 280px;

  @media (max-width: 640px) {
    width: 100%;
    min-width: 0;
  }
`;

const SearchWrapper = styled.div`
  width: 100%;
  max-width: 340px;

  @media (max-width: 640px) {
    max-width: 100%;
    flex: 1;
  }
`;

const ClearIconBtn = styled.button`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border: none;
    background: transparent;
    color: ${theme.colors.fontTertiary};
    padding: 2px;
    border-radius: ${theme.border_radius.xs};
    cursor: pointer;

    &:hover {
      color: ${theme.colors.fontPrimary};
      background: ${theme.colors.bgHover};
    }
  `}
`;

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

const CardsStack = styled(motion.div)`
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const SiteCard = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: flex-start;
    gap: 16px;
    padding: 16px 18px;
    border-radius: ${theme.border_radius.lg};
    background: ${theme.colors.bgSecondary};
    border: 1px solid ${theme.colors.border};
    box-shadow: ${theme.shadows.sm};
    letter-spacing: normal;
    transition:
      border-color ${theme.transitions.fast},
      box-shadow ${theme.transitions.fast};

    &:hover {
      border-color: ${theme.colors.borderHover};
      box-shadow: ${theme.shadows.md};
    }

    @media (max-width: 768px) {
      flex-direction: column;
      padding: 14px;
      gap: 12px;
    }
  `}
`;

const BrandAvatarWrapper = styled.div<{ $brandColor: string }>`
  ${({ theme, $brandColor }) => css`
    width: 60px;
    height: 60px;
    border-radius: ${theme.border_radius.md};
    border: 2px solid ${$brandColor};
    background: #ffffff;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    flex-shrink: 0;
    cursor: pointer;

    .ant-avatar {
      width: 100%;
      height: 100%;
      background: #ffffff;

      img {
        object-fit: contain;
        padding: 4px;
      }
    }
  `}
`;

const FallbackBrandIcon = styled.div<{ $bg: string }>`
  width: 100%;
  height: 100%;
  background: ${({ $bg }) => $bg};
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
`;

const MainContent = styled.div`
  flex: 1;
  min-width: 0;
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 10px;
`;

const TopMetaRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 16px;
`;

const TitleAndColor = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
`;

const SiteNameButton = styled.button`
  ${({ theme }) => css`
    border: none;
    background: transparent;
    padding: 0;
    margin: 0;
    font-size: 16px;
    font-weight: ${theme.font_weight.semibold};
    letter-spacing: normal;
    color: ${theme.colors.fontPrimary};
    cursor: pointer;
    text-align: left;
    transition: color ${theme.transitions.fast};

    &:hover {
      color: ${theme.colors.primary};
    }
  `}
`;

const BrandColorPill = styled.span<{ $color: string }>`
  ${({ theme, $color }) => css`
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 2px 9px;
    border-radius: ${theme.border_radius.full};
    background: ${theme.colors.bgTertiary};
    border: 1px solid ${theme.colors.border};
    font-size: 11.5px;
    font-weight: ${theme.font_weight.medium};
    letter-spacing: normal;
    color: ${theme.colors.fontSecondary};
    font-variant-numeric: tabular-nums;

    .swatch {
      width: 9px;
      height: 9px;
      border-radius: 50%;
      background: ${$color};
      flex-shrink: 0;
    }
  `}
`;

const ContactLinks = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px 16px;
    font-size: 13px;
    letter-spacing: normal;
    font-variant-numeric: tabular-nums;

    a {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      color: ${theme.colors.fontSecondary};
      font-weight: ${theme.font_weight.medium};
      transition: color ${theme.transitions.fast};

      svg {
        color: ${theme.colors.fontTertiary};
        flex-shrink: 0;
      }

      &:hover {
        color: ${theme.colors.primary};
      }
    }
  `}
`;

const DomainBanner = styled.div<{ $brandColor: string }>`
  ${({ theme, $brandColor }) => css`
    padding: 9px 12px;
    border-radius: ${theme.border_radius.sm};
    background: ${theme.colors.bgTertiary};
    border: 1px solid ${theme.colors.border};
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 8px;

    &:hover {
      border-color: ${`${$brandColor}66`};
    }
  `}
`;

const DomainInfo = styled.div`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    font-size: 13px;
    letter-spacing: normal;

    .label {
      color: ${theme.colors.fontSecondary};
    }

    a,
    strong {
      color: ${theme.colors.fontPrimary};
      font-weight: ${theme.font_weight.semibold};
    }

    a:hover {
      color: ${theme.colors.primary};
      text-decoration: underline;
    }
  `}
`;

const DomainIconBadge = styled.span<{ $bg: string }>`
  ${({ theme, $bg }) => css`
    width: 24px;
    height: 24px;
    border-radius: ${theme.border_radius.xs};
    background: ${$bg};
    color: #ffffff;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  `}
`;

const SmtpSolidBadge = styled.span<{ $bg: string; $fg: string }>`
  ${({ theme, $bg, $fg }) => css`
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 3px 10px;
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

const BottomMetaRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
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
