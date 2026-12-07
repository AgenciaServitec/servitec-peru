import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  IconAlertCircle,
  IconArrowLeft,
  IconCamera,
  IconCameraOff,
  IconCheck,
  IconFaceId,
  IconScan,
  IconSearch,
  IconShieldCheck,
  IconX,
} from "@tabler/icons-react";
import * as faceapi from "face-api.js";
import { useNavigate } from "react-router-dom";
import styled, { css } from "styled-components";
import {
  Avatar,
  Button,
  Col,
  Form,
  Input,
  Row,
  Spin,
  Title,
  useNotification,
} from "../../../components";
import { fetchUser, updateUser } from "../../../firebase/collections";
import {
  useAssistance,
  useDefaultFirestoreProps,
  useFaceApiModels,
  useVideoStream,
} from "../../../hooks";

export const FaceRegistration: React.FC = () => {
  const { assignCreateProps } = useDefaultFirestoreProps();
  const assistance = useAssistance(assignCreateProps);

  return (
    <FullWidthHost>
      <FaceRegistrationView {...assistance} />
    </FullWidthHost>
  );
};

interface Status {
  message: string;
  type: "info" | "success" | "error" | "warning";
}

const WORKPLACE_LABELS: Record<string, string> = {
  "kiwi-workshop": "Tienda Kiwi",
  "servitec-study": "Estudio Servitec",
};

