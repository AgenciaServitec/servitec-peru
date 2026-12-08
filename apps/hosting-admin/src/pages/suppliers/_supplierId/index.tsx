import { useEffect, useState } from "react";
import { yupResolver } from "@hookform/resolvers/yup";
import { Spin } from "antd";
import { capitalize } from "lodash";
import { Controller, useForm } from "react-hook-form";
import { useNavigate, useParams } from "react-router-dom";
import styled, { css } from "styled-components";
import * as yup from "yup";
import { useApiDataByDniOrRucGet } from "../../../api";
import {
  Button,
  Col,
  ComponentContainer,
  Form,
  Input,
  Row,
  Select,
  Title,
} from "../../../components";
import { SpecialtyOptions } from "../../../data-list";
import {
  addSupplier,
  fetchSupplier,
  getSupplierId,
  updateSupplier,
} from "../../../firebase/collections";
import { useDefaultFirestoreProps, useFormUtils } from "../../../hooks";

const supplierSchema = yup.object({
  company: yup.object({
    ruc: yup.string(),
    legalName: yup.string(),
    address: yup.string(),
    district: yup.string(),
  }),
  document: yup
    .object({
      type: yup.string().default("dni"),
      number: yup.string(),
    })
    .optional(),
  fullName: yup.string(),
  email: yup.string().email("Correo electrónico inválido").optional(),
  phone: yup
    .object({
      type: yup.string().default("mobile"),
      number: yup.string().optional(),
    })
    .optional(),
  whatsapp: yup
    .object({
      number: yup.string().optional(),
    })
    .optional(),
  specialties: yup.array().of(yup.string()).default([]),
});

type SupplierFormValues = yup.InferType<typeof supplierSchema>;

