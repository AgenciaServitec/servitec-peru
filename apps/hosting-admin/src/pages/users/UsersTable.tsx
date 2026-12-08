import React, { useMemo } from "react";
import { IconCalendar, IconEdit, IconTrash } from "@tabler/icons-react";
import { Tag } from "antd";
import type { ColumnsType } from "antd/es/table";
import { capitalize, orderBy } from "lodash";
import { CanAccess, IconAction, Space, Table } from "../../components";
import dayjs from "dayjs";

export interface Phone {
  prefix: string;
  number: string;
}

export interface User {
  key: string;
  id: string;
  email: string;
  firstName: string;
  paternalSurname: string;
  maternalSurname: string;
  document: {
    type: string;
    number: string;
  };
  phone?: Phone;
  secondaryEmail?: string;
  workPlace?: string;
  createAt: string | { toDate: () => Date };
}

interface UsersTableProps {
  users: User[];
  onEditUser: (user: User) => void;
  onRemoveUser: (user: User) => void;
  onViewAssistances: (user: User) => void;
}

export const UsersTable: React.FC<UsersTableProps> = ({
  users,
  onEditUser,
  onRemoveUser,
  onViewAssistances,
}) => {
  const columns = useMemo<ColumnsType<User>>(
    () => [
      {
        title: "Fecha de Creación",
        dataIndex: "createAt",
        key: "createAt",
        width: 40,
        align: "center",
        render: (createAt: User["createAt"]) =>
          dayjs(createAt.toDate()).format("DD/MM/YYYY"),
      },
      {
        title: "Nombres",
        dataIndex: "firstName",
        key: "firstName",
        width: 50,
        render: (firstName: string) => capitalize(firstName || ""),
      },
      {
        title: "Apellido Paterno",
        dataIndex: "paternalSurname",
        key: "paternalSurname",
        width: 50,
        render: (paternalSurname: string) => capitalize(paternalSurname || ""),
      },
      {
        title: "Apellido Materno",
        dataIndex: "maternalSurname",
        key: "maternalSurname",
        width: 50,
        render: (maternalSurname: string) => capitalize(maternalSurname || ""),
      },
      {
        title: "DNI / CE",
        dataIndex: ["document", "number"],
        key: "dniCe",
        width: 40,
        align: "center",
        render: (documentNumber: string) => (
          <Tag color="warning">{documentNumber}</Tag>
        ),
      },
      {
        title: "Email",
        dataIndex: "email",
        key: "email",
        width: 100,
      },
      {
        title: "Acciones",
        key: "actions",
        dataIndex: "actions",
        width: 50,
        align: "center",
        fixed: "right",
        render: (_, user) => (
          <Space size="small">
            <CanAccess permission="users_view_attendance">
              <IconAction
                tooltipTitle="Ver asistencias"
                icon={<IconCalendar />}
                iconStyles={{
                  color: (theme) => theme.colors.info,
                  hoverColor: (theme) => theme.colors.info,
                }}
                onClick={() => onViewAssistances(user)}
              />
            </CanAccess>
            <CanAccess permission="users_edit">
              <IconAction
                tooltipTitle="Editar"
                icon={<IconEdit />}
                onClick={() => onEditUser(user)}
              />
            </CanAccess>
            <CanAccess permission="users_delete">
              <IconAction
                tooltipTitle="Eliminar"
                icon={<IconTrash />}
                iconStyles={{
                  color: (theme) => theme.colors.error,
                  hoverColor: (theme) => theme.colors.error,
                }}
                onClick={() => onRemoveUser(user)}
              />
            </CanAccess>
          </Space>
        ),
      },
    ],
    [onViewAssistances, onEditUser, onRemoveUser]
  );

  const dataSource = useMemo(
    () => orderBy(users, ["createAt"], ["desc"]),
    [users]
  );

  return (
    <Table
      rowKey={(user) => user.key || user.id}
      columns={columns}
      dataSource={dataSource}
      size="small"
      scroll={{ x: 1200 }}
    />
  );
};
