import { useEffect, useState } from "react";
import { yupResolver } from "@hookform/resolvers/yup";
import { capitalize } from "lodash";
import { Controller, useForm } from "react-hook-form";
import { useNavigate, useParams } from "react-router-dom";
import styled, { css } from "styled-components";
import * as yup from "yup";
import {
  Button,
  Col,
  ComponentContainer,
  Form,
  Input,
  Row,
  Select,
  Title,
  Upload,
  useNotification,
} from "../../../components";
import {
  addCommission,
  type CommissionVoucher,
  fetchCommission,
  getCommissionId,
  updateCommission,
} from "../../../firebase/collections";
import { useDefaultFirestoreProps, useFormUtils } from "../../../hooks";
import { useAuthentication } from "../../../providers";

const VOUCHER_TYPES = [
  { label: "Boleta de Venta", value: "boleta" },
  { label: "Nota de Venta", value: "nota_venta" },
];

const commissionSchema = yup.object({
  voucherType: yup
    .string()
    .oneOf(["boleta", "nota_venta"])
    .required("Selecciona el tipo de comprobante"),
  serialNumber: yup
    .string()
    .trim()
    .required("El número de serie es obligatorio"),
  voucherImage: yup
    .mixed()
    .nullable()
    .required("La foto del comprobante es obligatoria"),
  saleAmount: yup
    .number()
    .transform((val, orig) => (orig === "" ? undefined : val))
    .min(0, "El monto no puede ser negativo")
    .optional(),
  notes: yup.string().optional(),
});