export function SupplierIntegration() {
  const navigate = useNavigate();
  const { supplierId } = useParams();
  const { assignCreateProps, assignUpdateProps } = useDefaultFirestoreProps();

  const [documentType, setDocumentType] = useState<"ruc" | "dni">("ruc");
  const [supplier, setSupplier] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const { getDataByDniOrRuc, getDataByDniOrRucLoading } =
    useApiDataByDniOrRucGet(documentType);

  const isNew = supplierId === "new";
  const onGoBack = () => navigate(-1);

  useEffect(() => {
    if (isNew) {
      setSupplier({
        id: getSupplierId(),
        fullName: "",
        email: "",
        phone: {
          type: "mobile",
          prefix: "+51",
          number: "",
        },
        whatsapp: {
          prefix: "+51",
          number: "",
        },
        document: {
          type: "dni",
          number: "",
        },
        company: {
          ruc: "",
          legalName: "",
          address: "",
          district: "",
        },
        specialties: [],
        status: "active",
      });
      return;
    }

    (async () => {
      try {
        if (!supplierId) return navigate(-1);
        const _supplier = await fetchSupplier(supplierId);
        if (!_supplier) {
          navigate(-1);
          return;
        }
        setSupplier(_supplier);
      } catch (error) {
        console.error("Error obteniendo proveedor:", error);
        navigate(-1);
      }
    })();
  }, [supplierId, isNew, navigate]);

  const mapSupplier = (formData: SupplierFormValues) => ({
    ...supplier,
    fullName: formData.fullName?.trim() || "",
    email: formData.email?.trim() || "",
    phone: {
      type: formData.phone?.type || "mobile",
      prefix: "+51",
      number: formData.phone?.number?.trim() || "",
    },
    whatsapp: {
      prefix: "+51",
      number: formData.whatsapp?.number?.trim() || "",
    },
    document: {
      type: formData.document?.type || "dni",
      number: formData.document?.number?.trim() || "",
    },
    company: {
      ruc: formData.company?.ruc?.trim() || "",
      legalName: formData.company?.legalName?.trim() || "",
      address: formData.company?.address?.trim() || "",
      district: formData.company?.district?.trim() || "",
    },
    specialties: (formData.specialties || []).filter(Boolean),
  });

  const onSubmit = async (formData: SupplierFormValues) => {
    try {
      setLoading(true);

      if (isNew) {
        await addSupplier(assignCreateProps(mapSupplier(formData)));
      } else {
        await updateSupplier(
          supplierId as string,
          assignUpdateProps(mapSupplier(formData))
        );
      }

      navigate("/suppliers");
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SupplierForm
      supplier={supplier}
      loading={loading}
      isNew={isNew}
      onSubmit={onSubmit}
      onGoBack={onGoBack}
      documentType={documentType}
      setDocumentType={setDocumentType}
      getDataByDniOrRuc={getDataByDniOrRuc}
      getDataByDniOrRucLoading={getDataByDniOrRucLoading}
    />
  );
}

interface SupplierFormProps {
  supplier: any;
  loading: boolean;
  isNew: boolean;
  onSubmit: (formData: SupplierFormValues) => void;
  onGoBack: () => void;
  documentType: "ruc" | "dni";
  setDocumentType: (type: "ruc" | "dni") => void;
  getDataByDniOrRuc: (doc: string) => Promise<any>;
  getDataByDniOrRucLoading: boolean;
}

export const SupplierForm = ({
  supplier,
  loading,
  isNew,
  onSubmit,
  onGoBack,
  documentType,
  setDocumentType,
  getDataByDniOrRuc,
  getDataByDniOrRucLoading,
}: SupplierFormProps) => {
  const {
    formState: { errors },
    handleSubmit,
    control,
    reset,
    watch,
    setValue,
  } = useForm<SupplierFormValues>({
    resolver: yupResolver(supplierSchema),
  });

  const { required, error } = useFormUtils({ errors, schema: supplierSchema });

  const rucValue = watch("company.ruc") || "";
  const dniValue = watch("document.number") || "";

  useEffect(() => {
    if (rucValue.length === 11 && isNew && documentType === "ruc") {
      (async () => {
        try {
          const data = await getDataByDniOrRuc(rucValue);
          if (!data) return;

          setValue("company.legalName", capitalize(data.companyName || ""), {
            shouldValidate: true,
          });
          setValue("company.address", capitalize(data.address || ""), {
            shouldValidate: true,
          });
        } catch (err) {
          console.error("Error consultando RUC:", err);
        }
      })();
    }
  }, [rucValue, isNew, documentType, getDataByDniOrRuc, setValue]);

  useEffect(() => {
    if (dniValue.length === 8 && isNew && documentType === "dni") {
      (async () => {
        try {
          const data = await getDataByDniOrRuc(dniValue);
          if (!data) return;

          const fullNameString = [
            data.firstName,
            data.paternalSurname,
            data.maternalSurname,
          ]
            .filter(Boolean)
            .join(" ");

          setValue("fullName", capitalize(fullNameString), {
            shouldValidate: true,
          });
        } catch (err) {
          console.error("Error consultando DNI:", err);
        }
      })();
    }
  }, [dniValue, isNew, documentType, getDataByDniOrRuc, setValue]);

  useEffect(() => {
    if (!supplier) return;
    reset({
      company: {
        ruc: supplier.company?.ruc || "",
        legalName: supplier.company?.legalName || "",
        address: supplier.company?.address || "",
        district: supplier.company?.district || "",
      },
      document: {
        type: supplier.document?.type || "dni",
        number: supplier.document?.number || "",
      },
      fullName: supplier.fullName || "",
      email: supplier.email || "",
      phone: {
        type: supplier.phone?.type || "mobile",
        number: supplier.phone?.number || "",
      },
      whatsapp: {
        number: supplier.whatsapp?.number || "",
      },
      specialties: supplier.specialties?.length ? supplier.specialties : [],
    });
  }, [supplier, reset]);

  return (
    <Row gutter={[16, 16]}>
      <Col span={24}>
        <ResponsivePageTitle level={2}>
          {isNew ? "Nuevo" : "Editar"} Proveedor
        </ResponsivePageTitle>
      </Col>

      <Col span={24}>
        <Form onSubmit={handleSubmit(onSubmit)}>
          <Row gutter={[16, 16]}>
            <Col span={24}>
              <ComponentContainer.group label="Datos de la Empresa">
                <Row gutter={[16, 16]}>
                  <Col span={24}>
                    <Controller
                      name="company.ruc"
                      control={control}
                      render={({ field: { onChange, value, name } }) => (
                        <Input
                          label="Número de RUC"
                          name={name}
                          value={value}
                          onChange={(e: any) => {
                            setDocumentType("ruc");
                            onChange(e);
                          }}
                          error={error(name)}
                          required={required(name)}
                          maxLength={11}
                          suffix={
                            getDataByDniOrRucLoading &&
                            documentType === "ruc" && <Spin size="small" />
                          }
                        />
                      )}
                    />
                  </Col>

                  <Col span={24}>
                    <Controller
                      name="company.legalName"
                      control={control}
                      render={({ field: { onChange, value, name } }) => (
                        <Input
                          label="Razón Social"
                          name={name}
                          value={value}
                          onChange={onChange}
                          error={error(name)}
                          required={required(name)}
                        />
                      )}
                    />
                  </Col>

                  <Col span={24}>
                    <Controller
                      name="company.address"
                      control={control}
                      render={({ field: { onChange, value, name } }) => (
                        <Input
                          label="Dirección"
                          name={name}
                          value={value}
                          onChange={onChange}
                          error={error(name)}
                          required={required(name)}
                        />
                      )}
                    />
                  </Col>

                  <Col span={24}>
                    <Controller
                      name="company.district"
                      control={control}
                      render={({ field: { onChange, value, name } }) => (
                        <Input
                          label="Distrito"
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
              <ComponentContainer.group label="Datos del Encargado">
                <Row gutter={[16, 16]}>
                  <Col span={24}>
                    <Controller
                      name="document.number"
                      control={control}
                      render={({ field: { onChange, value, name } }) => (
                        <Input
                          label="DNI del Encargado"
                          name={name}
                          value={value}
                          onChange={(e: any) => {
                            setDocumentType("dni");
                            onChange(e);
                          }}
                          error={error(name)}
                          required={required(name)}
                          maxLength={8}
                          suffix={
                            getDataByDniOrRucLoading &&
                            documentType === "dni" && <Spin size="small" />
                          }
                        />
                      )}
                    />
                  </Col>

                  <Col span={24}>
                    <Controller
                      name="fullName"
                      control={control}
                      render={({ field: { onChange, value, name } }) => (
                        <Input
                          label="Nombre Completo"
                          name={name}
                          value={value}
                          onChange={onChange}
                          error={error(name)}
                          required={required(name)}
                        />
                      )}
                    />
                  </Col>

                  <Col span={24}>
                    <Controller
                      name="email"
                      control={control}
                      render={({ field: { onChange, value, name } }) => (
                        <Input
                          label="Correo Electrónico"
                          type="email"
                          name={name}
                          value={value}
                          onChange={onChange}
                          error={error(name)}
                          required={required(name)}
                        />
                      )}
                    />
                  </Col>

                  <Col span={24}>
                    <Controller
                      name="phone.type"
                      control={control}
                      render={({ field: { onChange, value, name } }) => (
                        <Select
                          label="Tipo de Teléfono"
                          name={name}
                          value={value}
                          onChange={onChange}
                          error={error(name)}
                          required={required(name)}
                          options={[
                            { label: "Móvil", value: "mobile" },
                            { label: "Fijo", value: "landline" },
                          ]}
                        />
                      )}
                    />
                  </Col>

                  <Col span={24}>
                    <Controller
                      name="phone.number"
                      control={control}
                      render={({ field: { onChange, value, name } }) => (
                        <Input
                          label="Número de Teléfono"
                          name={name}
                          value={value}
                          onChange={onChange}
                          error={error(name)}
                          required={required(name)}
                        />
                      )}
                    />
                  </Col>

                  <Col span={24}>
                    <Controller
                      name="whatsapp.number"
                      control={control}
                      render={({ field: { onChange, value, name } }) => (
                        <Input
                          label="Número de WhatsApp"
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
              <ComponentContainer.group label="Áreas de Especialidad">
                <Row gutter={[16, 16]}>
                  <Col span={24}>
                    <Controller
                      name="specialties"
                      control={control}
                      render={({ field: { onChange, value, name } }) => (
                        <Select
                          label="Especialidades"
                          name={name}
                          value={value || []}
                          onChange={onChange}
                          error={error(name)}
                          required={required(name)}
                          options={SpecialtyOptions}
                          mode="multiple"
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
                    {isNew ? "Crear" : "Guardar"}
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
