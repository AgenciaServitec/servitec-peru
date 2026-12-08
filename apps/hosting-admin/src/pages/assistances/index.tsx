import { useMemo } from "react";
import {
  IconBuilding,
  IconFaceId,
  IconFileSpreadsheet,
  IconUserCheck,
} from "@tabler/icons-react";
import dayjs from "dayjs";
import { useCollectionData } from "react-firebase-hooks/firestore";
import { useNavigate } from "react-router-dom";
import styled, { css, useTheme } from "styled-components";
import {
  Alert,
  Button,
  CanAccess,
  Col,
  Row,
  Select,
  Spin,
  Tag,
  Title,
  Toolbar,
} from "../../components";
import { assistancesRef } from "../../firebase/collections";
import type { Assistance } from "../../globalTypes.ts";
import {
  useDebounce,
  useDefaultFirestoreProps,
  useDevice,
  useFilters,
} from "../../hooks";
import { ModalProvider, useAuthentication, useModal } from "../../providers";
import { AssistancesTable } from "./Assistances.Table.tsx";
import { AssistancesSubmitOrderLunch } from "./AssistancesSubmitOrderLunch.tsx";
import { exportAssistancesExcel } from "./_utils";
import { canApproveLunch } from "./_utils/permissions.ts";

const SUPER_USER_IDS = new Set([
  "XfQXaMRZD7Gro2kPaIvU",
  "fRiTn5k6TP5TJvpXZeLS",
  "woc2g3M8EO4RYtXFap6n",
  "UXrpXFxJhVi5Tl1MTMu2",
  "U0kKdzTPY0rVgWcCY8dV",
]);

const WORKPLACE_LABELS: Record<string, string> = {
  "kiwi-workshop": "Tienda Kiwi",
  "servitec-study": "Estudio Servitec",
};

export function AssistancesIntegration() {
  const navigate = useNavigate();
  const { authUser } = useAuthentication();
  const theme = useTheme();

  const initialDateRange = useMemo<[dayjs.Dayjs, dayjs.Dayjs]>(() => {
    const today = dayjs();
    return [today.startOf("day"), today.endOf("day")];
  }, []);

  const { filters, handleFilterChange, resetFilters } = useFilters({
    search: "",
    dateRange: initialDateRange as [dayjs.Dayjs | null, dayjs.Dayjs | null],
    workPlace: undefined as string | undefined,
  });

  const debouncedSearch = useDebounce(filters.search, 400);
  const isFiltering = filters.search !== debouncedSearch;

  const activeAssistancesQuery = useMemo(
    () => assistancesRef.where("isDeleted", "==", false),
    []
  );

  const [assistances = [], assistancesLoading, assistancesError] =
    useCollectionData(activeAssistancesQuery);

  const assistancesView = useMemo(() => {
    const isSuperUser = authUser?.id ? SUPER_USER_IDS.has(authUser.id) : false;
    return assistances.filter((a: any) =>
      isSuperUser ? true : a.userId === authUser?.id
    );
  }, [assistances, authUser?.id]);

  const filteredAssistances = useMemo(() => {
    let result = assistancesView;

    if (filters.dateRange?.[0] && filters.dateRange?.[1]) {
      const start = filters.dateRange[0].startOf("day");
      const end = filters.dateRange[1].endOf("day");

      result = result.filter((a: any) => {
        if (!a.createAt?.toDate) return false;
        const date = dayjs(a.createAt.toDate());
        return (
          (date.isAfter(start) || date.isSame(start)) &&
          (date.isBefore(end) || date.isSame(end))
        );
      });
    }

    if (filters.workPlace) {
      result = result.filter((a: any) => a.workPlace === filters.workPlace);
    }

    if (debouncedSearch.trim()) {
      const searchLower = debouncedSearch.trim().toLowerCase();
      result = result.filter((a: any) => {
        const fullName =
          `${a.user?.firstName || ""} ${a.user?.paternalSurname || ""} ${a.user?.maternalSurname || ""}`.toLowerCase();
        return fullName.includes(searchLower);
      });
    }

    return result as Assistance[];
  }, [assistancesView, filters.dateRange, filters.workPlace, debouncedSearch]);

  if (assistancesError) {
    return (
      <CenterBox>
        <Col xs={24} md={12}>
          <Alert
            message="Error de conexión"
            description="No se pudieron cargar las asistencias desde Firebase. Inténtalo nuevamente."
            type="error"
            showIcon
          />
        </Col>
      </CenterBox>
    );
  }

  return (
    <ModalProvider>
      <AssistancesList
        assistancesLoading={assistancesLoading}
        isFiltering={isFiltering}
        filteredAssistances={filteredAssistances}
        filters={filters}
        handleFilterChange={handleFilterChange}
        resetFilters={resetFilters}
        onNavigateTo={(pathname = "/") => navigate(pathname)}
        user={authUser}
        theme={theme}
      />
    </ModalProvider>
  );
}