const FaceRegistrationView: React.FC<any> = ({
  user,
  searchUser,
  dni,
  setDni,
  resetUser,
}) => {
  const navigate = useNavigate();
  const { notification } = useNotification();
  const exists = Boolean(user);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [status, setStatus] = useState<Status>({
    message: "Ubica tu rostro dentro del óvalo y presiona Registrar rostro.",
    type: "info",
  });
  const [videoLoading, setVideoLoading] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const [registeredDone, setRegisteredDone] = useState(false);

  const updateStatus = useCallback(
    (message: string, type: Status["type"] = "info") =>
      setStatus({ message, type }),
    []
  );

  const { loading: modelsLoading } = useFaceApiModels();
  const { stream, startVideo, stopVideo } = useVideoStream(
    videoRef,
    updateStatus
  );

  const startCamera = useCallback(async () => {
    setVideoLoading(true);
    await startVideo();
    setVideoLoading(false);
  }, [startVideo]);

  useEffect(() => {
    if (exists) {
      setRegisteredDone(false);
      startCamera();
    } else {
      stopVideo();
    }

    return () => {
      stopVideo();
    };
  }, [exists]);

  const saveDescriptorToFirestore = async (descriptorArray: number[]) => {
    try {
      const userId = user?.id;
      if (!userId) throw new Error("Usuario no identificado");

      const userData = await fetchUser(userId);
      if (!userData) {
        updateStatus("Usuario no encontrado en la base de datos.", "error");
        return;
      }

      await updateUser(userId, { faceDescriptor: descriptorArray });
      setRegisteredDone(true);
      updateStatus("Registro facial guardado con éxito.", "success");
      notification({
        type: "success",
        title: "¡Rostro registrado exitosamente!",
        description:
          "Ya puedes marcar tu asistencia con reconocimiento facial.",
      });
    } catch (err) {
      updateStatus("Error al guardar el descriptor facial.", "error");
      notification({
        type: "error",
        title: "Error al guardar",
        description: "No se pudo actualizar el registro facial.",
      });
      console.error(err);
    }
  };

  const captureFace = async () => {
    if (isCapturing) return;

    if (!user) {
      updateStatus("Por favor, busca primero un usuario por DNI.", "warning");
      return;
    }

    if (!videoRef.current || !stream) {
      updateStatus(
        "Enciende la cámara antes de capturar tu rostro.",
        "warning"
      );
      return;
    }

    try {
      setIsCapturing(true);
      updateStatus("Analizando rasgos faciales...", "info");

      const detection = await faceapi
        .detectSingleFace(
          videoRef.current,
          new faceapi.TinyFaceDetectorOptions()
        )
        .withFaceLandmarks()
        .withFaceDescriptor();

      if (!detection) {
        updateStatus(
          "No se detectó ningún rostro. Mira de frente con buena iluminación.",
          "error"
        );
        return;
      }

      const descriptorArray = Array.from(detection.descriptor);
      await saveDescriptorToFirestore(descriptorArray);
    } catch (err) {
      updateStatus("Error durante la captura facial.", "error");
      console.error(err);
    } finally {
      setIsCapturing(false);
    }
  };

  const fullName =
    `${user?.firstName || ""} ${user?.paternalSurname || ""}`.trim() ||
    "Colaborador";

  const hasExistingFace =
    registeredDone ||
    (Array.isArray(user?.faceDescriptor) && user.faceDescriptor.length > 0);

  return (
    <PageWrapper>
      {/* Cabecera superior */}
      <HeaderBar>
        <TitleGroup>
          <ResponsivePageTitle level={2}>
            Registro facial biométrico
          </ResponsivePageTitle>
          <SubtitleText>
            Vincula el rostro del colaborador para habilitar el marcaje de
            asistencia
          </SubtitleText>
        </TitleGroup>

        <HeaderAction>
          <Button
            size="large"
            icon={<IconArrowLeft size={17} stroke={1.85} />}
            onClick={() => navigate("/assistances")}
          >
            Volver a asistencias
          </Button>
        </HeaderAction>
      </HeaderBar>

      {!exists ? (
        /* Paso 1: Búsqueda por DNI */
        <LookupSection>
          <LookupCard>
            <LookupHeader>
              <h3>Identificación del personal</h3>
              <p>Ingresa el DNI de 8 dígitos del colaborador</p>
            </LookupHeader>

            <Form
              onSubmit={(e: React.FormEvent) => {
                e.preventDefault();
                searchUser();
              }}
            >
              <Row gutter={[12, 14]}>
                <Col span={24}>
                  <Input
                    label="Número de DNI"
                    value={dni || ""}
                    onChange={(e: any) =>
                      setDni(String(e.target.value || "").replace(/\D/g, ""))
                    }
                    maxLength={8}
                    inputMode="numeric"
                    size="large"
                  />
                </Col>

                <Col xs={24} sm={12}>
                  <Button
                    type="primary"
                    htmlType="submit"
                    onClick={searchUser}
                    disabled={String(dni || "").length < 8}
                    icon={<IconSearch size={17} stroke={2} />}
                    block
                    size="large"
                  >
                    Buscar colaborador
                  </Button>
                </Col>

                <Col xs={24} sm={12}>
                  <Button
                    onClick={resetUser}
                    icon={<IconX size={16} stroke={1.85} />}
                    block
                    size="large"
                  >
                    Limpiar
                  </Button>
                </Col>
              </Row>
            </Form>
          </LookupCard>
        </LookupSection>
      ) : (
        /* Paso 2: Captura facial */
        <WorkspaceStack>
          <UserBannerCard>
            <UserProfileGroup>
              <Avatar
                size={52}
                src={`https://ui-avatars.com/api/?name=${encodeURIComponent(
                  fullName
                )}&background=2563EB&color=fff`}
              />
              <UserDetails>
                <UserTitleRow>
                  <strong>{fullName}</strong>
                  <WorkPlacePill>
                    {WORKPLACE_LABELS[user?.workPlace || ""] ||
                      user?.workPlace ||
                      "Estudio Servitec"}
                  </WorkPlacePill>
                </UserTitleRow>

                <StatusIndicatorsRow>
                  <BiometricStatePill $registered={hasExistingFace}>
                    <IconShieldCheck size={14} stroke={2} />
                    <span>
                      {hasExistingFace
                        ? "Rostro registrado · Listo para actualizar"
                        : "Sin rostro registrado"}
                    </span>
                  </BiometricStatePill>

                  <StatusFeedbackPill $type={status.type}>
                    {status.type === "success" ? (
                      <IconCheck size={14} stroke={2.1} />
                    ) : (
                      <IconAlertCircle size={14} stroke={2} />
                    )}
                    <span>
                      {modelsLoading
                        ? "Cargando modelos faciales..."
                        : status.message}
                    </span>
                  </StatusFeedbackPill>
                </StatusIndicatorsRow>
              </UserDetails>
            </UserProfileGroup>

            <ChangeUserAction>
              <Button
                icon={<IconX size={16} stroke={1.85} />}
                onClick={resetUser}
                size="large"
              >
                Cambiar usuario
              </Button>
            </ChangeUserAction>
          </UserBannerCard>

          <MainGrid>
            {/* Columna izquierda: Visor de cámara + acción principal inmediata */}
            <CameraPanel>
              <SectionCardHeader>
                <IconFaceId size={18} stroke={2} />
                <span>Cámara de captura facial</span>
              </SectionCardHeader>

              <VideoStage>
                <video ref={videoRef} autoPlay muted playsInline />

                <FaceGuideOverlay>
                  <div className="oval-frame" />
                </FaceGuideOverlay>

                {!stream && !videoLoading && (
                  <CameraOffPlaceholder>
                    <IconCameraOff size={36} stroke={1.5} />
                    <span>Cámara apagada</span>
                  </CameraOffPlaceholder>
                )}

                {videoLoading && (
                  <LoadingOverlay>
                    <Spin size="large" />
                    <span>Encendiendo cámara...</span>
                  </LoadingOverlay>
                )}
              </VideoStage>

              <CameraControlsRow>
                <Button
                  size="large"
                  block
                  icon={<IconCamera size={17} stroke={1.85} />}
                  onClick={startCamera}
                  disabled={Boolean(stream) || videoLoading}
                >
                  Encender cámara
                </Button>
                <Button
                  size="large"
                  block
                  icon={<IconCameraOff size={17} stroke={1.85} />}
                  onClick={stopVideo}
                  disabled={!stream}
                >
                  Apagar cámara
                </Button>
              </CameraControlsRow>

              <RegisterActionBox>
                <PrimaryCaptureButton
                  type="button"
                  disabled={modelsLoading || !stream || isCapturing}
                  onClick={captureFace}
                >
                  <IconFaceId size={22} stroke={2.1} />
                  <span>
                    {isCapturing
                      ? "Procesando rostro..."
                      : hasExistingFace
                        ? "Actualizar rostro"
                        : "Registrar rostro"}
                  </span>
                </PrimaryCaptureButton>

                {registeredDone && (
                  <Button
                    size="large"
                    block
                    onClick={() => navigate("/assistances/assistance")}
                  >
                    Ir a marcar asistencia
                  </Button>
                )}
              </RegisterActionBox>
            </CameraPanel>

            {/* Columna derecha (desktop) / Abajo (móvil): Recomendaciones */}
            <GuidePanel>
              <SectionCardHeader>
                <IconScan size={18} stroke={2} />
                <span>Recomendaciones para una captura precisa</span>
              </SectionCardHeader>

              <TipsList>
                <li>
                  <span className="step-num">1</span>
                  <div>
                    <strong>Iluminación frontal uniforme</strong>
                    <p>
                      Evita contraluz fuerte detrás de ti para que el modelo
                      detecte tus facciones con claridad.
                    </p>
                  </div>
                </li>

                <li>
                  <span className="step-num">2</span>
                  <div>
                    <strong>Rostro centrado y descubierto</strong>
                    <p>
                      Alinea tu rostro dentro del óvalo punteado sin lentes
                      oscuros, gorras ni mascarilla.
                    </p>
                  </div>
                </li>

                <li>
                  <span className="step-num">3</span>
                  <div>
                    <strong>Mira directamente a la cámara</strong>
                    <p>
                      Mantén una expresión neutra durante 1 segundo mientras se
                      procesa tu descriptor biométrico.
                    </p>
                  </div>
                </li>
              </TipsList>
            </GuidePanel>
          </MainGrid>
        </WorkspaceStack>
      )}
    </PageWrapper>
  );
};

