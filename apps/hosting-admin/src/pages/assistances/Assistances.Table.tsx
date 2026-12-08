import { useEffect, useMemo } from "react";
import { IconCheck, IconToolsKitchen2, IconX } from "@tabler/icons-react";
import type { ColumnsType } from "antd/es/table";
import dayjs from "dayjs";
import { capitalize, orderBy } from "lodash";
import { CanAccess, IconAction, Table, Tag } from "../../components";
import type { Assistance } from "../../globalTypes.ts";
import { theme } from "../../styles";
import { useUpdateMinutesWorked } from "./_utils";

interface AssistancesTableProps {
  assistancesLoading: boolean;
  assistances: Assistance[];
  onShowSubmitOrderLunch: (assistance: Assistance) => void;
  canApproveLunch: boolean;
}

const WORKPLACE_LABELS: Record<string, string> = {
  "kiwi-workshop": "Tienda Kiwi",
  "servitec-study": "Estudio Servitec",
};

export const AssistancesTable = ({
  assistances,
  onShowSubmitOrderLunch,
  assistancesLoading,
  canApproveLunch,
}: AssistancesTableProps) => {
  const { updateMinutesWorked } = useUpdateMinutesWorked();

  useEffect(() => {
    assistances?.forEach((assistance: Assistance) => {
      const hasEntry = assistance?.entry?.date;
      const hasOutlet = assistance?.outlet?.date;

      if (hasEntry && hasOutlet) {
        const start = dayjs(assistance.entry.date, "DD-MM-YYYY HH:mm");
        const end = dayjs(assistance.outlet.date, "DD-MM-YYYY HH:mm");
        const newMinutes = end.diff(start, "minute");

        if (assistance.minutesWorked !== newMinutes) {
          updateMinutesWorked(assistance);
        }
      }
    });
  }, [assistances, updateMinutesWorked]);

  const columns = useMemo<ColumnsType<Assistance>>(
    () => [
      {
        key: "createAt",
        dataIndex: "createAt",
        title: "Fecha de Creación",
        align: "center",
        width: 120,
        render: (_, assistance) =>
          assistance.createAt?.toDate
            ? dayjs(assistance.createAt.toDate()).format("DD/MM/YYYY")
            : "-",
      },
      {
        key: "fullName",
        dataIndex: "fullName",
        title: "Nombres y Apellidos",
        align: "center",
        width: 160,
        render: (_, assistance) => {
          const firstName = assistance.user?.firstName?.split(" ")[0] || "";
          const paternalSurname = assistance.user?.paternalSurname || "";
          const formatted =
            `${capitalize(firstName)} ${capitalize(paternalSurname)}`.trim();
          return <strong>{formatted || "-"}</strong>;
        },
      },
      {
        key: "workPlace",
        dataIndex: "workPlace",
        title: "Lugar de Trabajo",
        align: "center",
        width: 140,
        render: (_, assistance) =>
          (assistance.workPlace && WORKPLACE_LABELS[assistance.workPlace]) ||
          assistance.workPlace ||
          "Estudio Servitec",
      },
      {
        key: "orderLunch",
        dataIndex: "orderLunch",
        title: "¿Pidió Almuerzo?",
        align: "center",
        width: 120,
        render: (_, assistance) => {
          const hasValue =
            assistance.orderLunch === true || assistance.orderLunch === false;

          return (
            <CanAccess permission="assist_manage_lunch">
              <span
                style={{
                  display: "inline-flex",
                  justifyContent: "center",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                {canApproveLunch && (
                  <IconAction
                    tooltipTitle="Calificar almuerzo"
                    icon={<IconToolsKitchen2 size={17} stroke={1.85} />}
                    iconStyles={{
                      color: () => theme.colors.info,
                    }}
                    onClick={() => onShowSubmitOrderLunch(assistance)}
                  />
                )}

                {hasValue && (
                  <IconAction
                    tooltipTitle={
                      assistance.orderLunch ? "Sí pidió" : "No pidió"
                    }
                    icon={
                      assistance.orderLunch ? (
                        <IconCheck size={17} stroke={2.1} />
                      ) : (
                        <IconX size={17} stroke={2.1} />
                      )
                    }
                    iconStyles={{
                      color: () =>
                        assistance.orderLunch
                          ? theme.colors.success
                          : theme.colors.error,
                    }}
                    onClick={() => {}}
                  />
                )}
              </span>
            </CanAccess>
          );
        },
      },
      {
        key: "entry",
        dataIndex: "entry",
        title: "Hora entrada",
        align: "center",
        width: 165,
        render: (_, assistance) =>
          assistance?.entry?.date ? (
            <Tag color="green">
              {dayjs(assistance.entry.date, "DD-MM-YYYY HH:mm").format(
                "DD/MM/YYYY HH:mm A"
              )}
            </Tag>
          ) : (
            "-"
          ),
      },
      {
        key: "outlet",
        dataIndex: "outlet",
        title: "Hora salida",
        align: "center",
        width: 165,
        render: (_, assistance) =>
          assistance?.outlet?.date ? (
            <Tag color="red">
              {dayjs(assistance.outlet.date, "DD-MM-YYYY HH:mm").format(
                "DD/MM/YYYY HH:mm A"
              )}
            </Tag>
          ) : (
            "-"
          ),
      },
      {
        key: "hoursWorked",
        dataIndex: "hoursWorked",
        title: "Horas trabajadas",
        align: "center",
        width: 140,
        render: (_, assistance) => {
          if (assistance.minutesWorked == null) return "-";

          const hours = Math.floor(assistance.minutesWorked / 60);
          const minutes = assistance.minutesWorked % 60;

          return (
            <Tag color="blue">
              {hours > 0 ? `${hours}h ` : ""}
              {minutes} min
            </Tag>
          );
        },
      },
      {
        key: "minutesWorked",
        dataIndex: "minutesWorked",
        title: "Minutos trabajados",
        align: "center",
        width: 130,
        render: (_, assistance) =>
          assistance.minutesWorked != null ? (
            <Tag color="purple">{assistance.minutesWorked} min</Tag>
          ) : (
            "-"
          ),
      },
    ],
    [canApproveLunch, onShowSubmitOrderLunch]
  );

  const dataSource = useMemo<Assistance[]>(
    () =>
      orderBy(
        assistances,
        (a) =>
          a.createAt?.toDate
            ? a.createAt.toDate().getTime()
            : dayjs(a.createAtString, "DD-MM-YYYY HH:mm").valueOf(),
        "desc"
      ),
    [assistances]
  );

  return (
    <Table
      rowKey="id"
      loading={assistancesLoading}
      dataSource={dataSource}
      columns={columns}
      size="small"
      scroll={{ x: 1150 }}
    />
  );
};