function AssistancesList({
  assistancesLoading,
  isFiltering,
  filteredAssistances,
  filters,
  handleFilterChange,
  resetFilters,
  onNavigateTo,
  user,
  theme,
}: any) {
  const { onShowModal, onCloseModal } = useModal();
  const { isTablet } = useDevice();
  useDefaultFirestoreProps();

  const onShowSubmitOrderLunch = (assistance: Assistance) => {
    onShowModal({
      title: "¿Pidió Almuerzo?",
      width: isTablet ? "90%" : "480px",
      onRenderBody: () => (
        <AssistancesSubmitOrderLunch
          key={assistance.id}
          assistance={assistance}
          onCloseModal={onCloseModal}
        />
      ),
    });
  };

  return (
    <Row gutter={[16, 16]}>
      <Col span={24}>
        <HeaderBar>
          <TitleGroup>
            <ResponsivePageTitle level={2}>
              Asistencias ({filteredAssistances.length})
            </ResponsivePageTitle>
            <SubtitleText>
              Control de ingresos, salidas, horas trabajadas y almuerzos del
              personal
            </SubtitleText>
          </TitleGroup>

          <ActionsGroup>
            <CanAccess permission="assist_mark_self">
              <Button
                type="primary"
                size="large"
                icon={<IconUserCheck size={18} stroke={1.85} />}
                onClick={() => onNavigateTo("/assistances/assistance")}
                style={{ backgroundColor: theme.colors.info }}
              >
                Marcar mi asistencia
              </Button>
            </CanAccess>

            <CanAccess permission="assist_register_face">
              <Button
                size="large"
                icon={<IconFaceId size={18} stroke={1.85} />}
                onClick={() => onNavigateTo("/assistances/register")}
              >
                Registrar mi rostro
              </Button>
            </CanAccess>

            <Button
              type="primary"
              size="large"
              icon={<IconFileSpreadsheet size={18} stroke={1.85} />}
              onClick={() => exportAssistancesExcel(filteredAssistances)}
              disabled={filteredAssistances.length === 0}
              style={{ backgroundColor: theme.colors.success }}
            >
              Exportar a Excel
            </Button>
          </ActionsGroup>
        </HeaderBar>
      </Col>

      <Col span={24}>
        <Toolbar
          totalCount={filteredAssistances.length}
          searchText={filters.search}
          onSearchChange={(val: string) => handleFilterChange("search", val)}
          dateRange={filters.dateRange}
          onDateRangeChange={(dates: any) =>
            handleFilterChange("dateRange", dates)
          }
          onClear={resetFilters}
          extraFilters={
            <Select
              placeholder="Lugar de Trabajo"
              value={filters.workPlace}
              prefix={<IconBuilding size={16} stroke={1.75} />}
              onChange={(val: any) => handleFilterChange("workPlace", val)}
              size="large"
              allowClear
              style={{ minWidth: 200 }}
              options={[
                { value: "kiwi-workshop", label: "Tienda Kiwi" },
                { value: "servitec-study", label: "Estudio Servitec" },
              ]}
            />
          }
          extraTags={
            filters.workPlace && (
              <Tag
                color="gold"
                closable
                onClose={() => handleFilterChange("workPlace", undefined)}
              >
                Lugar:{" "}
                {WORKPLACE_LABELS[filters.workPlace] || filters.workPlace}
              </Tag>
            )
          }
        />
      </Col>

      <Col span={24}>
        <CanAccess permission="assist_view_all">
          <Spin
            spinning={assistancesLoading || isFiltering}
            tip="Procesando asistencias..."
          >
            <AssistancesTable
              assistances={filteredAssistances}
              onShowSubmitOrderLunch={onShowSubmitOrderLunch}
              assistancesLoading={assistancesLoading}
              canApproveLunch={canApproveLunch(user?.id)}
            />
          </Spin>
        </CanAccess>
      </Col>
    </Row>
  );
}

const CenterBox = styled.div`
  min-height: 360px;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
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

const ActionsGroup = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;

  @media (max-width: 640px) {
    width: 100%;

    button {
      flex: 1 1 auto;
    }
  }
`;