export function CommissionIntegration() {
  const navigate = useNavigate();
  const { commissionId } = useParams();
  const { authUser } = useAuthentication();
  const { notification } = useNotification();
  const { assignCreateProps, assignUpdateProps } = useDefaultFirestoreProps();

  const [commission, setCommission] =
    useState<Partial<CommissionVoucher> | null>(null);
  const [loading, setLoading] = useState(false);

  const isNew = commissionId === "new";
  const onGoBack = () => navigate(-1);

  useEffect(() => {
    if (isNew) {
      setCommission({
        id: getCommissionId(),
        voucherType: "boleta",
        serialNumber: "",
        voucherImage: null,
        notes: "",
        status: "pending",
      });
      return;
    }

    (async () => {
      try {
        if (!commissionId) return navigate(-1);
        const data = await fetchCommission(commissionId);
        if (!data) return navigate(-1);
        setCommission(data);
      } catch (error) {
        console.error("Error obteniendo la comisión:", error);
        navigate(-1);
      }
    })();
  }, [commissionId, isNew, navigate]);

  const onSubmit = async (formData: any) => {
    try {
      setLoading(true);

      const userFullName = [
        authUser?.firstName,
        authUser?.paternalSurname,
        authUser?.maternalSurname,
      ]
        .filter(Boolean)
        .map((part) => capitalize(part))
        .join(" ");

      const payload: Partial<CommissionVoucher> = {
        ...commission,
        voucherType: formData.voucherType,
        serialNumber: formData.serialNumber.trim().toUpperCase(),
        voucherImage: formData.voucherImage,
        ...(formData.saleAmount !== undefined
          ? { saleAmount: Number(formData.saleAmount) }
          : {}),
        notes: formData.notes?.trim() || "",
        ...(isNew
          ? {
              userId: authUser?.id || "",
              userFullName: userFullName || authUser?.email || "Usuario",
              userEmail: authUser?.email || "",
              status: "pending",
            }
          : {}),
      };

      if (isNew) {
        await addCommission(assignCreateProps(payload));
        notification({
          type: "success",
          title: "¡Comprobante registrado!",
          description: "Tu solicitud de comisión quedó registrada.",
        });
      } else {
        await updateCommission(
          commissionId as string,
          assignUpdateProps(payload)
        );
        notification({
          type: "success",
          title: "¡Registro actualizado!",
        });
      }

      navigate("/commissions");
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <CommissionForm
      commission={commission}
      loading={loading}
      isNew={isNew}
      onSubmit={onSubmit}
      onGoBack={onGoBack}
    />
  );
}

const CommissionForm = ({
  commission,
  loading,
  isNew,
  onSubmit,
  onGoBack,
}: any) => {
  const {
    formState: { errors },
    handleSubmit,
    control,
    reset,
  } = useForm({
    resolver: yupResolver(commissionSchema),
  });

  const { required, error } = useFormUtils({
    errors,
    schema: commissionSchema,
  });

  useEffect(() => {
    if (commission) {
      reset({
        voucherType: commission.voucherType || "boleta",
        serialNumber: commission.serialNumber || "",
        voucherImage: commission.voucherImage || null,
        saleAmount: commission.saleAmount ?? "",
        notes: commission.notes || "",
      });
    }
  }, [commission, reset]);

  return (
    <Row gutter={[16, 16]}>
      <Col span={24}>
        <ResponsivePageTitle level={2}>
          {isNew ? "Registrar" : "Editar"} Comisión
        </ResponsivePageTitle>
      </Col>

      <Col span={24}>
        <Form onSubmit={handleSubmit(onSubmit)}>
          <Row gutter={[16, 16]}>
            <Col span={24}>
              <ComponentContainer.group label="Datos del Comprobante">
                <Row gutter={[16, 16]}>
                  <Col xs={24} md={8}>
                    <Controller
                      name="voucherType"
                      control={control}
                      render={({ field: { onChange, value, name } }) => (
                        <Select
                          label="Tipo de comprobante"
                          name={name}
                          value={value}
                          options={VOUCHER_TYPES}
                          onChange={onChange}
                          error={error(name)}
                          required={required(name)}
                        />
                      )}
                    />
                  </Col>

                  <Col xs={24} md={8}>
                    <Controller
                      name="serialNumber"
                      control={control}
                      render={({ field: { onChange, value, name } }) => (
                        <Input
                          label="Número de serie / correlativo"
                          name={name}
                          value={value}
                          onChange={onChange}
                          error={error(name)}
                          required={required(name)}
                        />
                      )}
                    />
                  </Col>

                  <Col xs={24} md={8}>
                    <Controller
                      name="saleAmount"
                      control={control}
                      render={({ field: { onChange, value, name } }) => (
                        <Input
                          label="Monto de venta (S/) (Opcional)"
                          type="number"
                          step="0.01"
                          name={name}
                          value={value ?? ""}
                          onChange={(e) => onChange(e.target.value)}
                          error={error(name)}
                          required={required(name)}
                        />
                      )}
                    />
                  </Col>

                  <Col span={24}>
                    <Controller
                      name="voucherImage"
                      control={control}
                      render={({ field: { onChange, value, name } }) => (
                        <Upload
                          isImage
                          label="Foto de la boleta o nota de venta"
                          accept="image/*"
                          buttonText="Subir foto del comprobante"
                          value={value}
                          name={name}
                          filePath={`commissions/${commission?.id}`}
                          fileName="voucher"
                          onChange={(file) => onChange(file)}
                          required={required(name)}
                          error={error(name)}
                        />
                      )}
                    />
                  </Col>

                  <Col span={24}>
                    <Controller
                      name="notes"
                      control={control}
                      render={({ field: { onChange, value, name } }) => (
                        <Input
                          label="Observación / Cliente (Opcional)"
                          name={name}
                          value={value}
                          onChange={onChange}
                          error={error(name)}
                          required={required(name)}
                        />
                      )}
                    />
                  </Col>
                </Row>
              </ComponentContainer.group>
            </Col>

            <Col span={24}>
              <Row justify="end" gutter={[12, 12]}>
                <Col xs={24} sm={6} md={4}>
                  <Button
                    type="default"
                    size="large"
                    block
                    onClick={onGoBack}
                    disabled={loading}
                  >
                    Cancelar
                  </Button>
                </Col>
                <Col xs={24} sm={6} md={4}>
                  <Button
                    type="primary"
                    size="large"
                    block
                    htmlType="submit"
                    loading={loading}
                  >
                    {isNew ? "Registrar" : "Guardar"}
                  </Button>
                </Col>
              </Row>
            </Col>
          </Row>
        </Form>
      </Col>
    </Row>
  );
};

const ResponsivePageTitle = styled(Title)`
  ${({ theme }) => css`
    margin: 0 !important;
    font-size: clamp(1.35rem, 2.5vw, 1.85rem) !important;
    font-weight: ${theme.font_weight.semibold} !important;
    line-height: 1.25 !important;
    color: ${theme.colors.fontPrimary} !important;
  `}
`;