const FullWidthHost = styled.div`
  box-sizing: border-box;
  width: 100%;
  max-width: 100%;
  flex: 1 1 auto;
  align-self: stretch;
  justify-self: stretch;
  display: flex;
  flex-direction: column;
`;

const PageWrapper = styled.div`
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 20px;
  width: 100%;
  max-width: 100%;
  flex: 1 1 auto;
  align-self: stretch;
  justify-self: stretch;
  letter-spacing: normal;
`;

const HeaderBar = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px 20px;
  width: 100%;
`;

const TitleGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
`;

const HeaderAction = styled.div`
  @media (max-width: 576px) {
    width: 100%;

    button {
      width: 100%;
    }
  }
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
    color: ${theme.colors.fontSecondary};
  `}
`;

const LookupSection = styled.div`
  display: flex;
  justify-content: center;
  padding: 28px 0;
  width: 100%;
`;

const LookupCard = styled.div`
  ${({ theme }) => css`
    width: 100%;
    max-width: 480px;
    background: ${theme.colors.bgSecondary};
    border: 1px solid ${theme.colors.border};
    border-radius: ${theme.border_radius.lg};
    padding: 28px;
    box-shadow: ${theme.shadows.md};
    display: flex;
    flex-direction: column;
    gap: 20px;

    @media (max-width: 480px) {
      padding: 20px;
    }
  `}
