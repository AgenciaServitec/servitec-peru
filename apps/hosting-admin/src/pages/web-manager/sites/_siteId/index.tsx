import { useEffect, useState } from "react";
import { yupResolver } from "@hookform/resolvers/yup";
import { Controller, useForm } from "react-hook-form";
import { useNavigate, useParams } from "react-router-dom";
import styled, { css } from "styled-components";
import * as yup from "yup";
import {
  Button,
  Checkbox,
  Col,
  ComponentContainer,
  Form,
  Input,
  Row,
  Select,
  Spin,
  Title,
  Upload,
  useNotification,
} from "../../../../components";
import {
  addSite,
  fetchSite,
  getSiteId,
  updateSite,
} from "../../../../firebase/collections";
import { useDefaultFirestoreProps, useFormUtils } from "../../../../hooks";

const siteSchema = yup.object({
  name: yup.string().trim().required("El nombre es obligatorio"),
  hostname: yup
    .string()
    .trim()
    .transform((val) =>
      val ? val.replace(/^https?:\/\//i, "").replace(/\/+$/, "") : ""
    )
    .required("El hostname es obligatorio"),
  notifications: yup.object({
    mainReceiver: yup
      .string()
      .trim()
      .email("Email inválido")
      .required("El receptor es obligatorio"),
    bccEmails: yup.string().optional(),
    phone: yup.object({
      number: yup.string().trim().required("El teléfono es obligatorio"),
    }),
  }),
  branding: yup.object({
    primaryColor: yup
      .string()
      .matches(/^#[0-9A-F]{6}$/i, "Debe ser un código HEX válido (ej. #F59E0B)")
      .required("El color primario es obligatorio"),
    textColor: yup
      .string()
      .matches(/^#[0-9A-F]{6}$/i, "Debe ser un código HEX válido (ej. #FFFFFF)")
      .required("El color de texto es obligatorio"),
    logo: yup.mixed().nullable().optional(),
    isotype: yup.mixed().nullable().optional(),
  }),
  businessInfo: yup.object({
    address: yup.string().optional(),
    email: yup.string().email("Correo inválido").optional(),
    socialMedia: yup.object({
      facebook: yup.string().optional(),
      instagram: yup.string().optional(),
      linkedin: yup.string().optional(),
      linkedinType: yup
        .string()
        .oneOf(["personal", "company"])
        .optional()
        .default("company"),
      whatsapp: yup.string().optional(),
    }),
  }),
  customSmtp: yup.boolean().default(false),
  smtpConfig: yup.object().when("customSmtp", {
    is: true,
    then: () =>
      yup.object({
        host: yup
          .string()
          .trim()
          .required("El servidor SMTP (Host) es obligatorio"),
        port: yup
          .number()
          .typeError("El puerto debe ser un número")
          .required("El puerto es obligatorio"),
        user: yup
          .string()
          .trim()
          .required("El usuario o correo es obligatorio"),
        pass: yup.string().required("La contraseña o App Pass es obligatoria"),
      }),
    otherwise: () =>
      yup
        .object({
          host: yup.string().optional(),
          port: yup.mixed().optional(),
          user: yup.string().optional(),
          pass: yup.string().optional(),
        })
        .optional(),
  }),
});

type SiteFormValues = yup.InferType<typeof siteSchema>;

export function SiteIntegration() {
  const navigate = useNavigate();
  const { siteId } = useParams();
  const { assignCreateProps, assignUpdateProps } = useDefaultFirestoreProps();
  const { notification } = useNotification();

  const [site, setSite] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);

  const isNew = siteId === "new";
  const onGoBack = () => navigate(-1);

  useEffect(() => {
    if (isNew) {
      setSite({
        id: getSiteId(),
        name: "",
        hostname: "",
        notifications: {
          mainReceiver: "",
          bccEmails: "",
          phone: {
            prefix: "+51",
            number: "",
          },
        },
        branding: {
          primaryColor: "#2563EB",
          textColor: "#FFFFFF",
          logo: null,
          isotype: null,
        },
        businessInfo: {
          address: "",
          email: "",
          socialMedia: {
            facebook: "",
            instagram: "",
            linkedin: "",
            linkedinType: "company",
            whatsapp: "",
          },
        },
        customSmtp: false,
        smtpConfig: {
          host: "",
          port: "",
          user: "",
          pass: "",
        },
        status: "active",
      });
      return;
    }

    (async () => {
      try {
        setFetching(true);
        if (!siteId) return navigate(-1);
        const _site = await fetchSite(siteId);
        if (!_site) {
          navigate(-1);
          return;
        }
        setSite(_site);
      } catch (error) {
        console.error("Error obteniendo el sitio:", error);
        navigate(-1);
      } finally {
        setFetching(false);
      }
    })();
  }, [siteId, isNew, navigate]);

  const mapSite = (formData: SiteFormValues) => ({
    ...site,
    name: formData.name.trim(),
    hostname: formData.hostname.trim(),
    notifications: {
      mainReceiver: formData.notifications.mainReceiver.trim(),
      bccEmails: formData.notifications.bccEmails?.trim() || "",
      phone: {
        prefix: "+51",
        number: formData.notifications.phone.number.trim(),
      },
    },
    branding: {
      primaryColor: formData.branding.primaryColor.toUpperCase(),
      textColor: formData.branding.textColor.toUpperCase(),
      logo: formData.branding.logo ?? null,
      isotype: formData.branding.isotype ?? null,
    },
    businessInfo: {
      address: formData.businessInfo?.address?.trim() || "",
      email: formData.businessInfo?.email?.trim() || "",
      socialMedia: {
        facebook: formData.businessInfo?.socialMedia?.facebook?.trim() || "",
        instagram: formData.businessInfo?.socialMedia?.instagram?.trim() || "",
        linkedin: formData.businessInfo?.socialMedia?.linkedin?.trim() || "",
        linkedinType:
          formData.businessInfo?.socialMedia?.linkedinType || "company",
        whatsapp: formData.businessInfo?.socialMedia?.whatsapp?.trim() || "",
      },
    },
    customSmtp: Boolean(formData.customSmtp),
    smtpConfig: formData.customSmtp
      ? {
          host: formData.smtpConfig?.host?.trim() || "",
          port: formData.smtpConfig?.port
            ? Number(formData.smtpConfig.port)
            : "",
          user: formData.smtpConfig?.user?.trim() || "",
          pass: formData.smtpConfig?.pass || "",
        }
      : {
          host: "",
          port: "",
          user: "",
          pass: "",
        },
  });

  const onSubmit = async (formData: SiteFormValues) => {
    try {
      setLoading(true);

      if (isNew) {
        await addSite(assignCreateProps(mapSite(formData)));
        notification({
          type: "success",
          title: "¡Sitio creado exitosamente!",
        });
      } else {
        await updateSite(
          siteId as string,
          assignUpdateProps(mapSite(formData))
        );
        notification({
          type: "success",
          title: "¡Cambios guardados exitosamente!",
        });
      }

      navigate("/web-manager/sites");
    } catch (e) {
      console.error(e);
      notification({
        type: "error",
        title: "Error al guardar el sitio",
        description: "Verifica los datos e inténtalo nuevamente.",
      });
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <CenterBox>
        <Spin size="large" />
      </CenterBox>
    );
  }

  return (
    <SiteForm
      site={site}
      loading={loading}
      isNew={isNew}
      onSubmit={onSubmit}
      onGoBack={onGoBack}
    />
  );
}

interface SiteFormProps {
  site: any;
  loading: boolean;
  isNew: boolean;
  onSubmit: (formData: SiteFormValues) => void;
  onGoBack: () => void;
}

export const SiteForm = ({
  site,
  loading,
  isNew,
  onSubmit,
  onGoBack,
}: SiteFormProps) => {
  const {
    formState: { errors },
    handleSubmit,
    control,
    reset,
    watch,
  } = useForm<SiteFormValues>({
    resolver: yupResolver(siteSchema),
  });

  const { required, error } = useFormUtils({ errors, schema: siteSchema });
  const isCustomSmtp = watch("customSmtp");

  useEffect(() => {
    if (!site) return;
    reset({
      name: site.name || "",
      hostname: site.hostname || "",
      notifications: {
        mainReceiver: site.notifications?.mainReceiver || "",
        bccEmails: site.notifications?.bccEmails || "",
        phone: {
          number: site.notifications?.phone?.number || "",
        },
      },
      branding: {
        primaryColor: site.branding?.primaryColor || "#2563EB",
        textColor: site.branding?.textColor || "#FFFFFF",
        logo: site.branding?.logo || null,
        isotype: site.branding?.isotype || null,
      },
      businessInfo: {
        address: site?.businessInfo?.address || "",
        email: site?.businessInfo?.email || "",
        socialMedia: {
          whatsapp: site?.businessInfo?.socialMedia?.whatsapp || "",
          facebook: site?.businessInfo?.socialMedia?.facebook || "",
          instagram: site?.businessInfo?.socialMedia?.instagram || "",
          linkedin: site?.businessInfo?.socialMedia?.linkedin || "",
          linkedinType:
            site?.businessInfo?.socialMedia?.linkedinType || "company",
        },
      },
      customSmtp: site.customSmtp || false,
      smtpConfig: {
        host: site.smtpConfig?.host || "",
        port: site.smtpConfig?.port || "",
        user: site.smtpConfig?.user || "",
        pass: site.smtpConfig?.pass || "",
      },
    });
  }, [site, reset]);

  return (
    <Row gutter={[16, 16]}>
      <Col span={24}>
        <ResponsivePageTitle level={2}>
          {isNew ? "Nuevo" : "Editar"} Sitio / Cliente
        </ResponsivePageTitle>
      </Col>

      <Col span={24}>
        <Form onSubmit={handleSubmit(onSubmit)}>
          <Row gutter={[16, 16]}>
            <Col span={24}>
              <ComponentContainer.group label="Configuración del Sitio">
                <Row gutter={[16, 16]}>
                  <Col span={24}>
                    <Controller
                      name="name"
                      control={control}
                      render={({ field: { onChange, value, name } }) => (
                        <Input
                          label="Nombre del Cliente / Empresa"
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
                      name="hostname"
                      control={control}
                      render={({ field: { onChange, value, name } }) => (
                        <Input
                          label="Hostname / Dominio (ej. midominio.com)"
                          name={name}
                          value={value}
                          onChange={onChange}
                          error={error(name)}
                          required={required(name)}
                        />
                      )}
                    />
                  </Col>

                  <Col span={24} md={12}>
                    <Controller
                      name="branding.isotype"
                      control={control}
                      render={({ field: { onChange, value, name } }) => (
                        <Upload
                          isImage
                          label="Isotipo (150 x 150)"
                          accept="image/*"
                          buttonText="Subir isotipo"
                          value={value}
                          name={name}
                          filePath={`sites/${site?.id}/branding`}
                          fileName="isotype"
                          onChange={(file) => onChange(file)}
                          required={required(name)}
                          error={error(name)}
                        />
                      )}
                    />
                  </Col>

                  <Col span={24} md={12}>
                    <Controller
                      name="branding.logo"
                      control={control}
                      render={({ field: { onChange, value, name } }) => (
                        <Upload
                          isImage
                          label="Logotipo (350 x 167)"
                          accept="image/*"
                          buttonText="Subir logotipo"
                          value={value}
                          name={name}
                          filePath={`sites/${site?.id}/branding`}
                          fileName="logotipo"
                          onChange={(file) => onChange(file)}
                          required={required(name)}
                          error={error(name)}
                        />
                      )}
                    />
                  </Col>

                  <Col span={24} md={12}>
                    <Controller
                      name="branding.primaryColor"
                      control={control}
                      render={({ field: { onChange, value, name } }) => (
                        <ColorPickerWrapper>
                          <div className="color-preview">
                            <input
                              type="color"
                              value={
                                /^#[0-9A-F]{6}$/i.test(value || "")
                                  ? value
                                  : "#2563EB"
                              }
                              onChange={(e) => onChange(e.target.value)}
                            />
                          </div>
                          <div className="input-text">
                            <Input
                              label="Color Primario"
                              name={name}
                              value={value}
                              onChange={onChange}
                              placeholder="#2563EB"
                              error={error(name)}
                              required={required(name)}
                              maxLength={7}
                            />
                          </div>
                        </ColorPickerWrapper>
                      )}
                    />
                  </Col>

                  <Col span={24} md={12}>
                    <Controller
                      name="branding.textColor"
                      control={control}
                      render={({ field: { onChange, value, name } }) => (
                        <ColorPickerWrapper>
                          <div className="color-preview">
                            <input
                              type="color"
                              value={
                                /^#[0-9A-F]{6}$/i.test(value || "")
                                  ? value
                                  : "#FFFFFF"
                              }
                              onChange={(e) => onChange(e.target.value)}
                            />
                          </div>
                          <div className="input-text">
                            <Input
                              label="Color de Texto"
                              name={name}
                              value={value}
                              onChange={onChange}
                              placeholder="#FFFFFF"
                              error={error(name)}
                              required={required(name)}
                              maxLength={7}
                            />
                          </div>
                        </ColorPickerWrapper>
                      )}
                    />
                  </Col>
                </Row>
              </ComponentContainer.group>
            </Col>

            <Col span={24}>
              <ComponentContainer.group label="Receptores de Notificación">
                <Row gutter={[16, 16]}>
                  <Col span={24}>
                    <Controller
                      name="notifications.mainReceiver"
                      control={control}
                      render={({ field: { onChange, value, name } }) => (
                        <Input
                          label="Email del Receptor Principal"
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
                      name="notifications.phone.number"
                      control={control}
                      render={({ field: { onChange, value, name } }) => (
                        <Input
                          label="Teléfono de Contacto"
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
                      name="notifications.bccEmails"
                      control={control}
                      render={({ field: { onChange, value, name } }) => (
                        <Input
                          label="Emails BCC (Separados por coma)"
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
              <ComponentContainer.group label="Información Adicional">
                <Row gutter={[16, 16]}>
                  <Col span={24} md={12}>
                    <Controller
                      name="businessInfo.address"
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

                  <Col span={24} md={12}>
                    <Controller
                      name="businessInfo.email"
                      control={control}
                      render={({ field: { onChange, value, name } }) => (
                        <Input
                          label="Correo de Contacto"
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

                  <Col span={24} md={8}>
                    <Controller
                      name="businessInfo.socialMedia.whatsapp"
                      control={control}
                      render={({ field: { onChange, value, name } }) => (
                        <Input
                          label="WhatsApp de Contacto"
                          name={name}
                          value={value}
                          onChange={onChange}
                          error={error(name)}
                          required={required(name)}
                        />
                      )}
                    />
                  </Col>

                  <Col span={24} md={8}>
                    <Controller
                      name="businessInfo.socialMedia.facebook"
                      control={control}
                      render={({ field: { onChange, value, name } }) => (
                        <Input
                          label="Facebook"
                          name={name}
                          value={value}
                          onChange={onChange}
                          error={error(name)}
                          required={required(name)}
                        />
                      )}
                    />
                  </Col>

                  <Col span={24} md={8}>
                    <Controller
                      name="businessInfo.socialMedia.instagram"
                      control={control}
                      render={({ field: { onChange, value, name } }) => (
                        <Input
                          label="Instagram"
                          name={name}
                          value={value}
                          onChange={onChange}
                          error={error(name)}
                          required={required(name)}
                        />
                      )}
                    />
                  </Col>

                  <Col span={24} md={12}>
                    <Controller
                      name="businessInfo.socialMedia.linkedinType"
                      control={control}
                      render={({ field: { onChange, value, name } }) => (
                        <Select
                          label="Tipo LinkedIn"
                          name={name}
                          value={value}
                          onChange={onChange}
                          options={[
                            { label: "Empresa", value: "company" },
                            { label: "Personal", value: "personal" },
                          ]}
                          error={error(name)}
                          required={required(name)}
                        />
                      )}
                    />
                  </Col>

                  <Col span={24} md={12}>
                    <Controller
                      name="businessInfo.socialMedia.linkedin"
                      control={control}
                      render={({ field: { onChange, value, name } }) => (
                        <Input
                          label="Enlace de LinkedIn"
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
              <ComponentContainer.group label="Configuración SMTP Personalizada">
                <Row gutter={[16, 16]}>
                  <Col span={24}>
                    <Controller
                      name="customSmtp"
                      control={control}
                      render={({ field: { onChange, value } }) => (
                        <Checkbox
                          checked={value}
                          onChange={(e: any) => onChange(e.target.checked)}
                        >
                          Habilitar Custom SMTP
                        </Checkbox>
                      )}
                    />
                  </Col>

                  {isCustomSmtp && (
                    <>
                      <Col span={24}>
                        <Controller
                          name="smtpConfig.host"
                          control={control}
                          render={({ field: { onChange, value, name } }) => (
                            <Input
                              label="Servidor SMTP (Host)"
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
                          name="smtpConfig.port"
                          control={control}
                          render={({ field: { onChange, value, name } }) => (
                            <Input
                              label="Puerto"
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
                          name="smtpConfig.user"
                          control={control}
                          render={({ field: { onChange, value, name } }) => (
                            <Input
                              label="Usuario / Email"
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
                          name="smtpConfig.pass"
                          control={control}
                          render={({ field: { onChange, value, name } }) => (
                            <Input
                              type="password"
                              label="Contraseña / App Pass"
                              name={name}
                              value={value}
                              onChange={onChange}
                              error={error(name)}
                              required={required(name)}
                            />
                          )}
                        />
                      </Col>
                    </>
                  )}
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
                    {isNew ? "Crear Sitio" : "Guardar Cambios"}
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

const CenterBox = styled.div`
  min-height: 360px;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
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

const ColorPickerWrapper = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;

    .color-preview {
      width: 40px;
      height: 40px;
      border-radius: ${theme.border_radius.sm};
      border: 1px solid ${theme.colors.border};
      cursor: pointer;
      padding: 0;
      overflow: hidden;
      flex-shrink: 0;

      input[type="color"] {
        border: none;
        width: 140%;
        height: 140%;
        cursor: pointer;
        transform: translate(-20%, -20%);
      }
    }

    .input-text {
      flex: 1;
    }
  `}
`;
