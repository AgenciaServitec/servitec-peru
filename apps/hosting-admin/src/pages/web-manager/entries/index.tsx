import { useCallback, useMemo, useRef, useState } from "react";
import {
  IconAlertCircle,
  IconBook,
  IconBulb,
  IconCheck,
  IconChevronLeft,
  IconChevronRight,
  IconClockHour4,
  IconInbox,
  IconLayoutGrid,
  IconList,
  IconMessageCircle,
  IconRotateClockwise,
  IconSearch,
  IconWorld,
  IconX,
} from "@tabler/icons-react";
import { Input } from "antd";
import { orderBy } from "lodash";
import { useCollectionData } from "react-firebase-hooks/firestore";
import styled, { css } from "styled-components";
import {
  Alert,
  Button,
  Col,
  Row,
  Spin,
  Tabs,
  Typography,
  useModalConfirm,
  useNotification,
} from "../../../components";
import { CATEGORY_LABELS } from "../../../data-list";
import { firestore } from "../../../firebase";
import { deleteEntry, updateEntry } from "../../../firebase/collections";
import type { Entry } from "../../../globalTypes.ts";
import { useDefaultFirestoreProps } from "../../../hooks";
import { ModalProvider, useAuthentication } from "../../../providers";
import { DrawerDetails } from "./DrawerDetails.tsx";
import { RenderBubbles } from "./RenderBubbles.tsx";
import { RenderList } from "./RenderList.tsx";

const { Title } = Typography;

const CATEGORY_OPTIONS = [
  {
    label: "Todos",
    value: "all",
    color: "#F59E0B",
    icon: IconInbox,
  },
  {
    label: "Contacto",
    value: "contact",
    color: "#2563EB",
    icon: IconMessageCircle,
  },
  {
    label: "Reclamos",
    value: "claim",
    color: "#E11D48",
    icon: IconAlertCircle,
  },
  {
    label: "Sugerencias",
    value: "suggestion",
    color: "#059669",
    icon: IconBulb,
  },
  {
    label: "Libro de Reclamaciones",
    value: "complaints_book",
    color: "#7C3AED",
    icon: IconBook,
  },
] as const;