`;

const LookupHeader = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: 4px;

    h3 {
      margin: 0;
      font-size: 17px;
      font-weight: ${theme.font_weight.semibold};
      color: ${theme.colors.fontPrimary};
    }

    p {
      margin: 0;
      font-size: 13px;
      color: ${theme.colors.fontSecondary};
    }
  `}
`;

const WorkspaceStack = styled.div`
  display: flex;
  flex-direction: column;
  gap: 18px;
  width: 100%;
`;

const UserBannerCard = styled.div`
  ${({ theme }) => css`
    width: 100%;
    background: ${theme.colors.bgSecondary};
    border: 1px solid ${theme.colors.border};
    border-radius: ${theme.border_radius.lg};
    padding: 16px 20px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 14px 20px;

    @media (max-width: 480px) {
      padding: 14px;
    }
  `}
`;

const UserProfileGroup = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 14px;
  min-width: 0;
  flex: 1 1 260px;

  .ant-avatar {
    flex-shrink: 0;
  }
`;

const UserDetails = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
  flex: 1;
`;

const UserTitleRow = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px 10px;

    strong {
      font-size: 17px;
      font-weight: ${theme.font_weight.semibold};
      color: ${theme.colors.fontPrimary};
      line-height: 1.25;
      text-transform: capitalize;
    }
  `}
`;

const ChangeUserAction = styled.div`
  flex-shrink: 0;

  @media (max-width: 640px) {
    width: 100%;

    button {
      width: 100%;
    }
  }
`;

const WorkPlacePill = styled.span`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    padding: 3px 11px;
    border-radius: ${theme.border_radius.full};
    background: #2563eb;
    color: #ffffff;
    font-size: 11.5px;
    font-weight: 700;
    white-space: nowrap;
  `}
`;

const StatusIndicatorsRow = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  width: 100%;
`;

const BiometricStatePill = styled.span<{ $registered: boolean }>`
  ${({ theme, $registered }) => css`
    display: inline-flex;
    align-items: center;
    gap: 6px;
    max-width: 100%;
    padding: 5px 12px;
    border-radius: ${theme.border_radius.md};
    background: ${$registered
      ? "rgba(16, 185, 129, 0.16)"
      : "rgba(245, 158, 11, 0.16)"};
    border: 1px solid
      ${$registered ? "rgba(16, 185, 129, 0.4)" : "rgba(245, 158, 11, 0.4)"};
    color: ${$registered ? theme.colors.success : theme.colors.warning};
    font-size: 12.5px;
    font-weight: ${theme.font_weight.semibold};
    line-height: 1.35;
    white-space: normal;

    svg {
      flex-shrink: 0;
    }
  `}
`;

const StatusFeedbackPill = styled.span<{ $type: Status["type"] }>`
  ${({ theme, $type }) => {
    const color =
      $type === "success"
        ? theme.colors.success
        : $type === "error"
          ? theme.colors.error
          : $type === "warning"
            ? theme.colors.warning
            : theme.colors.fontSecondary;

    return css`
      display: inline-flex;
      align-items: center;
      gap: 6px;
      max-width: 100%;
      padding: 5px 12px;
      border-radius: ${theme.border_radius.md};
      background: ${theme.colors.bgTertiary};
      border: 1px solid ${theme.colors.border};
      color: ${color};
      font-size: 12.5px;
      font-weight: ${theme.font_weight.medium};
      line-height: 1.35;
      white-space: normal;

      svg {
        flex-shrink: 0;
      }
    `;
  }}
`;

const MainGrid = styled.div`
  width: 100%;
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
  gap: 20px;
  align-items: start;

  @media (max-width: 1024px) {
    grid-template-columns: 1fr;
  }
