import React, { useEffect, useMemo, useState } from "react";
import { IconCheck, IconClockPlus, IconX } from "@tabler/icons-react";
import type { ColumnsType } from "antd/es/table";
import dayjs, { type Dayjs } from "dayjs";
import { orderBy } from "lodash";
import moment from "moment-timezone";
import styled, { css } from "styled-components";
import { Button, DatePicker, Modal, Table, Tag } from "../../../components";
import { updateAssistance } from "../../../firebase/collections";
import type { Assistance } from "../../../globalTypes.ts";
import { useUpdateMinutesWorked } from "../../assistances/_utils";

interface AssistancesTableProps {
  assistances: Assistance[];
  disablePagination?: boolean;
}

interface TableAssistance extends Assistance {
  key: string;
}

export const AdminAssistancesTable: React.FC<AssistancesTableProps> = ({
  assistances,
  disablePagination = false,
}) => {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<{
    assistance: Assistance;
    type: "entry" | "outlet";
  } | null>(null);
  const [newDate, setNewDate] = useState<Dayjs | null>(null);
  const { updateMinutesWorked } = useUpdateMinutesWorked();

  useEffect(() => {
    assistances?.forEach((assistance: Assistance) => {
      const entryDate = assistance?.entry?.date;
      const outletDate = assistance?.outlet?.date;

      if (entryDate && outletDate) {
        const start = dayjs(entryDate, "DD-MM-YYYY HH:mm");
        const end = dayjs(outletDate, "DD-MM-YYYY HH:mm");
        const newMinutes = end.diff(start, "minute");

        if (assistance.minutesWorked !== newMinutes) {
          updateMinutesWorked(assistance);
        }
      }
    });
  }, [assistances, updateMinutesWorked]);

  const openEditor = (type: "entry" | "outlet", assistance: Assistance) => {
    setSelected({ assistance, type });
    const dateString = assistance[type]?.date;
    const baseDate = dateString
      ? dayjs(dateString, "DD-MM-YYYY HH:mm")
      : dayjs(assistance?.entry.date, "DD-MM-YYYY HH:mm");

    setNewDate(baseDate);
    setOpen(true);
  };

  const handleSave = async () => {
    if (!selected || !newDate) return;
    const { assistance, type } = selected;
    const formatted = newDate.format("DD-MM-YYYY HH:mm");
    const timestamp = moment(formatted, "DD-MM-YYYY HH:mm")
      .tz("America/Lima")
      .toDate();

    await updateAssistance(assistance.id, {
      [type]: {
        date: formatted,
        dateTimestamp: timestamp,
      },
      createAtString: assistance.createAtString,
    });

    setOpen(false);
    setSelected(null);
  };

  const updateOrderLunch = async (assistance: Assistance, value: boolean) => {
    await updateAssistance(assistance.id, {
      orderLunch: value,
    });
  };

  const columns = useMemo<ColumnsType<TableAssistance>>(
    () => [
      {
        title: "Fecha",
        dataIndex: "createAtString",
        key: "createAtString",
        width: 165,
        align: "center",
        render: (createAtString?: string) => createAtString || "-",
      },
      {
        title: "Entrada",
        width: 185,
        align: "center",
        render: (_, assistance) =>
          assistance?.entry ? (
            <ClickableTag
              color="green"
              onClick={() => openEditor("entry", assistance)}
            >
              {dayjs(assistance.entry.date, "DD-MM-YYYY HH:mm").format(
                "DD/MM/YYYY HH:mm A"
              )}
            </ClickableTag>
          ) : (
            "-"
          ),
      },
      {
        title: "Salida",
        width: 185,
        align: "center",
        render: (_, assistance) =>
          assistance?.outlet ? (
            <ClickableTag
              color="red"
              onClick={() => openEditor("outlet", assistance)}
            >
              {dayjs(assistance.outlet.date, "DD-MM-YYYY HH:mm").format(
                "DD/MM/YYYY HH:mm A"
              )}
            </ClickableTag>
          ) : (
            <Button
              size="small"
              icon={<IconClockPlus size={14} stroke={1.75} />}
              onClick={() => openEditor("outlet", assistance)}
            >
              Agregar salida
            </Button>
          ),
      },
      {
        title: "Minutos Trabajados",
        dataIndex: "minutesWorked",
        key: "minutesWorked",
        width: 165,
        align: "center",
        render: (minutesWorked?: number) => minutesWorked ?? "-",
      },
      {
        title: "Lugar de Trabajo",
        dataIndex: "workPlace",
        key: "workPlace",
        width: 165,
        align: "center",
        render: (workPlace?: string) => workPlace || "-",
      },
      {
        title: "Pidió Almuerzo?",
        width: 165,
        align: "center",
        render: (_, assistance) => {
          const val = assistance.orderLunch;

          return (
            <LunchActions>
              <Button
                size="small"
                type={val === true ? "primary" : "default"}
                icon={<IconCheck size={13} stroke={2} />}
                onClick={() => updateOrderLunch(assistance, true)}
              >
                Sí
              </Button>

              <Button
                size="small"
                danger={val === false}
                type={val === false ? "primary" : "default"}
                icon={<IconX size={13} stroke={2} />}
                onClick={() => updateOrderLunch(assistance, false)}
              >
                No
              </Button>
            </LunchActions>
          );
        },
      },
    ],
    []
  );

  const dataSource = useMemo<TableAssistance[]>(
    () =>
      orderBy(assistances, ["createAt"], ["desc"]).map((assistance) => ({
        ...assistance,
        key: assistance.id,
      })),
    [assistances]
  );

  return (
    <>
      <Table
        columns={columns}
        dataSource={dataSource}
        pagination={
          disablePagination
            ? false
            : {
                pageSize: 10,
                showSizeChanger: true,
                showTotal: (total) => `Total: ${total} asistencias`,
              }
        }
        size="small"
        scroll={disablePagination ? { x: "max-content" } : { x: 1100 }}
      />

      <Modal
        open={open}
        onCancel={() => setOpen(false)}
        title={`Editar ${selected?.type === "entry" ? "Entrada" : "Salida"}`}
        footer={[
          <Button key="cancel" onClick={() => setOpen(false)}>
            Cancelar
          </Button>,
          <Button key="save" type="primary" onClick={handleSave}>
            Guardar
          </Button>,
        ]}
      >
        {selected && (
          <ModalDateLabel>
            Fecha:{" "}
            {dayjs(
              selected.assistance[selected.type]?.date ??
                selected.assistance.entry.date,
              "DD-MM-YYYY HH:mm"
            ).format("DD/MM/YYYY")}
          </ModalDateLabel>
        )}

        <DatePicker.TimePicker
          format="HH:mm"
          value={newDate}
          style={{ width: "140px" }}
          onChange={(time) => {
            if (!time || !selected) return;

            const originalDate = dayjs(
              selected.assistance[selected.type]?.date ??
                selected.assistance.entry.date,
              "DD-MM-YYYY HH:mm"
            );

            setNewDate(originalDate.hour(time.hour()).minute(time.minute()));
          }}
        />
      </Modal>
    </>
  );
};

const ClickableTag = styled(Tag)`
  cursor: pointer;
`;

const LunchActions = styled.div`
  display: flex;
  gap: 8px;
  justify-content: center;
`;

const ModalDateLabel = styled.p`
  ${({ theme }) => css`
    margin-bottom: 12px;
    font-size: ${theme.font_sizes.md};
    font-weight: ${theme.font_weight.semibold};
    color: ${theme.colors.fontPrimary};
  `}
`;