export const EntriesIntegration = () => {
  const [view, setView] = useState<"bubbles" | "list">("bubbles");
  const [open, setOpen] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<any>(null);
  const [selectedSite, setSelectedSite] = useState<string>("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] = useState<"pending" | "attended">(
    "pending"
  );
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const { authUser } = useAuthentication();
  const { assignDeleteProps, assignUpdateProps } = useDefaultFirestoreProps();
  const { modalConfirm } = useModalConfirm();
  const { notification } = useNotification();

  const scrollRef = useRef<HTMLDivElement>(null);

  const entriesQuery = useMemo(
    () => firestore.collection("entries").where("isDeleted", "==", false),
    []
  );

  const sitesQuery = useMemo(
    () => firestore.collection("sites").where("isDeleted", "==", false),
    []
  );

  const [entries = [], entriesLoading, entriesError] =
    useCollectionData(entriesQuery);
  const [sites = [], sitesLoading, sitesError] = useCollectionData(sitesQuery);

  const isLoading = entriesLoading || sitesLoading;
  const hasError = entriesError || sitesError;

  const allowedSiteIds = useMemo(() => {
    if (authUser?.allowedSites && authUser.allowedSites.length > 0) {
      return new Set<string>(authUser.allowedSites);
    }
    return null;
  }, [authUser?.allowedSites]);

  const authorizedEntries = useMemo(() => {
    const sorted = orderBy(entries, ["createAt"], ["desc"]);
    if (!allowedSiteIds) return sorted;
    return sorted.filter((entry: any) => allowedSiteIds.has(entry.siteId));
  }, [entries, allowedSiteIds]);

  const siteCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const entry of authorizedEntries) {
      const status = entry.status || "pending";
      if (status !== selectedStatus) continue;
      counts.set(entry.siteId, (counts.get(entry.siteId) || 0) + 1);
    }
    return counts;
  }, [authorizedEntries, selectedStatus]);

  const filterSites = useMemo(() => {
    const allowedSitesList = allowedSiteIds
      ? sites.filter((site: any) => allowedSiteIds.has(site.id))
      : sites;

    const totalForStatus = authorizedEntries.filter(
      (e: any) => (e.status || "pending") === selectedStatus
    ).length;

    return [
      {
        id: "all",
        name: "Todos los sitios",
        count: totalForStatus,
        color: "#F59E0B",
      },
      ...allowedSitesList.map((site: any) => ({
        ...site,
        count: siteCounts.get(site.id) || 0,
        color: site?.branding?.primaryColor || "#2563EB",
      })),
    ];
  }, [sites, allowedSiteIds, authorizedEntries, selectedStatus, siteCounts]);

  const filteredEntries = useMemo(() => {
    const term = searchQuery.trim().toLowerCase();

    return authorizedEntries.filter((entry: any) => {
      const matchesSite =
        selectedSite === "all" || entry.siteId === selectedSite;

      const matchesCategory =
        selectedCategory === "all" ||
        entry.category?.toLowerCase() === selectedCategory.toLowerCase();

      const entryStatus = entry.status || "pending";
      const matchesStatus = entryStatus === selectedStatus;

      if (!matchesSite || !matchesCategory || !matchesStatus) return false;

      if (!term) return true;

      const searchable = [
        entry.client?.fullName,
        entry.client?.email,
        entry.client?.phone?.number,
        entry.hostname,
        entry.message,
        CATEGORY_LABELS[entry.category]?.label,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchable.includes(term);
    });
  }, [
    authorizedEntries,
    selectedSite,
    selectedCategory,
    selectedStatus,
    searchQuery,
  ]);

  const crmMetrics = useMemo(() => {
    let pending = 0;
    let attended = 0;
    const activeSites = new Set<string>();

    for (const entry of authorizedEntries) {
      if ((entry.status || "pending") === "attended") attended++;
      else pending++;
      if (entry.siteId) activeSites.add(entry.siteId);
    }

    return {
      total: authorizedEntries.length,
      pending,
      attended,
      activeSitesCount: activeSites.size,
    };
  }, [authorizedEntries]);

  const hasActiveFilters =
    selectedSite !== "all" ||
    selectedCategory !== "all" ||
    selectedStatus !== "pending" ||
    searchQuery.trim() !== "";

  const handleOpenDrawer = useCallback((ticket: any) => {
    setSelectedTicket(ticket);
    setOpen(true);
  }, []);

  const handleReset = () => {
    setSelectedSite("all");
    setSelectedCategory("all");
    setSelectedStatus("pending");
    setSearchQuery("");
    setSelectedIds([]);
  };

  const scrollSites = (direction: "left" | "right") => {
    if (!scrollRef.current) return;
    const offset = direction === "left" ? -260 : 260;
    scrollRef.current.scrollBy({ left: offset, behavior: "smooth" });
  };

  const handleSelectAll = useCallback(
    (checked: boolean) => {
      if (checked) {
        setSelectedIds(filteredEntries.map((entry: any) => entry.id));
      } else {
        setSelectedIds([]);
      }
    },
    [filteredEntries]
  );

  const handleSelectItem = useCallback((id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((itemId) => itemId !== id) : [...prev, id]
    );
  }, []);

  const onDeleteEntry = useCallback(
    async (entry: Entry) => {
      try {
        await deleteEntry(entry.id, assignDeleteProps(entry));
        setSelectedIds((prev) => prev.filter((id) => id !== entry.id));
        notification({
          type: "success",
          title: "¡Entrada eliminada exitosamente!",
        });
      } catch (e) {
        console.error(e);
      }
    },
    [assignDeleteProps, notification]
  );

  const onConfirmRemoveEntry = useCallback(
    (entry: Entry): void => {
      modalConfirm({
        content: "La entrada se eliminará",
        onOk: async () => {
          await onDeleteEntry(entry);
        },
      });
    },
    [modalConfirm, onDeleteEntry]
  );

  const onConfirmRemoveBulk = useCallback((): void => {
    modalConfirm({
      title: "¿Estás seguro de que quieres eliminar?",
      content: `Se eliminarán ${selectedIds.length} entradas seleccionadas. Esta acción no se puede deshacer.`,
      onOk: async () => {
        try {
          const entriesToDelete = authorizedEntries.filter((entry: any) =>
            selectedIds.includes(entry.id)
          );

          await Promise.all(
            entriesToDelete.map((entry: any) =>
              deleteEntry(entry.id, assignDeleteProps(entry))
            )
          );

          notification({
            type: "success",
            title: `¡${selectedIds.length} entradas eliminadas con éxito!`,
          });

          setSelectedIds([]);
        } catch (e) {
          console.error("Error en borrado masivo:", e);
          notification({
            type: "error",
            title: "Hubo un error al eliminar las entradas",
          });
        }
      },
    });
  }, [
    modalConfirm,
    selectedIds,
    authorizedEntries,
    assignDeleteProps,
    notification,
  ]);

  const handleUpdateStatus = async (
    ticketId: string,
    status: "pending" | "attended"
  ) => {
    try {
      await updateEntry(
        ticketId,
        assignUpdateProps({
          status,
        })
      );

      notification({
        type: "success",
        title: "¡Estado actualizado!",
        description:
          status === "attended"
            ? "La entrada ahora está marcada como Atendida."
            : "La entrada volvió a estado Pendiente.",
      });

      setSelectedTicket((prev: any) =>
        prev && prev.id === ticketId ? { ...prev, status } : prev
      );
    } catch (e) {
      console.error("Error al actualizar el estado:", e);
      notification({
        type: "error",
        title: "Hubo un error",
        description: "No se pudo actualizar el estado de la entrada.",
      });
    }
  };

  if (hasError) {
    return (
      <CenterBox>
        <Col xs={24} md={12}>
          <Alert
            message="Error de Conexión"
            description="Hubo un problema al cargar los datos desde Firebase. Por favor, recarga la página o inténtalo más tarde."
            type="error"
            showIcon
          />
        </Col>
      </CenterBox>
    );
  }

  if (isLoading) {
    return (
      <CenterBox>
        <Spin size="large" />
        <LoadingText>Cargando entradas...</LoadingText>
      </CenterBox>
    );
  }

  return (
    <ModalProvider>
      <Row gutter={[16, 16]}>
        <Col span={24}>
          <HeaderBar>
            <TitleGroup>
              <ResponsivePageTitle level={2}>
                Centro de entradas
              </ResponsivePageTitle>
              <SubtitleText>
                Gestiona leads, consultas y reclamos recibidos desde tus sitios
                web
              </SubtitleText>
            </TitleGroup>

            <HeaderRight>
              <SearchWrapper>
                <Input
                  size="large"
                  placeholder="Buscar cliente, correo, dominio..."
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

              {hasActiveFilters && (
                <Button
                  size="large"
                  icon={<IconRotateClockwise size={17} stroke={1.85} />}
                  onClick={handleReset}
                >
                  Restablecer
                </Button>
              )}
            </HeaderRight>
          </HeaderBar>
        </Col>

        <Col span={24}>
          <KpiGrid>
            <KpiCard
              type="button"
              $accent="#D97706"
              $active={selectedStatus === "pending"}
              onClick={() => {
                setSelectedStatus("pending");
                setSelectedIds([]);
              }}
            >
              <SolidIconBadge $bg="#F59E0B" $fg="#000000">
                <IconClockHour4 size={20} stroke={2} />
              </SolidIconBadge>
              <KpiContent>
                <span className="kpi-label">Pendientes por atender</span>
                <strong className="kpi-value">{crmMetrics.pending}</strong>
              </KpiContent>
            </KpiCard>

            <KpiCard
              type="button"
              $accent="#059669"
              $active={selectedStatus === "attended"}
              onClick={() => {
                setSelectedStatus("attended");
                setSelectedIds([]);
              }}
            >
              <SolidIconBadge $bg="#10B981" $fg="#FFFFFF">
                <IconCheck size={20} stroke={2.2} />
              </SolidIconBadge>
              <KpiContent>
                <span className="kpi-label">Atendidos</span>
                <strong className="kpi-value">{crmMetrics.attended}</strong>
              </KpiContent>
            </KpiCard>

            <KpiCard
              type="button"
              $accent="#2563EB"
              $active={false}
              onClick={handleReset}
            >
              <SolidIconBadge $bg="#3B82F6" $fg="#FFFFFF">
                <IconInbox size={20} stroke={2} />
              </SolidIconBadge>
              <KpiContent>
                <span className="kpi-label">Total histórico</span>
                <strong className="kpi-value">{crmMetrics.total}</strong>
              </KpiContent>
            </KpiCard>

            <KpiCard
              type="button"
              $accent="#7C3AED"
              $active={false}
              onClick={() => setSelectedSite("all")}
            >
              <SolidIconBadge $bg="#8B5CF6" $fg="#FFFFFF">
                <IconWorld size={20} stroke={2} />
              </SolidIconBadge>
              <KpiContent>
                <span className="kpi-label">Dominios activos</span>
                <strong className="kpi-value">
                  {crmMetrics.activeSitesCount}
                </strong>
              </KpiContent>
            </KpiCard>
          </KpiGrid>
        </Col>

        <Col span={24}>
          <FilterPanel>
            <FilterSection>
              <FilterHeaderRow>
                <FilterLabel>Cliente / dominio</FilterLabel>
                <ResultsCounter>
                  Mostrando <strong>{filteredEntries.length}</strong>{" "}
                  {filteredEntries.length === 1 ? "entrada" : "entradas"}
                </ResultsCounter>
              </FilterHeaderRow>

              <ScrollWrapper>
                <ScrollArrow
                  type="button"
                  className="left"
                  onClick={() => scrollSites("left")}
                  aria-label="Desplazar clientes a la izquierda"
                >
                  <IconChevronLeft size={15} stroke={2.2} />
                </ScrollArrow>

                <ClientScrollContainer ref={scrollRef}>
                  {filterSites.map((client: any) => {
                    const isActive = selectedSite === client.id;
                    return (
                      <SiteChip
                        key={client.id}
                        type="button"
                        $active={isActive}
                        $siteColor={client.color}
                        onClick={() => {
                          setSelectedSite(client.id);
                          setSelectedIds([]);
                        }}
                      >
                        <span className="site-dot" />
                        <span>{client.name}</span>
                        <span className="count">{client.count}</span>
                      </SiteChip>
                    );
                  })}
                </ClientScrollContainer>

                <ScrollArrow
                  type="button"
                  className="right"
                  onClick={() => scrollSites("right")}
                  aria-label="Desplazar clientes a la derecha"
                >
                  <IconChevronRight size={15} stroke={2.2} />
                </ScrollArrow>
              </ScrollWrapper>
            </FilterSection>

            <BottomFiltersRow>
              <FilterSection>
                <FilterLabel>Tipo de entrada</FilterLabel>
                <CategoryPillsRow>
                  {CATEGORY_OPTIONS.map((cat) => {
                    const IconComponent = cat.icon;
                    const isActive = selectedCategory === cat.value;
                    return (
                      <CategoryPillButton
                        key={cat.value}
                        type="button"
                        $active={isActive}
                        $color={cat.color}
                        onClick={() => {
                          setSelectedCategory(cat.value);
                          setSelectedIds([]);
                        }}
                      >
                        <IconComponent size={15} stroke={2} />
                        <span>{cat.label}</span>
                      </CategoryPillButton>
                    );
                  })}
                </CategoryPillsRow>
              </FilterSection>

              <FilterSection>
                <FilterLabel>Estado de gestión</FilterLabel>
                <StatusSwitchGroup>
                  <StatusOptionBtn
                    type="button"
                    $active={selectedStatus === "pending"}
                    $solidBg="#F59E0B"
                    $solidFg="#000000"
                    onClick={() => {
                      setSelectedStatus("pending");
                      setSelectedIds([]);
                    }}
                  >
                    <IconClockHour4 size={15} stroke={2.1} />
                    <span>Pendientes ({crmMetrics.pending})</span>
                  </StatusOptionBtn>

                  <StatusOptionBtn
                    type="button"
                    $active={selectedStatus === "attended"}
                    $solidBg="#10B981"
                    $solidFg="#FFFFFF"
                    onClick={() => {
                      setSelectedStatus("attended");
                      setSelectedIds([]);
                    }}
                  >
                    <IconCheck size={15} stroke={2.2} />
                    <span>Atendidos ({crmMetrics.attended})</span>
                  </StatusOptionBtn>
                </StatusSwitchGroup>
              </FilterSection>
            </BottomFiltersRow>
          </FilterPanel>
        </Col>

        <Col span={24}>
          <Tabs
            activeKey={view}
            type="card"
            onChange={(key) => setView(key as "bubbles" | "list")}
            items={[
              {
                key: "bubbles",
                label: (
                  <TabLabel>
                    <IconLayoutGrid size={16} stroke={1.85} />
                    <span>Radar</span>
                  </TabLabel>
                ),
                children: (
                  <RenderBubbles
                    handleOpenDrawer={handleOpenDrawer}
                    entries={filteredEntries}
                    sites={sites}
                  />
                ),
              },
              {
                key: "list",
                label: (
                  <TabLabel>
                    <IconList size={16} stroke={1.85} />
                    <span>Registros</span>
                  </TabLabel>
                ),
                children: (
                  <RenderList
                    entries={filteredEntries}
                    sites={sites}
                    selectedIds={selectedIds}
                    onSelectAll={handleSelectAll}
                    onSelectItem={handleSelectItem}
                    onDeleteBulk={onConfirmRemoveBulk}
                    onConfirmRemoveEntry={onConfirmRemoveEntry}
                    handleOpenDrawer={handleOpenDrawer}
                  />
                ),
              },
            ]}
          />
        </Col>

        <DrawerDetails
          selectedTicket={selectedTicket}
          sites={sites}
          setOpen={setOpen}
          open={open}
          onUpdateStatus={handleUpdateStatus}
        />
      </Row>
    </ModalProvider>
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

const HeaderRight = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1;
  justify-content: flex-end;
  min-width: 260px;

  @media (max-width: 640px) {
    width: 100%;
    min-width: 0;
  }
`;

const SearchWrapper = styled.div`
  width: 100%;
  max-width: 360px;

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

const KpiGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;

  @media (max-width: 992px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  @media (max-width: 480px) {
    grid-template-columns: 1fr;
  }
`;

const KpiCard = styled.button<{ $accent: string; $active: boolean }>`
  ${({ theme, $accent, $active }) => css`
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 14px;
    border-radius: ${theme.border_radius.md};
    background: ${theme.colors.bgSecondary};
    border: 1.5px solid ${$active ? $accent : theme.colors.border};
    box-shadow: ${theme.shadows.sm};
    text-align: left;
    letter-spacing: normal;
    cursor: pointer;
    transition:
      transform ${theme.transitions.fast},
      border-color ${theme.transitions.fast};

    &:hover {
      border-color: ${$accent};
      transform: translateY(-1px);
    }
  `}
`;

const SolidIconBadge = styled.div<{ $bg: string; $fg: string }>`
  ${({ theme, $bg, $fg }) => css`
    width: 40px;
    height: 40px;
    border-radius: ${theme.border_radius.md};
    background: ${$bg};
    color: ${$fg};
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  `}
`;

const KpiContent = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    min-width: 0;
    font-variant-numeric: tabular-nums;
    letter-spacing: normal;

    .kpi-label {
      font-size: 12px;
      color: ${theme.colors.fontSecondary};
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .kpi-value {
      font-size: 20px;
      font-weight: 700;
      color: ${theme.colors.fontPrimary};
      line-height: 1.2;
    }
  `}
`;

const FilterPanel = styled.div`
  ${({ theme }) => css`
    background: ${theme.colors.bgSecondary};
    border: 1px solid ${theme.colors.border};
    border-radius: ${theme.border_radius.lg};
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 16px;
    letter-spacing: normal;

    @media (max-width: 640px) {
      padding: 12px;
    }
  `}
`;

const FilterSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
`;

const FilterHeaderRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
`;

const FilterLabel = styled.span`
  ${({ theme }) => css`
    font-size: 12px;
    font-weight: ${theme.font_weight.semibold};
    letter-spacing: normal;
    color: ${theme.colors.fontSecondary};
  `}
`;

const ResultsCounter = styled.span`
  ${({ theme }) => css`
    font-size: 12px;
    letter-spacing: normal;
    color: ${theme.colors.fontSecondary};
    font-variant-numeric: tabular-nums;

    strong {
      color: ${theme.colors.fontPrimary};
    }
  `}
`;

const ScrollWrapper = styled.div`
  position: relative;
  width: 100%;
  display: flex;
  align-items: center;
`;

const ScrollArrow = styled.button`
  ${({ theme }) => css`
    position: absolute;
    z-index: 5;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    background: ${theme.colors.bgSecondary};
    border: 1px solid ${theme.colors.border};
    color: ${theme.colors.fontPrimary};
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    box-shadow: ${theme.shadows.sm};
    transition: all ${theme.transitions.fast};

    &:hover {
      background: ${theme.colors.primary};
      border-color: ${theme.colors.primary};
      color: ${theme.mode === "dark" ? "#000" : "#fff"};
    }

    &.left {
      left: 6px;
    }

    &.right {
      right: 6px;
    }
  `}
`;

const ClientScrollContainer = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    gap: 8px;
    overflow-x: auto;
    width: 100%;
    padding: 6px 38px;
    background: ${theme.colors.bgTertiary};
    border: 1px solid ${theme.colors.border};
    border-radius: ${theme.border_radius.md};
    -webkit-overflow-scrolling: touch;

    &::-webkit-scrollbar {
      display: none;
    }
    scrollbar-width: none;
  `}
