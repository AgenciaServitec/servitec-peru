import { useMemo, useRef, useState } from "react";
import {
  IconClipboardCheck,
  IconPlus,
  IconTrash,
  IconUserCheck,
  IconUsers,
  IconUserX,
  IconUserEdit,
  IconLogout,
} from "@tabler/icons-react";
import { DatePicker, Empty, Input, Modal, Progress, message } from "antd";
import dayjs from "dayjs";
import moment from "moment-timezone";
import { Timestamp } from "firebase/firestore";
import { useCollectionData } from "react-firebase-hooks/firestore";
import { useTheme } from "styled-components";
import {
  Alert,
  Button,
  CanAccess,
  Col,
  Row,
  Select,
  Spin,
  Title,
} from "../../components";
import {
  addDailyReport,
  dailyReportsRef,
  deleteDailyReport,
  getDailyReportId,
  updateDailyReport,
  usersRef,
} from "../../firebase/collections";
import type {
  DailyReport,
  DailyReportAttendance,
  DailyReportFormData,
  DailyReportResult,
  User,
} from "../../globalTypes.ts";
import { useAuthentication } from "../../providers";
import { DailyReportsForm } from "./DailyReports.Form";
import { DailyReportsTable } from "./DailyReports.Table";
import { getUserFullName, verifyDailyReport } from "./_utils";
import {
  ActionsGroup,
  CenterBox,
  FieldGroup,
  FieldLabel,
  HeaderBar,
  PageTitle,
  SectionCard,
  Subtitle,
  SummaryCard,
  SummaryContent,
  SummaryIcon,
  SummaryLabel,
  SummaryValue,
  TableHeader,
  TitleGroup,
} from "./DailyReports.styles";

type StatusFilter = "all" | "present" | "departed" | "absent";

export const DailyReportsIntegration = () => (
  <CanAccess permission="daily_reports_view">
    <DailyReportsContent />
  </CanAccess>
);

