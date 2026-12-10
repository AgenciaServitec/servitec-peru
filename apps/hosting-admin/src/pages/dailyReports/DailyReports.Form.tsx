import { useMemo } from "react";
import { Form, Input } from "antd";
import { Button, Col, Row, Select } from "../../components";
import type {
  DailyReport,
  DailyReportFormData,
  User,
} from "../../globalTypes.ts";
import { getUserFullName } from "./_utils";

interface DailyReportsFormProps {
  dailyReport?: DailyReport;
  users: User[];
  loading: boolean;
  onSubmit: (values: DailyReportFormData) => Promise<void>;
  onCancel: () => void;
}

export const DailyReportsForm = ({
  dailyReport,
  users,
  loading,
  onSubmit,
  onCancel,
}: DailyReportsFormProps) => {
  const [form] = Form.useForm<DailyReportFormData>();

  const userOptions = useMemo(() => {
    const selectedIds = new Set(dailyReport?.userIds || []);

    const options = users
      .filter((user) => !user.isDeleted || selectedIds.has(user.id))
      .map((user) => ({
        value: user.id,
        label: `${getUserFullName(user)}${user.isDeleted ? " (Inactivo)" : ""}`,
      }));

    const existingIds = new Set(options.map((option) => option.value));

    for (const id of selectedIds) {
      if (!existingIds.has(id)) {
        options.push({
          value: id,
          label: `Usuario no disponible (${id})`,
        });
      }
    }

    return options.sort((a, b) => a.label.localeCompare(b.label));
  }, [users, dailyReport]);

  return (
    <Form<DailyReportFormData>
      form={form}
      layout="vertical"
      initialValues={{
        name: dailyReport?.name || "",
        userIds: dailyReport?.userIds || [],
      }}
      onFinish={onSubmit}
    >
      <Row gutter={[16, 8]}>
        <Col span={24}>
          <Form.Item
            label="Nombre del parte diario"
            name="name"
            rules={[
              {
                required: true,
                whitespace: true,
                message: "Ingresa el nombre del parte diario.",
              },
              { max: 100, message: "El nombre es demasiado largo." },
            ]}
          >
            <Input
              placeholder="Ej. Estudio Servitec"
              size="large"
              maxLength={100}
            />
          </Form.Item>
        </Col>

        <Col span={24}>
          <Form.Item
            label="Integrantes"
            name="userIds"
            rules={[
              {
                required: true,
                type: "array",
                min: 1,
                message: "Selecciona al menos un trabajador.",
              },
            ]}
          >
            <Select
              mode="multiple"
              size="large"
              placeholder="Buscar y seleccionar trabajadores"
              options={userOptions}
              optionFilterProp="label"
              showSearch
              allowClear
              maxTagCount="responsive"
              style={{ width: "100%" }}
            />
          </Form.Item>
        </Col>

        <Col span={24}>
          <Row justify="end" gutter={[8, 8]}>
            <Col>
              <Button onClick={onCancel} disabled={loading}>
                Cancelar
              </Button>
            </Col>

            <Col>
              <Button type="primary" htmlType="submit" loading={loading}>
                {dailyReport ? "Guardar cambios" : "Crear parte diario"}
              </Button>
            </Col>
          </Row>
        </Col>
      </Row>
    </Form>
  );
};