`;

const SiteChip = styled.button<{ $active: boolean; $siteColor: string }>`
  ${({ theme, $active, $siteColor }) => css`
    display: inline-flex;
    align-items: center;
    gap: 7px;
    flex: 0 0 auto;
    height: 32px;
    padding: 0 12px;
    border-radius: ${theme.border_radius.sm};
    border: 1px solid ${$active ? $siteColor : theme.colors.border};
    background: ${$active ? $siteColor : theme.colors.bgSecondary};
    color: ${$active ? "#FFFFFF" : theme.colors.fontPrimary};
    font-size: 13px;
    font-weight: ${$active
      ? theme.font_weight.semibold
      : theme.font_weight.medium};
    letter-spacing: normal;
    cursor: pointer;
    white-space: nowrap;
    box-shadow: ${$active ? theme.shadows.sm : "none"};
    transition: all ${theme.transitions.fast};

    .site-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: ${$active ? "#FFFFFF" : $siteColor};
      flex-shrink: 0;
    }

    .count {
      font-size: 11px;
      font-weight: 700;
      padding: 1px 7px;
      border-radius: ${theme.border_radius.full};
      background: ${$active ? "rgba(0, 0, 0, 0.28)" : theme.colors.bgTertiary};
      color: ${$active ? "#FFFFFF" : theme.colors.fontSecondary};
      font-variant-numeric: tabular-nums;
    }

    &:hover {
      border-color: ${$siteColor};
    }
  `}