function DailyReportsContent() {
  const theme = useTheme();
  const { authUser } = useAuthentication();

  const [selectedReportId, setSelectedReportId] = useState<string>();
  const [date, setDate] = useState(() =>
    dayjs(moment().tz("America/Lima").format("YYYY-MM-DD"))
  );
  const [result, setResult] = useState<DailyReportResult | null>(null);
  const [verifiedKey, setVerifiedKey] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingReport, setEditingReport] = useState<DailyReport>();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [search, setSearch] = useState("");

  const requestId = useRef(0);

  const reportsQuery = useMemo(
    () => dailyReportsRef.where("isDeleted", "==", false),
    []
  );

  const [reportsData = [], reportsLoading, reportsError] =
    useCollectionData(reportsQuery);

  const [usersData = [], usersLoading, usersError] =
    useCollectionData(usersRef);

  const dailyReports = reportsData as DailyReport[];
  const users = usersData as User[];

  const selectedReport = dailyReports.find(
    (report) => report.id === selectedReportId
  );

  const verificationKey = selectedReport
    ? JSON.stringify([
        selectedReport.id,
        date.format("YYYY-MM-DD"),
        [...new Set(selectedReport.userIds)].sort(),
      ])
    : "";

  const currentResult = verifiedKey === verificationKey ? result : null;

  const members = useMemo<DailyReportAttendance[]>(() => {
    if (!selectedReport) return [];

    const usersMap = new Map(users.map((user) => [user.id, user]));

    return [...new Set(selectedReport.userIds)].map((userId) => ({
      userId,
      user: usersMap.get(userId) || null,
      status: "absent",
      assistance: null,
    }));
  }, [selectedReport, users]);

  const tableUsers = useMemo(() => {
    let data = currentResult?.users || members;

    if (currentResult && statusFilter !== "all") {
      data = data.filter((user) => user.status === statusFilter);
    }

    if (search.trim()) {
      const term = search.trim().toLowerCase();

      data = data.filter(
        (record) =>
          getUserFullName(record.user).toLowerCase().includes(term) ||
          record.user?.document?.number?.includes(term)
      );
    }

    return data;
  }, [currentResult, members, statusFilter, search]);

  const resetVerification = () => {
    requestId.current += 1;
    setResult(null);
    setVerifiedKey("");
    setVerifying(false);
    setStatusFilter("all");
  };

  const handleSelectReport = (id: string | undefined) => {
    setSelectedReportId(id);
    resetVerification();
  };

  const handleVerify = async () => {
    if (!selectedReport || !authUser?.id || verifying) return;

    const currentRequest = ++requestId.current;
    const key = verificationKey;

    setVerifying(true);
    setResult(null);
    setVerifiedKey("");
    setStatusFilter("all");

    try {
      const verification = await verifyDailyReport(
        selectedReport,
        date.format("YYYY-MM-DD"),
        users
      );

      if (currentRequest !== requestId.current) return;

      setResult(verification);
      setVerifiedKey(key);
      message.success("Asistencias verificadas correctamente.");
    } catch (error) {
      if (currentRequest !== requestId.current) return;

      console.error(error);
      message.error("No se pudieron verificar las asistencias.");
    } finally {
      if (currentRequest === requestId.current) {
        setVerifying(false);
      }
    }
  };

  const handleOpenForm = (report?: DailyReport) => {
    setEditingReport(report);
    setModalOpen(true);
  };

  const handleCloseForm = () => {
    if (saving) return;

    setModalOpen(false);
    setEditingReport(undefined);
  };

  const handleSubmit = async (values: DailyReportFormData) => {
    if (!authUser?.id || saving) return;

    setSaving(true);

    try {
      const now = Timestamp.now();

      const data = {
        name: values.name.trim(),
        userIds: [...new Set(values.userIds)],
        updateAt: now,
        updateBy: authUser.id,
      };

      if (editingReport) {
        await updateDailyReport(editingReport.id, data);

        if (editingReport.id === selectedReportId) {
          resetVerification();
        }

        message.success("Parte diario actualizado correctamente.");
      } else {
        const id = getDailyReportId();

        await addDailyReport({
          ...data,
          id,
          createAt: now,
          isDeleted: false,
        });

        setSelectedReportId(id);
        resetVerification();

        message.success("Parte diario creado correctamente.");
      }

      setModalOpen(false);
      setEditingReport(undefined);
    } catch (error) {
      console.error(error);
      message.error("No se pudo guardar el parte diario.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    if (!selectedReport || !authUser?.id) return;

    const report = selectedReport;
    const userId = authUser.id;

    Modal.confirm({
      title: "Eliminar parte diario",
      content: `¿Estás seguro de eliminar "${report.name}"? Las asistencias registradas no se eliminarán.`,
      okText: "Eliminar",
      cancelText: "Cancelar",
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await deleteDailyReport(report.id, {
            updateAt: Timestamp.now(),
            updateBy: userId,
          });

          setSelectedReportId(undefined);
          resetVerification();

          message.success("Parte diario eliminado correctamente.");
        } catch (error) {
          console.error(error);
          message.error("No se pudo eliminar el parte diario.");
          throw error;
        }
      },
    });
  };

  const summaryCards = [
    {
      key: "all" as const,
      label: "Total personal",
      value: members.length,
      color: theme.colors.info,
      icon: IconUsers,
    },
    {
      key: "present" as const,
      label: "Presentes",
      value: currentResult?.present ?? "-",
      color: theme.colors.success,
      icon: IconUserCheck,
    },
    {
      key: "departed" as const,
      label: "Ya salieron",
      value: currentResult?.departed ?? "-",
      color: "#D97706",
      icon: IconLogout,
    },
    {
      key: "absent" as const,
      label: "Ausentes",
      value: currentResult?.absent ?? "-",
      color: theme.colors.error,
      icon: IconUserX,
    },
  ];

  if (reportsError || usersError) {
    return (
      <CenterBox>
        <Col xs={24} md={12}>
          <Alert
            type="error"
            message="Error de conexión"
            description="No se pudieron cargar los partes diarios o los usuarios."
            showIcon
          />
        </Col>
      </CenterBox>
    );
  }

  return (
    <Row gutter={[16, 16]}>
      <Col span={24}>
        <HeaderBar>
          <TitleGroup>
            <PageTitle level={2}>
              Partes diarios ({dailyReports.length})
            </PageTitle>
            <Subtitle>
              Control y verificación de asistencia del personal
            </Subtitle>
          </TitleGroup>

          <CanAccess permission="daily_reports_create">
            <Button
              type="primary"
              size="large"
              icon={<IconPlus size={18} />}
              disabled={usersLoading || reportsLoading}
              onClick={() => handleOpenForm()}
            >
              Nuevo parte diario
            </Button>
          </CanAccess>
        </HeaderBar>
      </Col>

      <Col span={24}>
        <SectionCard>
          <Row gutter={[16, 16]}>
            <Col xs={24} md={12} lg={10}>
              <FieldGroup>
                <FieldLabel>Parte diario</FieldLabel>
                <Select
                  size="large"
                  placeholder="Seleccionar parte diario"
                  value={selectedReportId}
                  loading={reportsLoading}
                  onChange={handleSelectReport}
                  allowClear
                  showSearch
                  optionFilterProp="label"
                  options={dailyReports.map((report) => ({
                    value: report.id,
                    label: report.name,
                  }))}
                  style={{ width: "100%" }}
                />
              </FieldGroup>
            </Col>

            <Col xs={24} md={12} lg={6}>
              <FieldGroup>
                <FieldLabel>Fecha de consulta</FieldLabel>
                <DatePicker
                  size="large"
                  value={date}
                  format="DD/MM/YYYY"
                  allowClear={false}
                  disabledDate={(current) =>
                    current.format("YYYY-MM-DD") >
                    moment().tz("America/Lima").format("YYYY-MM-DD")
                  }
                  onChange={(value) => {
                    if (!value) return;
                    setDate(value);
                    resetVerification();
                  }}
                  style={{ width: "100%" }}
                />
              </FieldGroup>
            </Col>

            <Col span={24}>
              <ActionsGroup>
                <Button
                  type="primary"
                  size="large"
                  icon={<IconClipboardCheck size={18} />}
                  loading={verifying}
                  disabled={!selectedReport || usersLoading || saving}
                  onClick={handleVerify}
                  style={{ backgroundColor: theme.colors.info }}
                >
                  Verificar asistencias
                </Button>

                <CanAccess permission="daily_reports_edit">
                  <Button
                    size="large"
                    icon={<IconUserEdit size={18} />}
                    disabled={!selectedReport || usersLoading || verifying}
                    onClick={() => handleOpenForm(selectedReport)}
                  >
                    Gestionar integrantes
                  </Button>
                </CanAccess>

                <CanAccess permission="daily_reports_delete">
                  <Button
                    danger
                    size="large"
                    icon={<IconTrash size={18} />}
                    disabled={!selectedReport || verifying || saving}
                    onClick={handleDelete}
                  >
                    Eliminar
                  </Button>
                </CanAccess>
              </ActionsGroup>
            </Col>
          </Row>
        </SectionCard>
      </Col>

      {selectedReport ? (
        <>
          {summaryCards.map((card) => (
            <Col xs={24} sm={12} lg={6} key={card.key}>
              <SummaryCard
                type="button"
                $active={statusFilter === card.key}
                $color={card.color}
                aria-pressed={statusFilter === card.key}
                onClick={() => {
                  if (card.key === "all" || currentResult) {
                    setStatusFilter(card.key);
                  }
                }}
              >
                <SummaryIcon $color={card.color}>
                  <card.icon size={25} stroke={1.8} />
                </SummaryIcon>

                <SummaryContent>
                  <SummaryLabel>{card.label}</SummaryLabel>
                  <SummaryValue $color={card.color}>{card.value}</SummaryValue>
                </SummaryContent>
              </SummaryCard>
            </Col>
          ))}

          {currentResult && (
            <Col span={24}>
              <SectionCard>
                <FieldGroup>
                  <FieldLabel>Porcentaje de asistencia</FieldLabel>
                  <Progress
                    percent={Number(
                      currentResult.attendancePercentage.toFixed(1)
                    )}
                    strokeColor={theme.colors.success}
                    status="normal"
                  />
                </FieldGroup>
              </SectionCard>
            </Col>
          )}

          {!currentResult && !verifying && (
            <Col span={24}>
              <Alert
                type="info"
                showIcon
                message="Parte diario pendiente de verificación"
                description="Presiona Verificar asistencias para conocer quiénes están presentes y quiénes no han registrado su entrada."
              />
            </Col>
          )}

          <Col span={24}>
            <SectionCard>
              <TableHeader>
                <Title level={4} style={{ margin: 0 }}>
                  {currentResult && statusFilter === "present"
                    ? "Personal presente"
                    : currentResult && statusFilter === "departed"
                      ? "Personal que ya salió"
                      : currentResult && statusFilter === "absent"
                        ? "Personal ausente"
                        : "Integrantes del parte"}{" "}
                  ({tableUsers.length})
                </Title>

                <Input.Search
                  placeholder="Buscar trabajador..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  allowClear
                  style={{ width: 260, maxWidth: "100%" }}
                />
              </TableHeader>

              <DailyReportsTable
                users={tableUsers}
                verified={!!currentResult}
                loading={verifying || usersLoading}
              />
            </SectionCard>
          </Col>
        </>
      ) : (
        <Col span={24}>
          <SectionCard>
            <CenterBox>
              <Spin spinning={reportsLoading || usersLoading}>
                <Empty description="Selecciona o crea un parte diario para comenzar." />
              </Spin>
            </CenterBox>
          </SectionCard>
        </Col>
      )}

      <Modal
        open={modalOpen}
        title={editingReport ? "Editar parte diario" : "Nuevo parte diario"}
        onCancel={handleCloseForm}
        footer={null}
        width={560}
        closable={!saving}
        maskClosable={!saving}
        keyboard={!saving}
      >
        {modalOpen && (
          <DailyReportsForm
            key={editingReport?.id || "new"}
            dailyReport={editingReport}
            users={users}
            loading={saving}
            onSubmit={handleSubmit}
            onCancel={handleCloseForm}
          />
        )}
      </Modal>
    </Row>
  );
}
