import { useMemo } from "react";
import { IconCheck, IconLogout, IconX } from "@tabler/icons-react";
import type { ColumnsType } from "antd/es/table";
import dayjs from "dayjs";
import { orderBy } from "lodash";
import { Table, Tag } from "../../components";
import type { DailyReportAttendance } from "../../globalTypes.ts";
import { getUserFullName } from "./_utils";

interface DailyReportsTableProps {
  users: DailyReportAttendance[];
  loading: boolean;
  verified: boolean;
}

export const DailyReportsTable = ({
  users,
  loading,
  verified,
}: DailyReportsTableProps) => {
  const columns = useMemo<ColumnsType<DailyReportAttendance>>(
    () => [
      {
        key: "fullName",
        title: "Nombres y Apellidos",
        width: 240,
        render: (_, record) => <strong>{getUserFullName(record.user)}</strong>,
      },
      {
        key: "document",
        title: "Documento",
        align: "center",
        width: 120,
        render: (_, record) => record.user?.document?.number || "-",
      },
      {
        key: "entry",
        title: "Hora de entrada",
        align: "center",
        width: 150,
        render: (_, record) =>
          record.assistance?.entry?.date ? (
            <Tag color="green">
              {dayjs(record.assistance.entry.date, "DD-MM-YYYY HH:mm").format(
                "hh:mm A"
              )}
            </Tag>
          ) : (
            "-"
          ),
      },
      {
        key: "outlet",
        title: "Hora de salida",
        align: "center",
        width: 150,
        render: (_, record) =>
          record.assistance?.outlet?.date ? (
            <Tag color="red">
              {dayjs(record.assistance.outlet.date, "DD-MM-YYYY HH:mm").format(
                "hh:mm A"
              )}
            </Tag>
          ) : (
            "-"
          ),
      },
      {
        key: "status",
        title: "Estado",
        align: "center",
        width: 150,
        render: (_, record) => {
          if (!verified) return <Tag color="default">Sin verificar</Tag>;

          switch (record.status) {
            case "present":
              return (
                <Tag color="green" icon={<IconCheck size={14} />}>
                  Presente
                </Tag>
              );

            case "departed":
              return (
                <Tag color="orange" icon={<IconLogout size={14} />}>
                  Ya salió
                </Tag>
              );

            case "absent":
              return (
                <Tag color="red" icon={<IconX size={14} />}>
                  Ausente
                </Tag>
              );
          }
        },
      },
    ],
    [verified]
  );

  const dataSource = useMemo(
    () =>
      orderBy(users, (user) => getUserFullName(user.user).toLowerCase(), "asc"),
    [users]
  );

  return (
    <Table
      rowKey="userId"
      loading={loading}
      dataSource={dataSource}
      columns={columns}
      size="small"
      scroll={{ x: 810 }}
      pagination={{ pageSize: 10, showSizeChanger: true }}
    />
  );
};