`;

const BottomFiltersRow = styled.div`
  display: grid;
  grid-template-columns: 1fr minmax(280px, 340px);
  gap: 16px;
  align-items: end;

  @media (max-width: 1024px) {
    grid-template-columns: 1fr;
    gap: 12px;
  }
`;

const CategoryPillsRow = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
`;

const CategoryPillButton = styled.button<{ $active: boolean; $color: string }>`
  ${({ theme, $active, $color }) => css`
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 36px;
    padding: 0 13px;
    border-radius: ${theme.border_radius.sm};
    border: 1px solid ${$active ? $color : theme.colors.border};
    background: ${$active ? $color : theme.colors.bgTertiary};
    color: ${$active ? "#FFFFFF" : theme.colors.fontSecondary};
    font-size: 13px;
    font-weight: ${$active
      ? theme.font_weight.semibold
      : theme.font_weight.medium};
    letter-spacing: normal;
    cursor: pointer;
    transition: all ${theme.transitions.fast};

    svg {
      color: ${$active ? "#FFFFFF" : $color};
      flex-shrink: 0;
    }

    &:hover {
      border-color: ${$color};
      color: ${$active ? "#FFFFFF" : theme.colors.fontPrimary};
    }
  `}
`;

const StatusSwitchGroup = styled.div`
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 6px;
    padding: 4px;
    background: ${theme.colors.bgTertiary};
    border: 1px solid ${theme.colors.border};
    border-radius: ${theme.border_radius.md};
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
    gap: 6px;
    height: 32px;
    padding: 0 10px;
    border-radius: ${theme.border_radius.sm};
    border: none;
    background: ${$active ? $solidBg : "transparent"};
    color: ${$active ? $solidFg : theme.colors.fontSecondary};
    font-size: 13px;
    font-weight: ${$active
      ? theme.font_weight.semibold
      : theme.font_weight.medium};
    letter-spacing: normal;
    cursor: pointer;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
    transition: all ${theme.transitions.fast};

    &:hover {
      color: ${$active ? $solidFg : theme.colors.fontPrimary};
    }
  `}
`;

const TabLabel = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-weight: 500;
  letter-spacing: normal;
`;