`;

const SectionCardHeader = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 14.5px;
    font-weight: ${theme.font_weight.semibold};
    color: ${theme.colors.fontPrimary};

    svg {
      color: ${theme.colors.primary};
      flex-shrink: 0;
    }
  `}
`;

const CameraPanel = styled.div`
  ${({ theme }) => css`
    width: 100%;
    min-width: 0;
    background: ${theme.colors.bgSecondary};
    border: 1px solid ${theme.colors.border};
    border-radius: ${theme.border_radius.lg};
    padding: 20px;
    display: flex;
    flex-direction: column;
    gap: 14px;

    @media (max-width: 480px) {
      padding: 14px;
    }
  `}
`;

const VideoStage = styled.div`
  ${({ theme }) => css`
    position: relative;
    width: 100%;
    aspect-ratio: 16 / 10;
    max-height: 410px;
    border-radius: ${theme.border_radius.md};
    overflow: hidden;
    background: ${theme.colors.bgTertiary};
    border: 2px solid ${theme.colors.primary};

    @media (max-width: 1024px) {
      aspect-ratio: 4 / 3;
      max-height: 440px;
    }

    video {
      width: 100%;
      height: 100%;
      object-fit: cover;
      transform: scaleX(-1);
      display: block;
    }
  `}
`;

const FaceGuideOverlay = styled.div`
  position: absolute;
  inset: 0;
  pointer-events: none;
  display: flex;
  align-items: center;
  justify-content: center;

  .oval-frame {
    width: 40%;
    height: 72%;
    border-radius: 50%;
    border: 2px dashed rgba(255, 255, 255, 0.55);
  }
`;

const CameraOffPlaceholder = styled.div`
  ${({ theme }) => css`
    position: absolute;
    inset: 0;
    background: ${theme.colors.bgTertiary};
    color: ${theme.colors.fontTertiary};
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 8px;
    font-size: 13px;
  `}
`;

const LoadingOverlay = styled.div`
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.6);
  color: #ffffff;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  font-size: 13px;
  z-index: 5;
`;

const CameraControlsRow = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;

  @media (max-width: 480px) {
    grid-template-columns: 1fr;
  }
`;

const GuidePanel = styled.div`
  ${({ theme }) => css`
    width: 100%;
    min-width: 0;
    background: ${theme.colors.bgSecondary};
    border: 1px solid ${theme.colors.border};
    border-radius: ${theme.border_radius.lg};
    padding: 20px;
    display: flex;
    flex-direction: column;
    gap: 16px;

    @media (max-width: 480px) {
      padding: 14px;
    }
  `}
`;

const TipsList = styled.ul`
  ${({ theme }) => css`
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 12px;

    li {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      padding: 12px 14px;
      border-radius: ${theme.border_radius.md};
      background: ${theme.colors.bgTertiary};
      border: 1px solid ${theme.colors.border};

      .step-num {
        width: 24px;
        height: 24px;
        border-radius: 50%;
        background: ${theme.colors.primary};
        color: ${theme.mode === "dark" ? "#000000" : "#FFFFFF"};
        font-size: 12px;
        font-weight: 700;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        margin-top: 1px;
      }

      strong {
        display: block;
        font-size: 13.5px;
        font-weight: ${theme.font_weight.semibold};
        color: ${theme.colors.fontPrimary};
      }

      p {
        margin: 3px 0 0;
        font-size: 12.5px;
        line-height: 1.45;
        color: ${theme.colors.fontSecondary};
      }
    }
  `}
`;

const RegisterActionBox = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
`;

const PrimaryCaptureButton = styled.button`
  ${({ theme }) => css`
    width: 100%;
    height: 56px;
    padding: 0 24px;
    border: none;
    border-radius: ${theme.border_radius.md};
    background: ${theme.colors.primary};
    color: ${theme.mode === "dark" ? "#000000" : "#FFFFFF"};
    font-size: 16px;
    font-weight: 700;
    letter-spacing: normal;
    white-space: nowrap;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    cursor: pointer;
    box-shadow: ${theme.shadows.md};
    transition:
      transform ${theme.transitions.fast},
      opacity ${theme.transitions.fast};

    svg {
      flex-shrink: 0;
    }

    &:hover:not(:disabled) {
      transform: translateY(-1px);
      opacity: 0.94;
    }

    &:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }
  `}
`;
